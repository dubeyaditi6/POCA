import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackToDashboardLink } from "../components/BackToDashboardLink";
import { ApiClientError } from "../api/client";
import {
  createMedication,
  deleteMedication,
  getMedication,
  listMedications,
  updateMedication,
  type Medication,
  type MedicationFilter,
  type MedicationInput,
  type MedicationStatus,
} from "../api/medications";
import { listSpecialists, type Specialist } from "../api/specialists";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { MedicationForm } from "../components/MedicationForm";
import { useCreateFromQuery } from "../hooks/useCreateFromQuery";

const FILTERS: { value: MedicationFilter; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "PAST", label: "Past" },
];

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusLabel(status: MedicationStatus) {
  if (status === "PAUSED") return "Paused";
  if (status === "COMPLETED") return "Completed";
  return "Active";
}

function statusBadgeClass(status: MedicationStatus) {
  if (status === "PAUSED") return "bg-amber-50 text-amber-800";
  if (status === "COMPLETED") return "bg-slate-100 text-slate-600";
  return "bg-emerald-50 text-emerald-700";
}

function dosageSummary(medication: Medication) {
  return `${medication.dosage} ${medication.unit} · ${medication.frequency}`;
}

export function MedicationsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [filter, setFilter] = useState<MedicationFilter>("ACTIVE");
  const [nameSearch, setNameSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Medication | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">("closed");
  const [editing, setEditing] = useState<Medication | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Medication | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadMedications(nextFilter = filter, nextName = nameSearch) {
    setIsLoading(true);
    setError(null);

    try {
      const results = await listMedications(nextFilter, nextName);
      setMedications(results);

      if (selectedId && !results.some((medication) => medication.id === selectedId)) {
        setSelectedId(null);
        setSelectedDetail(null);
      }
    } catch (loadError) {
      setMedications([]);
      setError(loadError instanceof ApiClientError ? loadError.message : "Unable to load medications");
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
      void loadMedications(filter, nameSearch);
    }, nameSearch ? 250 : 0);

    return () => window.clearTimeout(timeoutId);
  }, [filter, nameSearch]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }

    setIsLoadingDetail(true);
    getMedication(selectedId)
      .then(setSelectedDetail)
      .catch((detailError) => {
        setSelectedDetail(null);
        setError(
          detailError instanceof ApiClientError ? detailError.message : "Unable to load medication details",
        );
      })
      .finally(() => setIsLoadingDetail(false));
  }, [selectedId]);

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
    setSelectedId(null);
  }

  useCreateFromQuery(useCallback(() => openCreateForm(), []));

  function openEditForm(medication: Medication) {
    setEditing(medication);
    setFormMode("edit");
    setSuccess(null);
  }

  function closeForm() {
    setFormMode("closed");
    setEditing(null);
  }

  async function handleSubmit(payload: MedicationInput) {
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      let nextFilter = filter;

      if (formMode === "edit" && editing) {
        const updated = await updateMedication(editing.id, payload);
        setSuccess("Medication updated.");
        setSelectedId(updated.id);
        nextFilter = updated.status === "COMPLETED" ? "PAST" : "ACTIVE";
      } else {
        const created = await createMedication(payload);
        setSuccess("Medication added.");
        setSelectedId(created.id);
        nextFilter = created.status === "COMPLETED" ? "PAST" : "ACTIVE";
      }

      setFilter(nextFilter);
      closeForm();
      await loadMedications(nextFilter, nameSearch);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteMedication(deleteTarget.id);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
      }
      setDeleteTarget(null);
      setSuccess("Medication deleted.");
      await loadMedications();
    } catch (deleteError) {
      setError(deleteError instanceof ApiClientError ? deleteError.message : "Unable to delete medication");
    } finally {
      setIsDeleting(false);
    }
  }

  const detail = selectedDetail;

  return (
    <AppShell email={user?.email} onLogout={handleLogout} isLoggingOut={isLoggingOut} activeNav="medications">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-poca-700">Treatment</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Medications</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Track what you take, who prescribed it, and how you&apos;re doing.
          </p>
        </div>
        <button className="btn-primary sm:w-auto" type="button" onClick={openCreateForm}>
          Add medication
        </button>
      </div>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                filter === option.value
                  ? "bg-poca-700 text-white shadow-sm"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
              type="button"
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="w-full lg:max-w-xs">
          <label className="block text-sm font-medium text-slate-700" htmlFor="medication-search">
            Search by name
          </label>
          <input
            id="medication-search"
            className="input-field mt-2"
            placeholder="e.g. Tamoxifen"
            value={nameSearch}
            onChange={(event) => setNameSearch(event.target.value)}
          />
        </div>
      </div>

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
              {formMode === "edit" ? "Edit medication" : "Add medication"}
            </h2>
            <button className="btn-secondary" type="button" onClick={closeForm} disabled={isSubmitting}>
              Cancel
            </button>
          </div>
          <MedicationForm
            initial={editing}
            specialists={specialists}
            isSubmitting={isSubmitting}
            submitLabel={formMode === "edit" ? "Save changes" : "Add medication"}
            onSubmit={handleSubmit}
          />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section>
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="surface-card h-24 animate-pulse bg-slate-100/80" />
              ))}
            </div>
          ) : medications.length === 0 ? (
            <div className="surface-card p-8 text-center">
              <h2 className="text-lg font-semibold text-slate-900">
                {filter === "PAST" ? "No past medications" : "No active medications"}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {nameSearch.trim()
                  ? "No medications match that search."
                  : filter === "PAST"
                    ? "Completed medications will appear here."
                    : "Add your first medication to start tracking your treatment."}
              </p>
              {filter === "ACTIVE" && !nameSearch.trim() && (
                <button className="btn-primary mt-5 sm:w-auto" type="button" onClick={openCreateForm}>
                  Add medication
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {medications.map((medication) => (
                <article
                  key={medication.id}
                  className={`surface-card cursor-pointer p-5 transition hover:border-poca-200 ${
                    selectedId === medication.id ? "border-poca-300 ring-1 ring-poca-200" : ""
                  }`}
                  onClick={() => setSelectedId(medication.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedId(medication.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-slate-900">{medication.medicationName}</h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusBadgeClass(medication.status)}`}
                        >
                          {statusLabel(medication.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{dosageSummary(medication)}</p>
                      {medication.specialist && (
                        <p className="mt-1 text-sm text-poca-700">
                          Prescribed by {medication.specialist.fullName}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-slate-500">
                        Started {formatDate(medication.startDate)}
                        {medication.endDate ? ` · Ended ${formatDate(medication.endDate)}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2" onClick={(event) => event.stopPropagation()}>
                      <button className="btn-secondary" type="button" onClick={() => openEditForm(medication)}>
                        Edit
                      </button>
                      <button
                        className="btn-secondary text-red-700 hover:border-red-200 hover:bg-red-50"
                        type="button"
                        onClick={() => setDeleteTarget(medication)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="surface-card p-6 lg:sticky lg:top-24 lg:self-start">
          <h2 className="text-lg font-semibold text-slate-900">Medication details</h2>
          {!selectedId ? (
            <p className="mt-4 text-sm text-slate-600">Select a medication to view full details.</p>
          ) : isLoadingDetail ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-4 animate-pulse rounded bg-slate-100" />
              ))}
            </div>
          ) : detail ? (
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Name</p>
                <p className="mt-1 font-medium text-slate-900">{detail.medicationName}</p>
              </div>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Dosage</dt>
                  <dd className="font-medium text-slate-900">
                    {detail.dosage} {detail.unit}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Frequency</dt>
                  <dd className="font-medium text-slate-900">{detail.frequency}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Status</dt>
                  <dd className="font-medium text-slate-900">{statusLabel(detail.status)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Prescribing specialist</dt>
                  <dd className="font-medium text-slate-900">
                    {detail.specialist ? `${detail.specialist.fullName} · ${detail.specialist.specialty}` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Start date</dt>
                  <dd className="font-medium text-slate-900">{formatDate(detail.startDate)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">End date</dt>
                  <dd className="font-medium text-slate-900">{formatDate(detail.endDate)}</dd>
                </div>
              </dl>
              <DetailBlock label="Instructions" value={detail.instructions} />
              <DetailBlock label="Purpose" value={detail.purpose} />
              <DetailBlock label="Side effects or notes" value={detail.sideEffectsNotes} />
            </div>
          ) : (
            <p className="mt-4 text-sm text-red-700">Unable to load details for this medication.</p>
          )}
        </aside>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md surface-card p-6 shadow-glow">
            <h2 className="text-lg font-semibold text-slate-900">Delete medication?</h2>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove{" "}
              <span className="font-medium text-slate-900">{deleteTarget.medicationName}</span> from your list.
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
