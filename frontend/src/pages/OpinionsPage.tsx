import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackToDashboardLink } from "../components/BackToDashboardLink";
import { ApiClientError } from "../api/client";
import {
  compareMedicalOpinions,
  createMedicalOpinion,
  deleteMedicalOpinion,
  getMedicalOpinion,
  listMedicalOpinions,
  updateMedicalOpinion,
  type MedicalOpinion,
  type MedicalOpinionInput,
  type OpinionComparison,
} from "../api/medicalOpinions";
import { listSpecialists, type Specialist } from "../api/specialists";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { OpinionComparisonView } from "../components/OpinionComparisonView";
import { OpinionForm } from "../components/OpinionForm";
import { useCreateFromQuery } from "../hooks/useCreateFromQuery";

const MAX_COMPARE = 4;
const MIN_COMPARE = 2;

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function OpinionsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [opinions, setOpinions] = useState<MedicalOpinion[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [labelSearch, setLabelSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<MedicalOpinion | null>(null);
  const [comparison, setComparison] = useState<OpinionComparison | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">("closed");
  const [editing, setEditing] = useState<MedicalOpinion | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MedicalOpinion | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadOpinions(nextLabel = labelSearch) {
    setIsLoading(true);
    setError(null);

    try {
      const results = await listMedicalOpinions(nextLabel);
      setOpinions(results);
      setSelectedIds((current) => current.filter((id) => results.some((opinion) => opinion.id === id)));

      if (selectedId && !results.some((opinion) => opinion.id === selectedId)) {
        setSelectedId(null);
        setSelectedDetail(null);
      }
    } catch (loadError) {
      setOpinions([]);
      setError(loadError instanceof ApiClientError ? loadError.message : "Unable to load medical opinions");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    listSpecialists()
      .then(setSpecialists)
      .catch(() => setSpecialists([]));
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadOpinions(labelSearch);
    }, labelSearch ? 250 : 0);

    return () => window.clearTimeout(timeoutId);
  }, [labelSearch]);

  useEffect(() => {
    if (!selectedId || comparison) {
      setSelectedDetail(null);
      return;
    }

    setIsLoadingDetail(true);
    getMedicalOpinion(selectedId)
      .then(setSelectedDetail)
      .catch((detailError) => {
        setSelectedDetail(null);
        setError(
          detailError instanceof ApiClientError ? detailError.message : "Unable to load opinion details",
        );
      })
      .finally(() => setIsLoadingDetail(false));
  }, [selectedId, comparison]);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  function openCreateForm() {
    setEditing(null);
    setFormMode("create");
    setSuccess(null);
    setComparison(null);
    setSelectedId(null);
  }

  useCreateFromQuery(useCallback(() => openCreateForm(), []));

  async function openEditForm(opinion: MedicalOpinion) {
    setFormMode("edit");
    setSuccess(null);
    setComparison(null);
    setError(null);

    try {
      setEditing(await getMedicalOpinion(opinion.id));
    } catch (loadError) {
      setFormMode("closed");
      setError(loadError instanceof ApiClientError ? loadError.message : "Unable to load opinion for editing");
    }
  }

  function closeForm() {
    setFormMode("closed");
    setEditing(null);
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= MAX_COMPARE) return current;
      return [...current, id];
    });
  }

  async function handleCompare() {
    if (selectedIds.length < MIN_COMPARE) {
      setError(`Select at least ${MIN_COMPARE} opinions to compare.`);
      return;
    }

    setIsComparing(true);
    setError(null);
    setSuccess(null);

    try {
      setComparison(await compareMedicalOpinions(selectedIds));
      setSelectedId(null);
    } catch (compareError) {
      setComparison(null);
      setError(compareError instanceof ApiClientError ? compareError.message : "Unable to compare opinions");
    } finally {
      setIsComparing(false);
    }
  }

  async function handleSubmit(payload: MedicalOpinionInput) {
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      if (formMode === "edit" && editing) {
        const updated = await updateMedicalOpinion(editing.id, payload);
        setSuccess("Opinion updated.");
        setSelectedId(updated.id);
      } else {
        const created = await createMedicalOpinion(payload);
        setSuccess("Opinion added.");
        setSelectedId(created.id);
      }

      closeForm();
      await loadOpinions();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteMedicalOpinion(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setSelectedIds((current) => current.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
      setSuccess("Opinion deleted.");
      await loadOpinions();
    } catch (deleteError) {
      setError(deleteError instanceof ApiClientError ? deleteError.message : "Unable to delete opinion");
    } finally {
      setIsDeleting(false);
    }
  }

  const detail = selectedDetail;

  return (
    <AppShell email={user?.email} onLogout={handleLogout} isLoggingOut={isLoggingOut} activeNav="opinions">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-poca-700">Decision support</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Medical opinions</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Capture recommendations from different centers and compare them side by side.
          </p>
        </div>
        <button className="btn-primary sm:w-auto" type="button" onClick={openCreateForm}>
          Add opinion
        </button>
      </div>

      {!comparison && (
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full lg:max-w-xs">
            <label className="block text-sm font-medium text-slate-700" htmlFor="opinion-search">
              Search by label
            </label>
            <input
              id="opinion-search"
              className="input-field mt-2"
              placeholder="e.g. Second Opinion"
              value={labelSearch}
              onChange={(event) => setLabelSearch(event.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-slate-600">
              {selectedIds.length} selected · choose {MIN_COMPARE}–{MAX_COMPARE} to compare
            </p>
            <button
              className="btn-primary sm:w-auto"
              type="button"
              onClick={() => void handleCompare()}
              disabled={selectedIds.length < MIN_COMPARE || isComparing}
            >
              {isComparing ? "Comparing..." : "Compare selected"}
            </button>
          </div>
        </div>
      )}

      {success && (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {success}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {formMode !== "closed" && (
        <div className="mt-6 surface-card p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {formMode === "edit" ? "Edit opinion" : "Add opinion"}
            </h2>
            <button className="btn-secondary" type="button" onClick={closeForm} disabled={isSubmitting}>
              Cancel
            </button>
          </div>
          <OpinionForm
            initial={editing}
            specialists={specialists}
            isSubmitting={isSubmitting}
            submitLabel={formMode === "edit" ? "Save changes" : "Add opinion"}
            onSubmit={handleSubmit}
          />
        </div>
      )}

      {comparison ? (
        <div className="mt-6">
          <OpinionComparisonView comparison={comparison} onClose={() => setComparison(null)} />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            {isLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="surface-card h-28 animate-pulse bg-slate-100/80" />
                ))}
              </div>
            ) : opinions.length === 0 ? (
              <div className="surface-card p-8 text-center">
                <h2 className="text-lg font-semibold text-slate-900">No opinions yet</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {labelSearch.trim()
                    ? "No opinions match that label."
                    : "Add recommendations from your first or second opinion visits to start comparing."}
                </p>
                {!labelSearch.trim() && (
                  <button className="btn-primary mt-5 sm:w-auto" type="button" onClick={openCreateForm}>
                    Add opinion
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {opinions.map((opinion) => {
                  const isSelected = selectedIds.includes(opinion.id);
                  const selectionDisabled = !isSelected && selectedIds.length >= MAX_COMPARE;

                  return (
                    <article
                      key={opinion.id}
                      className={`surface-card p-5 transition hover:border-poca-200 ${
                        selectedId === opinion.id ? "border-poca-300 ring-1 ring-poca-200" : ""
                      }`}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 flex-1 gap-3">
                          <input
                            aria-label={`Select ${opinion.opinionLabel} for comparison`}
                            checked={isSelected}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-poca-700 focus:ring-poca-500"
                            disabled={selectionDisabled}
                            type="checkbox"
                            onChange={() => toggleSelected(opinion.id)}
                          />
                          <button
                            className="min-w-0 flex-1 text-left"
                            type="button"
                            onClick={() => setSelectedId(opinion.id)}
                          >
                            <h2 className="text-lg font-semibold text-slate-900">{opinion.opinionLabel}</h2>
                            <p className="mt-1 text-sm text-slate-600">
                              {formatDate(opinion.opinionDate)}
                              {opinion.organization ? ` · ${opinion.organization}` : ""}
                            </p>
                            {opinion.specialist && (
                              <p className="mt-1 text-sm text-poca-700">{opinion.specialist.fullName}</p>
                            )}
                            {opinion.recommendedTreatment && (
                              <p className="mt-2 line-clamp-2 text-sm text-slate-700">
                                {opinion.recommendedTreatment}
                              </p>
                            )}
                          </button>
                        </div>

                        <div className="flex shrink-0 gap-2">
                          <button className="btn-secondary" type="button" onClick={() => openEditForm(opinion)}>
                            Edit
                          </button>
                          <button
                            className="btn-secondary text-red-700 hover:border-red-200 hover:bg-red-50"
                            type="button"
                            onClick={() => setDeleteTarget(opinion)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="surface-card p-6 lg:sticky lg:top-24 lg:self-start">
            <h2 className="text-lg font-semibold text-slate-900">Opinion details</h2>
            {!selectedId ? (
              <p className="mt-4 text-sm text-slate-600">Select an opinion to view full details.</p>
            ) : isLoadingDetail ? (
              <div className="mt-4 space-y-3">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="h-4 animate-pulse rounded bg-slate-100" />
                ))}
              </div>
            ) : detail ? (
              <div className="mt-4 space-y-4 text-sm">
                <DetailBlock label="Label" value={detail.opinionLabel} />
                <DetailBlock label="Date" value={formatDate(detail.opinionDate)} />
                <DetailBlock
                  label="Specialist"
                  value={
                    detail.specialist
                      ? `${detail.specialist.fullName} · ${detail.specialist.specialty}`
                      : null
                  }
                />
                <DetailBlock label="Organization" value={detail.organization} />
                <DetailBlock label="Summary" value={detail.summary} />
                <DetailBlock label="Recommended treatment or next steps" value={detail.recommendedTreatment} />
                <DetailBlock label="Supporting reasoning" value={detail.supportingReasoning} />
                <DetailBlock label="Risks or concerns" value={detail.risksConcerns} />
                <DetailBlock label="Questions raised" value={detail.questionsRaised} />
                <DetailBlock label="Follow-up actions" value={detail.followUpActions} />
                {detail.linkedDocuments.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Linked documents</p>
                    <ul className="mt-2 space-y-2">
                      {detail.linkedDocuments.map((document) => (
                        <li key={document.id} className="rounded-lg border border-slate-200 px-3 py-2">
                          <p className="font-medium text-slate-900">{document.documentLabel}</p>
                          {document.documentUrl && (
                            <a
                              className="mt-1 block text-poca-700 hover:underline"
                              href={document.documentUrl}
                              rel="noreferrer"
                              target="_blank"
                            >
                              {document.documentUrl}
                            </a>
                          )}
                          {document.notes && <p className="mt-1 text-slate-600">{document.notes}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-red-700">Unable to load details for this opinion.</p>
            )}
          </aside>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md surface-card p-6 shadow-glow">
            <h2 className="text-lg font-semibold text-slate-900">Delete opinion?</h2>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove{" "}
              <span className="font-medium text-slate-900">{deleteTarget.opinionLabel}</span>.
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
