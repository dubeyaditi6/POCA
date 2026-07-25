import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { listUpcomingAppointments, type Appointment } from "../api/appointments";
import { ApiClientError } from "../api/client";
import { documentTypeLabel, listDocuments, type MedicalDocument } from "../api/documents";
import { listMedicalOpinions, type MedicalOpinion } from "../api/medicalOpinions";
import { listMedications, type Medication } from "../api/medications";
import { listTimelineEvents, type TimelineEvent } from "../api/timeline";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { DashboardSection } from "../components/DashboardSection";
import { TimelineEventIcon, categoryLabel } from "../components/TimelineEventIcon";

const QUICK_ACTIONS = [
  { label: "Add appointment", href: "/appointments?create=1", description: "Schedule a visit" },
  { label: "Add medication", href: "/medications?create=1", description: "Track a prescription" },
  { label: "Upload document", href: "/documents?create=1", description: "Store a report or note" },
  { label: "Add opinion", href: "/opinions?create=1", description: "Record a second opinion" },
  { label: "Add timeline event", href: "/timeline?create=1", description: "Log a milestone or procedure" },
] as const;

function accountTypeLabel(type?: string) {
  if (type === "CAREGIVER") return "Caregiver";
  if (type === "PATIENT") return "Patient";
  return type ?? "—";
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatUploadedAt(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function medicationSummary(medication: Medication) {
  return `${medication.dosage} ${medication.unit} · ${medication.frequency}`;
}

function recentTimelineEvents(events: TimelineEvent[], limit = 5) {
  return [...events]
    .sort((left, right) => right.eventDate.localeCompare(left.eventDate) || right.title.localeCompare(left.title))
    .slice(0, limit);
}

function recentDocuments(documents: MedicalDocument[], limit = 4) {
  return [...documents]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, limit);
}

function opinionsWithFollowUp(opinions: MedicalOpinion[]) {
  return opinions.filter((opinion) => opinion.followUpActions?.trim());
}

type LoadState<T> = {
  data: T;
  isLoading: boolean;
  error: string | null;
};

function emptyLoadState<T>(data: T): LoadState<T> {
  return { data, isLoading: true, error: null };
}

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [appointments, setAppointments] = useState<LoadState<Appointment[]>>(emptyLoadState([]));
  const [medications, setMedications] = useState<LoadState<Medication[]>>(emptyLoadState([]));
  const [documents, setDocuments] = useState<LoadState<MedicalDocument[]>>(emptyLoadState([]));
  const [timelineEvents, setTimelineEvents] = useState<LoadState<TimelineEvent[]>>(emptyLoadState([]));
  const [opinions, setOpinions] = useState<LoadState<MedicalOpinion[]>>(emptyLoadState([]));

  useEffect(() => {
    void Promise.all([
      listUpcomingAppointments()
        .then((data) => setAppointments({ data: data.slice(0, 3), isLoading: false, error: null }))
        .catch((error: unknown) =>
          setAppointments({
            data: [],
            isLoading: false,
            error: error instanceof ApiClientError ? error.message : "Unable to load appointments",
          }),
        ),
      listMedications("ACTIVE")
        .then((data) => setMedications({ data, isLoading: false, error: null }))
        .catch((error: unknown) =>
          setMedications({
            data: [],
            isLoading: false,
            error: error instanceof ApiClientError ? error.message : "Unable to load medications",
          }),
        ),
      listDocuments()
        .then((data) => setDocuments({ data, isLoading: false, error: null }))
        .catch((error: unknown) =>
          setDocuments({
            data: [],
            isLoading: false,
            error: error instanceof ApiClientError ? error.message : "Unable to load documents",
          }),
        ),
      listTimelineEvents()
        .then((data) => setTimelineEvents({ data, isLoading: false, error: null }))
        .catch((error: unknown) =>
          setTimelineEvents({
            data: [],
            isLoading: false,
            error: error instanceof ApiClientError ? error.message : "Unable to load timeline",
          }),
        ),
      listMedicalOpinions()
        .then((data) => setOpinions({ data, isLoading: false, error: null }))
        .catch((error: unknown) =>
          setOpinions({
            data: [],
            isLoading: false,
            error: error instanceof ApiClientError ? error.message : "Unable to load opinions",
          }),
        ),
    ]);
  }, []);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  const firstName = user?.email?.split("@")[0];
  const recentDocs = recentDocuments(documents.data);
  const recentTimeline = recentTimelineEvents(timelineEvents.data);
  const followUps = opinionsWithFollowUp(opinions.data);

  return (
    <AppShell
      email={user?.email}
      onLogout={handleLogout}
      isLoggingOut={isLoggingOut}
      activeNav="dashboard"
    >
      <header className="surface-card-highlight p-6 sm:p-8">
        <p className="text-sm font-medium text-poca-700">Welcome back</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          {firstName ? `${firstName}'s care overview` : "Your care overview"}
        </h1>
        <dl className="mt-4 flex flex-wrap gap-3 text-sm">
          <div className="rounded-full bg-poca-100 px-3 py-1 text-poca-800">
            <span className="text-poca-600">Account</span>{" "}
            <span className="font-medium">{accountTypeLabel(user?.accountHolderType)}</span>
          </div>
          {user?.email && (
            <div className="rounded-full bg-poca-100 px-3 py-1 text-poca-800">
              <span className="text-poca-600">Signed in as</span>{" "}
              <span className="font-medium">{user.email}</span>
            </div>
          )}
        </dl>
        <div className="mt-5">
          <Link className="btn-secondary sm:w-auto" to="/journey-summary">
            Review journey summary
          </Link>
        </div>
      </header>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-poca-700">Quick actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.href}
              className="surface-card block p-4 transition hover:border-poca-300 hover:from-poca-50 hover:to-poca-100/70"
              to={action.href}
            >
              <p className="text-sm font-semibold text-slate-900">{action.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{action.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <DashboardSection
            title="Upcoming appointments"
            description="Your next three scheduled visits."
            viewAllHref="/appointments"
            isLoading={appointments.isLoading}
            error={appointments.error}
            isEmpty={appointments.data.length === 0}
            emptyTitle="No upcoming appointments"
            emptyDescription="Add your next oncology visit to keep preparation notes and questions in one place."
            emptyAction={
              <Link className="text-sm font-semibold text-poca-700 hover:underline" to="/appointments?create=1">
                Add appointment
              </Link>
            }
          >
            <ul className="space-y-3">
              {appointments.data.map((appointment) => (
                <li key={appointment.id} className="surface-item">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">{appointment.title}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {formatDate(appointment.appointmentDate)} · {appointment.startTime.slice(0, 5)}
                        {appointment.specialist ? ` · ${appointment.specialist.fullName}` : ""}
                      </p>
                    </div>
                    <span className="surface-pill">
                      {appointment.appointmentType}
                    </span>
                  </div>
                  {appointment.location && (
                    <p className="mt-2 text-xs text-slate-500">{appointment.location}</p>
                  )}
                </li>
              ))}
            </ul>
          </DashboardSection>

          <DashboardSection
            title="Active medications"
            description="Prescriptions and treatments you are currently taking."
            viewAllHref="/medications"
            isLoading={medications.isLoading}
            error={medications.error}
            isEmpty={medications.data.length === 0}
            emptyTitle="No active medications"
            emptyDescription="Add medications to track dosage, frequency, and prescribing specialists."
            emptyAction={
              <Link className="text-sm font-semibold text-poca-700 hover:underline" to="/medications?create=1">
                Add medication
              </Link>
            }
          >
            <ul className="space-y-3">
              {medications.data.slice(0, 6).map((medication) => (
                <li key={medication.id} className="surface-item">
                  <p className="font-medium text-slate-900">{medication.medicationName}</p>
                  <p className="mt-1 text-sm text-slate-600">{medicationSummary(medication)}</p>
                  {medication.purpose && (
                    <p className="mt-2 text-xs text-slate-500">Purpose: {medication.purpose}</p>
                  )}
                </li>
              ))}
            </ul>
            {medications.data.length > 6 && (
              <p className="mt-3 text-xs text-slate-500">
                Showing 6 of {medications.data.length} active medications.
              </p>
            )}
          </DashboardSection>

          <DashboardSection
            title="Recently uploaded documents"
            description="The latest reports and notes added to your library."
            viewAllHref="/documents"
            isLoading={documents.isLoading}
            error={documents.error}
            isEmpty={recentDocs.length === 0}
            emptyTitle="No documents yet"
            emptyDescription="Upload pathology, imaging, or clinical notes to keep them organized."
            emptyAction={
              <Link className="text-sm font-semibold text-poca-700 hover:underline" to="/documents?create=1">
                Upload document
              </Link>
            }
          >
            <ul className="space-y-3">
              {recentDocs.map((document) => (
                <li key={document.id} className="surface-item">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">{document.displayName}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {documentTypeLabel(document.documentType)}
                        {document.dateOfService ? ` · Service ${formatDate(document.dateOfService)}` : ""}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500">Uploaded {formatUploadedAt(document.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </DashboardSection>
        </div>

        <div className="space-y-6">
          <DashboardSection
            title="Recent timeline events"
            description="Latest entries across your care journey."
            viewAllHref="/timeline"
            isLoading={timelineEvents.isLoading}
            error={timelineEvents.error}
            isEmpty={recentTimeline.length === 0}
            emptyTitle="No timeline events yet"
            emptyDescription="Timeline events appear from appointments, documents, medications, opinions, and manual entries."
            emptyAction={
              <Link className="text-sm font-semibold text-poca-700 hover:underline" to="/timeline?create=1">
                Add timeline event
              </Link>
            }
          >
            <ul className="space-y-3">
              {recentTimeline.map((event) => (
                <li key={event.eventKey}>
                  <Link
                    className="flex gap-3 rounded-xl border border-poca-200/70 bg-white/70 px-3 py-3 shadow-sm transition hover:border-poca-300 hover:bg-poca-50/80"
                    to={`/timeline?event=${encodeURIComponent(event.eventKey)}`}
                  >
                    <TimelineEventIcon
                      category={event.category}
                      manualEventType={event.manualEventType}
                      className="h-9 w-9"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        {formatDate(event.eventDate)} · {categoryLabel(event.category)}
                      </p>
                      <p className="mt-0.5 font-medium text-slate-900">{event.title}</p>
                      <p className="mt-1 truncate text-sm text-slate-600">{event.summary}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </DashboardSection>

          <DashboardSection
            title="Follow-up actions"
            description="Outstanding items recorded in medical opinions."
            viewAllHref="/opinions"
            isLoading={opinions.isLoading}
            error={opinions.error}
            isEmpty={followUps.length === 0}
            emptyTitle="No follow-up actions recorded"
            emptyDescription="When an opinion includes follow-up steps, they will appear here."
            emptyAction={
              <Link className="text-sm font-semibold text-poca-700 hover:underline" to="/opinions?create=1">
                Add opinion
              </Link>
            }
          >
            <ul className="space-y-3">
              {followUps.slice(0, 5).map((opinion) => (
                <li key={opinion.id} className="surface-item">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-medium text-slate-900">{opinion.opinionLabel}</p>
                    <span className="text-xs text-slate-500">{formatDate(opinion.opinionDate)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {opinion.followUpActions}
                  </p>
                  <Link
                    className="mt-3 inline-flex text-sm font-medium text-poca-700 hover:underline"
                    to="/opinions"
                  >
                    View opinion
                  </Link>
                </li>
              ))}
            </ul>
          </DashboardSection>
        </div>
      </div>
    </AppShell>
  );
}
