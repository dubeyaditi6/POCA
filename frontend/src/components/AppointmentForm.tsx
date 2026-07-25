import { FormEvent, useState, type ReactNode } from "react";
import { ApiClientError } from "../api/client";
import type { Appointment, AppointmentInput, AppointmentStatus } from "../api/appointments";
import type { Specialist } from "../api/specialists";

const STATUSES: { value: AppointmentStatus; label: string }[] = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

type AppointmentFormProps = {
  initial?: Appointment | null;
  specialists: Specialist[];
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: AppointmentInput) => Promise<void>;
};

function toInput(appointment?: Appointment | null): AppointmentInput {
  return {
    title: appointment?.title ?? "",
    appointmentDate: appointment?.appointmentDate ?? "",
    startTime: appointment?.startTime?.slice(0, 5) ?? "",
    endTime: appointment?.endTime?.slice(0, 5) ?? "",
    appointmentType: appointment?.appointmentType ?? "",
    specialistId: appointment?.specialist?.id ?? "",
    location: appointment?.location ?? "",
    status: appointment?.status ?? "SCHEDULED",
    preparationNotes: appointment?.preparationNotes ?? "",
    questionsToAsk: appointment?.questionsToAsk ?? "",
    appointmentNotes: appointment?.appointmentNotes ?? "",
    followUpInstructions: appointment?.followUpInstructions ?? "",
  };
}

export function AppointmentForm({
  initial,
  specialists,
  isSubmitting,
  submitLabel,
  onSubmit,
}: AppointmentFormProps) {
  const [form, setForm] = useState<AppointmentInput>(() => toInput(initial));
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function updateField<K extends keyof AppointmentInput>(key: K, value: AppointmentInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!form.title.trim()) {
      setFieldErrors({ title: "Title is required" });
      return;
    }

    if (!form.appointmentDate) {
      setFieldErrors({ appointmentDate: "Date is required" });
      return;
    }

    if (!form.startTime) {
      setFieldErrors({ startTime: "Start time is required" });
      return;
    }

    if (!form.appointmentType.trim()) {
      setFieldErrors({ appointmentType: "Appointment type is required" });
      return;
    }

    if (form.endTime && form.endTime <= form.startTime) {
      setFieldErrors({ endTime: "End time must be after start time" });
      return;
    }

    const payload: AppointmentInput = {
      title: form.title.trim(),
      appointmentDate: form.appointmentDate,
      startTime: `${form.startTime}:00`,
      endTime: form.endTime ? `${form.endTime}:00` : undefined,
      appointmentType: form.appointmentType.trim(),
      specialistId: form.specialistId || undefined,
      location: form.location?.trim() || undefined,
      status: form.status,
      preparationNotes: form.preparationNotes?.trim() || undefined,
      questionsToAsk: form.questionsToAsk?.trim() || undefined,
      appointmentNotes: form.appointmentNotes?.trim() || undefined,
      followUpInstructions: form.followUpInstructions?.trim() || undefined,
    };

    try {
      await onSubmit(payload);
    } catch (submitError) {
      if (submitError instanceof ApiClientError && submitError.body.errors?.length) {
        const nextErrors: Record<string, string> = {};
        for (const item of submitError.body.errors) {
          nextErrors[item.field] = item.message;
        }
        setFieldErrors(nextErrors);
        setError(submitError.message);
        return;
      }

      setError(submitError instanceof ApiClientError ? submitError.message : "Unable to save appointment");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" error={fieldErrors.title}>
          <input
            className="input-field"
            value={form.title}
            onChange={(event) => updateField("title", event.target.value)}
            disabled={isSubmitting}
            placeholder="Oncology follow-up"
          />
        </Field>

        <Field label="Appointment type" error={fieldErrors.appointmentType}>
          <input
            className="input-field"
            value={form.appointmentType}
            onChange={(event) => updateField("appointmentType", event.target.value)}
            disabled={isSubmitting}
            placeholder="Follow-up, labs, scan"
          />
        </Field>

        <Field label="Date" error={fieldErrors.appointmentDate}>
          <input
            className="input-field"
            type="date"
            value={form.appointmentDate}
            onChange={(event) => updateField("appointmentDate", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="Status">
          <select
            className="input-field"
            value={form.status}
            onChange={(event) => updateField("status", event.target.value as AppointmentStatus)}
            disabled={isSubmitting}
          >
            {STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Start time" error={fieldErrors.startTime}>
          <input
            className="input-field"
            type="time"
            value={form.startTime}
            onChange={(event) => updateField("startTime", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="End time" error={fieldErrors.endTime}>
          <input
            className="input-field"
            type="time"
            value={form.endTime ?? ""}
            onChange={(event) => updateField("endTime", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="Linked specialist">
          <select
            className="input-field"
            value={form.specialistId ?? ""}
            onChange={(event) => updateField("specialistId", event.target.value)}
            disabled={isSubmitting}
          >
            <option value="">No specialist linked</option>
            {specialists.map((specialist) => (
              <option key={specialist.id} value={specialist.id}>
                {specialist.fullName} · {specialist.specialty}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Location" error={fieldErrors.location}>
          <input
            className="input-field"
            value={form.location ?? ""}
            onChange={(event) => updateField("location", event.target.value)}
            disabled={isSubmitting}
            placeholder="Clinic name or address"
          />
        </Field>
      </div>

      <Field label="Preparation notes">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.preparationNotes ?? ""}
          onChange={(event) => updateField("preparationNotes", event.target.value)}
          disabled={isSubmitting}
          placeholder="What to bring, fasting instructions, etc."
        />
      </Field>

      <Field label="Questions to ask">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.questionsToAsk ?? ""}
          onChange={(event) => updateField("questionsToAsk", event.target.value)}
          disabled={isSubmitting}
          placeholder="Topics you want to cover during the visit"
        />
      </Field>

      <Field label="Notes from the appointment">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.appointmentNotes ?? ""}
          onChange={(event) => updateField("appointmentNotes", event.target.value)}
          disabled={isSubmitting}
          placeholder="Summary after the visit"
        />
      </Field>

      <Field label="Follow-up instructions">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.followUpInstructions ?? ""}
          onChange={(event) => updateField("followUpInstructions", event.target.value)}
          disabled={isSubmitting}
          placeholder="Next steps from your care team"
        />
      </Field>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <button className="btn-primary sm:w-auto" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
