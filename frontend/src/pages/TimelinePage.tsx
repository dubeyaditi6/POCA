import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ApiClientError } from "../api/client";
import { listSpecialists, type Specialist } from "../api/specialists";
import {
  createManualTimelineEvent,
  deleteManualTimelineEvent,
  getTimelineEventDetail,
  listTimelineEvents,
  updateManualTimelineEvent,
  type TimelineEvent,
  type TimelineEventCategory,
  type TimelineEventDetail,
} from "../api/timeline";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { BackToDashboardLink } from "../components/BackToDashboardLink";
import { ManualTimelineEventForm } from "../components/ManualTimelineEventForm";
import { TimelineEventIcon, categoryLabel } from "../components/TimelineEventIcon";
import { useCreateFromQuery } from "../hooks/useCreateFromQuery";

type CategoryFilter = TimelineEventCategory | "ALL";

const FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "APPOINTMENT", label: "Appointments" },
  { value: "DOCUMENT", label: "Documents" },
  { value: "MEDICATION", label: "Medications" },
  { value: "OPINION", label: "Opinions" },
  { value: "MANUAL", label: "Manual" },
];

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateRange(start: string, end: string | null) {
  if (!end || end === start) return formatDate(start);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

function sourceActionLabel(category: TimelineEventCategory): string {
  switch (category) {
    case "APPOINTMENT":
      return "Open appointment";
    case "DOCUMENT":
      return "Open document";
    case "MEDICATION":
      return "Open medication";
    case "OPINION":
      return "Open opinion";
    default:
      return "View source";
  }
}

export function TimelinePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [filter, setFilter] = useState<CategoryFilter>("ALL");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<TimelineEventDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">("closed");
  const [editingDetail, setEditingDetail] = useState<TimelineEventDetail | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TimelineEventDetail | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadEvents(nextFilter = filter) {
    setIsLoading(true);
    setError(null);

    try {
      const results = await listTimelineEvents(nextFilter === "ALL" ? undefined : nextFilter);
      setEvents(results);

      if (selectedKey && !results.some((event) => event.eventKey === selectedKey)) {
        setSelectedKey(null);
        setSelectedDetail(null);
      }
    } catch (loadError) {
      setEvents([]);
      setError(loadError instanceof ApiClientError ? loadError.message : "Unable to load timeline");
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
    void loadEvents(filter);
  }, [filter]);

  useEffect(() => {
    if (!selectedKey) {
      setSelectedDetail(null);
      return;
    }

    setIsLoadingDetail(true);
    getTimelineEventDetail(selectedKey)
      .then(setSelectedDetail)
      .catch((detailError) => {
        setSelectedDetail(null);
        setError(
          detailError instanceof ApiClientError ? detailError.message : "Unable to load event details",
        );
      })
      .finally(() => setIsLoadingDetail(false));
  }, [selectedKey]);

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
    setEditingDetail(null);
    setFormMode("create");
    setSuccess(null);
    setSelectedKey(null);
  }

  useCreateFromQuery(useCallback(() => openCreateForm(), []));

  useEffect(() => {
    const eventKey = searchParams.get("event");
    if (!eventKey) return;

    setSelectedKey(eventKey);
    const next = new URLSearchParams(searchParams);
    next.delete("event");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  function openEditForm(detail: TimelineEventDetail) {
    setEditingDetail(detail);
    setFormMode("edit");
    setSuccess(null);
  }

  function closeForm() {
    setFormMode("closed");
    setEditingDetail(null);
  }

  async function handleCreate(payload: Parameters<typeof createManualTimelineEvent>[0]) {
    setIsSubmitting(true);
    setError(null);

    try {
      const created = await createManualTimelineEvent(payload);
      setSuccess("Timeline event added");
      closeForm();
      await loadEvents(filter);
      setSelectedKey(created.eventKey);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdate(payload: Parameters<typeof updateManualTimelineEvent>[1]) {
    if (!editingDetail?.sourceId) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const updated = await updateManualTimelineEvent(editingDetail.sourceId, payload);
      setSuccess("Timeline event updated");
      closeForm();
      await loadEvents(filter);
      setSelectedKey(updated.eventKey);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget?.sourceId) return;

    setIsDeleting(true);
    setError(null);

    try {
      await deleteManualTimelineEvent(deleteTarget.sourceId);
      setSuccess("Timeline event deleted");
      setDeleteTarget(null);

      if (selectedKey === deleteTarget.eventKey) {
        setSelectedKey(null);
        setSelectedDetail(null);
      }

      await loadEvents(filter);
    } catch (deleteError) {
      setError(deleteError instanceof ApiClientError ? deleteError.message : "Unable to delete timeline event");
    } finally {
      setIsDeleting(false);
    }
  }

  const showEmptyState = !isLoading && events.length === 0;

  return (
    <AppShell
      email={user?.email}
      onLogout={handleLogout}
      isLoggingOut={isLoggingOut}
      activeNav="timeline"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-poca-700">History</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Timeline</h1>
        </div>
        <button className="btn-primary sm:w-auto" type="button" onClick={openCreateForm}>
          Add event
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

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              filter === item.value
                ? "bg-poca-700 text-white shadow-sm"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {formMode !== "closed" && (
        <section className="mt-6 surface-card p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {formMode === "create" ? "Add event" : "Edit event"}
            </h2>
            <button className="btn-secondary" type="button" onClick={closeForm}>
              Cancel
            </button>
          </div>
          <ManualTimelineEventForm
            initial={editingDetail}
            specialists={specialists}
            isSubmitting={isSubmitting}
            submitLabel={formMode === "create" ? "Add event" : "Save changes"}
            onSubmit={formMode === "create" ? handleCreate : handleUpdate}
          />
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="surface-card p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">Events</h2>

          {isLoading ? (
            <div className="mt-6 space-y-4">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex gap-4">
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : showEmptyState ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
              <p className="text-sm text-slate-600">
                {filter === "ALL"
                  ? "No timeline events yet. Add appointments, documents, medications, opinions, or a manual event to get started."
                  : `No ${FILTERS.find((item) => item.value === filter)?.label.toLowerCase()} events yet.`}
              </p>
              {filter === "ALL" && (
                <button className="btn-primary mt-4 sm:w-auto" type="button" onClick={openCreateForm}>
                  Add event
                </button>
              )}
            </div>
          ) : (
            <ol className="relative mt-6 space-y-0">
              {events.map((event, index) => {
                const isSelected = selectedKey === event.eventKey;
                const isLast = index === events.length - 1;

                return (
                  <li key={event.eventKey} className="relative flex gap-4 pb-6">
                    {!isLast && (
                      <span
                        className="absolute left-5 top-10 h-[calc(100%-1rem)] w-px bg-slate-200"
                        aria-hidden="true"
                      />
                    )}
                    <TimelineEventIcon category={event.category} manualEventType={event.manualEventType} />
                    <button
                      type="button"
                      className={`min-w-0 flex-1 rounded-xl border px-4 py-3 text-left transition ${
                        isSelected
                          ? "border-poca-300 bg-poca-50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-poca-200 hover:bg-slate-50"
                      }`}
                      onClick={() => setSelectedKey(event.eventKey)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          {formatDateRange(event.eventDate, event.endDate)}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                          {categoryLabel(event.category)}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-slate-900">{event.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{event.summary}</p>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="surface-card p-4 sm:p-6 lg:sticky lg:top-36 lg:self-start">
          <h2 className="text-lg font-semibold text-slate-900">Details</h2>

          {!selectedKey ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
              <p className="text-sm text-slate-600">Select an event to view details.</p>
            </div>
          ) : isLoadingDetail ? (
            <div className="mt-6 space-y-3">
              <div className="h-6 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-4/6 animate-pulse rounded bg-slate-100" />
            </div>
          ) : selectedDetail ? (
            <div className="mt-6">
              <div className="flex items-start gap-3">
                <TimelineEventIcon
                  category={selectedDetail.category}
                  manualEventType={selectedDetail.manualEventType}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {formatDateRange(selectedDetail.eventDate, selectedDetail.endDate)}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">{selectedDetail.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{selectedDetail.summary}</p>
                </div>
              </div>

              <dl className="mt-6 space-y-4">
                {selectedDetail.details.map((field) => (
                  <div key={field.label} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{field.label}</dt>
                    <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{field.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 flex flex-wrap gap-3">
                {selectedDetail.sourceType !== "MANUAL" && selectedDetail.sourcePath && (
                  <Link className="btn-secondary" to={selectedDetail.sourcePath}>
                    {sourceActionLabel(selectedDetail.category)}
                  </Link>
                )}

                {selectedDetail.sourceType === "MANUAL" && selectedDetail.sourceId && (
                  <>
                    <button className="btn-secondary" type="button" onClick={() => openEditForm(selectedDetail)}>
                      Edit event
                    </button>
                    <button
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                      type="button"
                      onClick={() => setDeleteTarget(selectedDetail)}
                    >
                      Delete event
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              Unable to load event details.
            </p>
          )}
        </section>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Delete timeline event?</h2>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove <span className="font-medium text-slate-900">{deleteTarget.title}</span> from
              your timeline.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button className="btn-secondary" type="button" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
                Cancel
              </button>
              <button
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                type="button"
                onClick={() => void confirmDelete()}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete event"}
              </button>
            </div>
          </div>
        </div>
      )}

      <BackToDashboardLink />
    </AppShell>
  );
}
