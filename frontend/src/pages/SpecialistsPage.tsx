import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackToDashboardLink } from "../components/BackToDashboardLink";
import { ApiClientError } from "../api/client";
import {
  createSpecialist,
  deleteSpecialist,
  listSpecialists,
  updateSpecialist,
  type Specialist,
  type SpecialistInput,
} from "../api/specialists";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { SpecialistForm } from "../components/SpecialistForm";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function SpecialistsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">("closed");
  const [editing, setEditing] = useState<Specialist | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Specialist | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadSpecialists(filter = specialtyFilter) {
    setIsLoading(true);
    setError(null);

    try {
      setSpecialists(await listSpecialists(filter));
    } catch (loadError) {
      setSpecialists([]);
      setError(loadError instanceof ApiClientError ? loadError.message : "Unable to load specialists");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadSpecialists(specialtyFilter);
    }, specialtyFilter ? 250 : 0);

    return () => window.clearTimeout(timeoutId);
  }, [specialtyFilter]);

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
  }

  function openEditForm(specialist: Specialist) {
    setEditing(specialist);
    setFormMode("edit");
    setSuccess(null);
  }

  function closeForm() {
    setFormMode("closed");
    setEditing(null);
  }

  async function handleSubmit(payload: SpecialistInput) {
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      if (formMode === "edit" && editing) {
        await updateSpecialist(editing.id, payload);
        setSuccess("Specialist updated.");
      } else {
        await createSpecialist(payload);
        setSuccess("Specialist added.");
      }

      closeForm();
      await loadSpecialists();
    } catch (submitError) {
      throw submitError;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    setError(null);
    setSuccess(null);

    try {
      await deleteSpecialist(deleteTarget.id);
      setDeleteTarget(null);
      setSuccess("Specialist deleted.");
      await loadSpecialists();
    } catch (deleteError) {
      setError(deleteError instanceof ApiClientError ? deleteError.message : "Unable to delete specialist");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppShell email={user?.email} onLogout={handleLogout} isLoggingOut={isLoggingOut} activeNav="specialists">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-poca-700">Care team</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Specialists</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Keep your oncology care team organized in one place.
          </p>
        </div>
        <button className="btn-primary sm:w-auto" type="button" onClick={openCreateForm}>
          Add specialist
        </button>
      </div>

      <div className="mt-6 surface-card p-4">
        <label className="block text-sm font-medium text-slate-700" htmlFor="specialty-filter">
          Filter by specialty
        </label>
        <input
          id="specialty-filter"
          className="input-field mt-2"
          placeholder="e.g. Oncology, Radiology"
          value={specialtyFilter}
          onChange={(event) => setSpecialtyFilter(event.target.value)}
        />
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
              {formMode === "edit" ? "Edit specialist" : "Add specialist"}
            </h2>
            <button className="btn-secondary" type="button" onClick={closeForm} disabled={isSubmitting}>
              Cancel
            </button>
          </div>
          <SpecialistForm
            initial={editing}
            isSubmitting={isSubmitting}
            submitLabel={formMode === "edit" ? "Save changes" : "Add specialist"}
            onSubmit={handleSubmit}
          />
        </div>
      )}

      <section className="mt-6">
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="surface-card h-28 animate-pulse bg-slate-100/80" />
            ))}
          </div>
        ) : specialists.length === 0 ? (
          <div className="surface-card p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No specialists yet</h2>
            <p className="mt-2 text-sm text-slate-600">
              {specialtyFilter.trim()
                ? "No specialists match that specialty filter."
                : "Add your first oncologist, surgeon, or other specialist to get started."}
            </p>
            {!specialtyFilter.trim() && (
              <button className="btn-primary mt-5 sm:w-auto" type="button" onClick={openCreateForm}>
                Add specialist
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {specialists.map((specialist) => (
              <article key={specialist.id} className="surface-card p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">{specialist.fullName}</h2>
                    <p className="mt-1 text-sm font-medium text-poca-700">{specialist.specialty}</p>
                    {specialist.organization && (
                      <p className="mt-2 text-sm text-slate-600">{specialist.organization}</p>
                    )}
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-slate-500">Phone</dt>
                        <dd className="font-medium text-slate-900">{specialist.phoneNumber ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Email</dt>
                        <dd className="font-medium text-slate-900">{specialist.email ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Last appointment</dt>
                        <dd className="font-medium text-slate-900">
                          {formatDate(specialist.lastAppointmentDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Next appointment</dt>
                        <dd className="font-medium text-slate-900">
                          {formatDate(specialist.nextAppointmentDate)}
                        </dd>
                      </div>
                    </dl>
                    {specialist.address && (
                      <p className="mt-3 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Address:</span> {specialist.address}
                      </p>
                    )}
                    {specialist.notes && (
                      <p className="mt-3 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Notes:</span> {specialist.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button className="btn-secondary" type="button" onClick={() => openEditForm(specialist)}>
                      Edit
                    </button>
                    <button
                      className="btn-secondary text-red-700 hover:border-red-200 hover:bg-red-50"
                      type="button"
                      onClick={() => setDeleteTarget(specialist)}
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

      {deleteTarget && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md surface-card p-6 shadow-glow">
            <h2 className="text-lg font-semibold text-slate-900">Delete specialist?</h2>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove <span className="font-medium text-slate-900">{deleteTarget.fullName}</span>{" "}
              from your care team.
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
