import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackToDashboardLink } from "../components/BackToDashboardLink";
import {
  deleteDocument,
  DOCUMENT_TYPE_GROUPS,
  documentTypeLabel,
  downloadDocument,
  formatFileSize,
  getDocument,
  groupDocumentsByType,
  listDocuments,
  type DocumentType,
  type MedicalDocument,
  type MedicalDocumentMetadataInput,
  updateDocumentMetadata,
  uploadDocument,
} from "../api/documents";
import { listPortalConnections, type PortalConnection } from "../api/portalConnections";
import { listSpecialists, type Specialist } from "../api/specialists";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { DocumentMetadataForm } from "../components/DocumentMetadataForm";
import { DocumentUploadPanel } from "../components/DocumentUploadPanel";
import { PortalConnectionsPanel } from "../components/PortalConnectionsPanel";
import { useCreateFromQuery } from "../hooks/useCreateFromQuery";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DocumentsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [portalConnections, setPortalConnections] = useState<PortalConnection[]>([]);
  const [documentType, setDocumentType] = useState<DocumentType | "">("");
  const [facilityFilter, setFacilityFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<MedicalDocument | null>(null);
  const [viewUrl, setViewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<MedicalDocument | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MedicalDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadPortalConnections() {
    try {
      setPortalConnections(await listPortalConnections());
    } catch {
      setPortalConnections([]);
    }
  }

  async function loadDocuments() {
    setIsLoading(true);
    setError(null);

    try {
      setDocuments(
        await listDocuments({
          documentType: documentType || undefined,
          facility: facilityFilter,
          tag: tagFilter,
          search,
        }),
      );
    } catch (loadError) {
      setDocuments([]);
      setError(loadError instanceof Error ? loadError.message : "Unable to load documents");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    listSpecialists()
      .then(setSpecialists)
      .catch(() => setSpecialists([]));
    void loadPortalConnections();
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadDocuments();
    }, search || facilityFilter || tagFilter ? 250 : 0);

    return () => window.clearTimeout(timeoutId);
  }, [documentType, facilityFilter, tagFilter, search]);

  useEffect(() => {
    if (!selectedId || editTarget) {
      setSelectedDetail(null);
      return;
    }

    setIsLoadingDetail(true);
    getDocument(selectedId)
      .then(setSelectedDetail)
      .catch((detailError) => {
        setSelectedDetail(null);
        setError(detailError instanceof Error ? detailError.message : "Unable to load document details");
      })
      .finally(() => setIsLoadingDetail(false));
  }, [selectedId, editTarget]);

  useEffect(() => {
    return () => {
      if (viewUrl) URL.revokeObjectURL(viewUrl);
    };
  }, [viewUrl]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  useCreateFromQuery(
    useCallback(() => {
      setUploadOpen(true);
      setSuccess(null);
    }, []),
  );

  async function handleUpload(file: File, metadata: MedicalDocumentMetadataInput) {
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const created = await uploadDocument(file, metadata);
      setUploadOpen(false);
      setSuccess("Document uploaded.");
      setSelectedId(created.id);
      await loadDocuments();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Unable to upload document");
      throw uploadError;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleMetadataUpdate(metadata: MedicalDocumentMetadataInput) {
    if (!editTarget) return;

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const updated = await updateDocumentMetadata(editTarget.id, metadata);
      setEditTarget(null);
      setSuccess("Document updated.");
      setSelectedId(updated.id);
      await loadDocuments();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleView(document: MedicalDocument) {
    setError(null);
    if (viewUrl) URL.revokeObjectURL(viewUrl);

    try {
      const blob = await downloadDocument(document.id, true);
      setViewUrl(URL.createObjectURL(blob));
      setSelectedId(document.id);
    } catch (viewError) {
      setError(viewError instanceof Error ? viewError.message : "Unable to open document");
    }
  }

  async function handleDownload(document: MedicalDocument) {
    setError(null);

    try {
      const blob = await downloadDocument(document.id, false);
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = document.originalFilename;
      link.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Unable to download document");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteDocument(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      if (viewUrl) {
        URL.revokeObjectURL(viewUrl);
        setViewUrl(null);
      }
      setDeleteTarget(null);
      setSuccess("Document deleted.");
      await loadDocuments();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete document");
    } finally {
      setIsDeleting(false);
    }
  }

  const groupedDocuments = groupDocumentsByType(documents);
  const useGroupedLibrary = !documentType;

  return (
    <AppShell email={user?.email} onLogout={handleLogout} isLoggingOut={isLoggingOut} activeNav="documents">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-poca-700">Records</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Documents</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Securely upload and organize medical reports, imaging summaries, and other care documents.
          </p>
        </div>
        <button className="btn-primary sm:w-auto" type="button" onClick={() => setUploadOpen(true)}>
          Upload document
        </button>
      </div>

      {success && (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {success}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {uploadOpen && (
        <div className="mt-6">
          <DocumentUploadPanel
            specialists={specialists}
            portalConnections={portalConnections}
            isSubmitting={isSubmitting}
            onUpload={handleUpload}
            onCancel={() => setUploadOpen(false)}
          />
        </div>
      )}

      {editTarget && (
        <div className="mt-6 surface-card p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900">Edit document metadata</h2>
            <button className="btn-secondary" type="button" onClick={() => setEditTarget(null)} disabled={isSubmitting}>
              Cancel
            </button>
          </div>
          <DocumentMetadataForm
            initial={editTarget}
            specialists={specialists}
            portalConnections={portalConnections}
            isSubmitting={isSubmitting}
            submitLabel="Save changes"
            onSubmit={handleMetadataUpdate}
          />
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-4">
        <select
          className="input-field"
          value={documentType}
          onChange={(event) => setDocumentType(event.target.value as DocumentType | "")}
        >
          <option value="">All document types</option>
          {DOCUMENT_TYPE_GROUPS.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <input
          className="input-field"
          placeholder="Filter by facility"
          value={facilityFilter}
          onChange={(event) => setFacilityFilter(event.target.value)}
        />
        <input
          className="input-field"
          placeholder="Filter by tag"
          value={tagFilter}
          onChange={(event) => setTagFilter(event.target.value)}
        />
        <input
          className="input-field"
          placeholder="Search by display name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section>
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="surface-card h-24 animate-pulse bg-slate-100/80" />
              ))}
            </div>
          ) : useGroupedLibrary ? (
            <div className="space-y-8">
              {documents.length === 0 && (
                <div className="rounded-xl border border-dashed border-poca-200 bg-poca-50/40 px-4 py-4 text-sm text-slate-600">
                  Your library is organized into the categories below. Upload a document and it will appear in the
                  matching section.
                </div>
              )}
              {groupedDocuments.map((group) => (
                <section key={group.label}>
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {group.label}
                  </h2>
                  {group.documents.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                      No documents in this category yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {group.documents.map((document) => (
                        <DocumentCard
                          key={document.id}
                          document={document}
                          selectedId={selectedId}
                          onSelect={setSelectedId}
                          onView={handleView}
                          onDownload={handleDownload}
                          onEdit={(target) => {
                            setEditTarget(target);
                            setUploadOpen(false);
                          }}
                          onDelete={setDeleteTarget}
                        />
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="surface-card p-8 text-center">
              <h2 className="text-lg font-semibold text-slate-900">No matching documents</h2>
              <p className="mt-2 text-sm text-slate-600">Try changing your filters or upload a new document.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((document) => (
                <DocumentCard
                  key={document.id}
                  document={document}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onView={handleView}
                  onDownload={handleDownload}
                  onEdit={(target) => {
                    setEditTarget(target);
                    setUploadOpen(false);
                  }}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <div className="surface-card p-6 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold text-slate-900">Document details</h2>
            {!selectedId ? (
              <p className="mt-4 text-sm text-slate-600">Select a document to view metadata and preview.</p>
            ) : isLoadingDetail ? (
              <div className="mt-4 space-y-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-4 animate-pulse rounded bg-slate-100" />
                ))}
              </div>
            ) : selectedDetail ? (
              <div className="mt-4 space-y-4 text-sm">
                <DetailBlock label="Display name" value={selectedDetail.displayName} />
                <DetailBlock label="Type" value={documentTypeLabel(selectedDetail.documentType)} />
                <DetailBlock label="Date of service" value={formatDate(selectedDetail.dateOfService)} />
                <DetailBlock label="Facility" value={selectedDetail.facility} />
                <DetailBlock
                  label="Specialist"
                  value={
                    selectedDetail.specialist
                      ? `${selectedDetail.specialist.fullName} · ${selectedDetail.specialist.specialty}`
                      : null
                  }
                />
                <DetailBlock label="Notes" value={selectedDetail.notes} />
                <DetailBlock label="Original filename" value={selectedDetail.originalFilename} />
                <DetailBlock label="MIME type" value={selectedDetail.mimeType} />
                <DetailBlock label="File size" value={formatFileSize(selectedDetail.fileSizeBytes)} />
                {selectedDetail.portalConnection && (
                  <DetailBlock label="Related portal" value={selectedDetail.portalConnection.portalName} />
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-red-700">Unable to load document details.</p>
            )}

            {viewUrl && selectedDetail && (
              <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {selectedDetail.mimeType === "application/pdf" ? (
                  <iframe className="h-80 w-full" src={viewUrl} title={selectedDetail.displayName} />
                ) : (
                  <img alt={selectedDetail.displayName} className="max-h-80 w-full object-contain" src={viewUrl} />
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className="mt-8">
        <PortalConnectionsPanel connections={portalConnections} onChanged={loadPortalConnections} />
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md surface-card p-6 shadow-glow">
            <h2 className="text-lg font-semibold text-slate-900">Delete document?</h2>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove{" "}
              <span className="font-medium text-slate-900">{deleteTarget.displayName}</span> and its stored file.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button className="btn-secondary" type="button" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
                Cancel
              </button>
              <button
                className="inline-flex items-center justify-center rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                type="button"
                onClick={() => void handleDelete()}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      <BackToDashboardLink />
    </AppShell>
  );
}

function DetailBlock({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-slate-700">{value?.trim() ? value : "—"}</p>
    </div>
  );
}

function DocumentCard({
  document,
  selectedId,
  onSelect,
  onView,
  onDownload,
  onEdit,
  onDelete,
}: {
  document: MedicalDocument;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onView: (document: MedicalDocument) => void;
  onDownload: (document: MedicalDocument) => void;
  onEdit: (document: MedicalDocument) => void;
  onDelete: (document: MedicalDocument) => void;
}) {
  return (
    <article
      className={`surface-card p-5 transition hover:border-poca-200 ${
        selectedId === document.id ? "border-poca-300 ring-1 ring-poca-200" : ""
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <button className="min-w-0 flex-1 text-left" type="button" onClick={() => onSelect(document.id)}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{document.displayName}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              {documentTypeLabel(document.documentType)}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {formatDate(document.dateOfService)}
            {document.facility ? ` · ${document.facility}` : ""}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {document.originalFilename} · {formatFileSize(document.fileSizeBytes)}
          </p>
          {document.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {document.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-poca-50 px-2.5 py-0.5 text-xs font-medium text-poca-800">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </button>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button className="btn-secondary" type="button" onClick={() => void onView(document)}>
            View
          </button>
          <button className="btn-secondary" type="button" onClick={() => void onDownload(document)}>
            Download
          </button>
          <button className="btn-secondary" type="button" onClick={() => onEdit(document)}>
            Edit
          </button>
          <button
            className="btn-secondary text-red-700 hover:border-red-200 hover:bg-red-50"
            type="button"
            onClick={() => onDelete(document)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
