import { FormEvent, useState, type ReactNode } from "react";
import { ApiClientError } from "../api/client";
import type { Specialist, SpecialistInput } from "../api/specialists";

type SpecialistFormProps = {
  initial?: Specialist | null;
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: SpecialistInput) => Promise<void>;
};

function toInput(specialist?: Specialist | null): SpecialistInput {
  return {
    fullName: specialist?.fullName ?? "",
    specialty: specialist?.specialty ?? "",
    organization: specialist?.organization ?? "",
    phoneNumber: specialist?.phoneNumber ?? "",
    email: specialist?.email ?? "",
    address: specialist?.address ?? "",
    notes: specialist?.notes ?? "",
    lastAppointmentDate: specialist?.lastAppointmentDate ?? "",
    nextAppointmentDate: specialist?.nextAppointmentDate ?? "",
  };
}

export function SpecialistForm({ initial, isSubmitting, submitLabel, onSubmit }: SpecialistFormProps) {
  const [form, setForm] = useState<SpecialistInput>(() => toInput(initial));
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function updateField<K extends keyof SpecialistInput>(key: K, value: SpecialistInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!form.fullName.trim()) {
      setFieldErrors({ fullName: "Full name is required" });
      return;
    }

    if (!form.specialty.trim()) {
      setFieldErrors({ specialty: "Specialty is required" });
      return;
    }

    if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFieldErrors({ email: "Enter a valid email address" });
      return;
    }

    const payload: SpecialistInput = {
      fullName: form.fullName.trim(),
      specialty: form.specialty.trim(),
      organization: form.organization?.trim() || undefined,
      phoneNumber: form.phoneNumber?.trim() || undefined,
      email: form.email?.trim() || undefined,
      address: form.address?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
      lastAppointmentDate: form.lastAppointmentDate || undefined,
      nextAppointmentDate: form.nextAppointmentDate || undefined,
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

      setError(submitError instanceof ApiClientError ? submitError.message : "Unable to save specialist");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={fieldErrors.fullName}>
          <input
            className="input-field"
            value={form.fullName}
            onChange={(event) => updateField("fullName", event.target.value)}
            disabled={isSubmitting}
            placeholder="Dr. Jane Smith"
          />
        </Field>

        <Field label="Specialty" error={fieldErrors.specialty}>
          <input
            className="input-field"
            value={form.specialty}
            onChange={(event) => updateField("specialty", event.target.value)}
            disabled={isSubmitting}
            placeholder="Medical Oncology"
          />
        </Field>

        <Field label="Organization or hospital" error={fieldErrors.organization}>
          <input
            className="input-field"
            value={form.organization ?? ""}
            onChange={(event) => updateField("organization", event.target.value)}
            disabled={isSubmitting}
            placeholder="City Cancer Center"
          />
        </Field>

        <Field label="Phone number" error={fieldErrors.phoneNumber}>
          <input
            className="input-field"
            value={form.phoneNumber ?? ""}
            onChange={(event) => updateField("phoneNumber", event.target.value)}
            disabled={isSubmitting}
            placeholder="555-0100"
          />
        </Field>

        <Field label="Email" error={fieldErrors.email}>
          <input
            className="input-field"
            type="email"
            value={form.email ?? ""}
            onChange={(event) => updateField("email", event.target.value)}
            disabled={isSubmitting}
            placeholder="doctor@hospital.org"
          />
        </Field>

        <Field label="Last appointment date">
          <input
            className="input-field"
            type="date"
            value={form.lastAppointmentDate ?? ""}
            onChange={(event) => updateField("lastAppointmentDate", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="Next appointment date">
          <input
            className="input-field"
            type="date"
            value={form.nextAppointmentDate ?? ""}
            onChange={(event) => updateField("nextAppointmentDate", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>
      </div>

      <Field label="Address">
        <input
          className="input-field"
          value={form.address ?? ""}
          onChange={(event) => updateField("address", event.target.value)}
          disabled={isSubmitting}
          placeholder="123 Main St, City, ST"
        />
      </Field>

      <Field label="Notes">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.notes ?? ""}
          onChange={(event) => updateField("notes", event.target.value)}
          disabled={isSubmitting}
          placeholder="Follow-up questions, referral details, etc."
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
