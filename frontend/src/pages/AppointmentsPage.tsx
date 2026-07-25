import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackToDashboardLink } from "../components/BackToDashboardLink";
import {
  createAppointment,
  deleteAppointment,
  listAppointments,
  updateAppointment,
  type Appointment,
  type AppointmentFilter,
  type AppointmentInput,
} from "../api/appointments";
import { listSpecialists, type Specialist } from "../api/specialists";
import { ApiClientError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { AppointmentForm } from "../components/AppointmentForm";
import { useCreateFromQuery } from "../hooks/useCreateFromQuery";

const FILTERS: { value: AppointmentFilter; label: string }[] = [
  { value: "UPCOMING", label: "Upcoming" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(value: string | null) {
  if (!value) return "";
  return value.slice(0, 5);
}

function statusLabel(status: Appointment["status"]) {
  if (status === "COMPLETED") return "Completed";
  if (status === "CANCELLED") return "Cancelled";
  return "Scheduled";
}

export function AppointmentsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [filter, setFilter] = useState<AppointmentFilter>("UPCOMING");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">("closed");
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadAppointments(nextFilter = filter) {
    setIsLoading(true);
    setError(null);

    try {
      setAppointments(await listAppointments(nextFilter));
    } catch (loadError) {
      setAppointments([]);
      setError(loadError instanceof ApiClientError ? loadError.message : "Unable to load appointments");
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
    void loadAppointments(filter);
  }, [filter]);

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

  useCreateFromQuery(useCallback(() => openCreateForm(), []));

  function openEditForm(appointment: Appointment) {
    setEditing(appointment);
    setFormMode("edit");
    setSuccess(null);
  }

  function closeForm() {
    setFormMode("closed");
    setEditing(null);
  }

  async function handleSubmit(payload: AppointmentInput) {
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      if (formMode === "edit" && editing) {
        await updateAppointment(editing.id, payload);
        setSuccess("Appointment updated.");
      } else {
        await createAppointment(payload);
        setSuccess("Appointment added.");
      }

      closeForm();
      await loadAppointments();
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
      await deleteAppointment(deleteTarget.id);
      setDeleteTarget(null);
      setSuccess("Appointment deleted.");
      await loadAppointments();
    } catch (deleteError) {
      setError(deleteError instanceof ApiClientError ? deleteError.message : "Unable to delete appointment");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppShell email={user?.email} onLogout={handleLogout} isLoggingOut={isLoggingOut} activeNav="appointments">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-poca-700">Visits</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Appointments</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Track upcoming visits, prep notes, and follow-up instructions.
          </p>
        </div>
        <button className="btn-primary sm:w-auto" type="button" onClick={openCreateForm}>
          Add appointment
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === option.value
                ? "bg-poca-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300"
            }`}
            type="button"
            onClick={() => setFilter(option.value)}
          >
            {option.label}
          </button>
        ))}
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
              {formMode === "edit" ? "Edit appointment" : "Add appointment"}
            </h2>
            <button className="btn-secondary" type="button" onClick={closeForm} disabled={isSubmitting}>
              Cancel
            </button>
          </div>
          <AppointmentForm
            initial={editing}
            specialists={specialists}
            isSubmitting={isSubmitting}
            submitLabel={formMode === "edit" ? "Save changes" : "Add appointment"}
            onSubmit={handleSubmit}
          />
        </div>
      )}

      <section className="mt-6">
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="surface-card h-32 animate-pulse bg-slate-100/80" />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="surface-card p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No appointments here</h2>
            <p className="mt-2 text-sm text-slate-600">
              {filter === "UPCOMING"
                ? "Add your next visit to keep preparation notes and questions in one place."
                : `You don't have any ${filter.toLowerCase()} appointments yet.`}
            </p>
            {filter === "UPCOMING" && (
              <button className="btn-primary mt-5 sm:w-auto" type="button" onClick={openCreateForm}>
                Add appointment
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((appointment) => (
              <article key={appointment.id} className="surface-card p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{appointment.title}</h2>
                      <span className="rounded-full bg-poca-50 px-2.5 py-1 text-xs font-semibold text-poca-800">
                        {statusLabel(appointment.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-poca-700">{appointment.appointmentType}</p>
                    <p className="mt-2 text-sm text-slate-600">
                      {formatDate(appointment.appointmentDate)} · {formatTime(appointment.startTime)}
                      {appointment.endTime ? ` – ${formatTime(appointment.endTime)}` : ""}
                    </p>
                    {appointment.specialist && (
                      <p className="mt-2 text-sm text-slate-600">
                        With {appointment.specialist.fullName} ({appointment.specialist.specialty})
                      </p>
                    )}
                    {appointment.location && (
                      <p className="mt-2 text-sm text-slate-600">{appointment.location}</p>
                    )}
                    {appointment.preparationNotes && (
                      <p className="mt-3 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Prep:</span> {appointment.preparationNotes}
                      </p>
                    )}
                    {appointment.questionsToAsk && (
                      <p className="mt-2 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Questions:</span> {appointment.questionsToAsk}
                      </p>
                    )}
                    {appointment.appointmentNotes && (
                      <p className="mt-2 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Notes:</span> {appointment.appointmentNotes}
                      </p>
                    )}
                    {appointment.followUpInstructions && (
                      <p className="mt-2 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Follow-up:</span>{" "}
                        {appointment.followUpInstructions}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button className="btn-secondary" type="button" onClick={() => openEditForm(appointment)}>
                      Edit
                    </button>
                    <button
                      className="btn-secondary text-red-700 hover:border-red-200 hover:bg-red-50"
                      type="button"
                      onClick={() => setDeleteTarget(appointment)}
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
            <h2 className="text-lg font-semibold text-slate-900">Delete appointment?</h2>
            <p className="mt-2 text-sm text-slate-600">
              This will permanently remove{" "}
              <span className="font-medium text-slate-900">{deleteTarget.title}</span>.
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
