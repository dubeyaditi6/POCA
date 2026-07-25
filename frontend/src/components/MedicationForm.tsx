import { FormEvent, useState, type ReactNode } from "react";
import { ApiClientError } from "../api/client";
import type { Medication, MedicationInput, MedicationStatus } from "../api/medications";
import type { Specialist } from "../api/specialists";

const STATUSES: { value: MedicationStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "PAUSED", label: "Paused" },
  { value: "COMPLETED", label: "Completed" },
];

const COMMON_UNITS = ["mg", "mcg", "g", "mL", "units", "tablets", "capsules", "patches"];

type MedicationFormProps = {
  initial?: Medication | null;
  specialists: Specialist[];
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: MedicationInput) => Promise<void>;
};

function toInput(medication?: Medication | null): MedicationInput {
  return {
    medicationName: medication?.medicationName ?? "",
    dosage: medication?.dosage ?? "",
    unit: medication?.unit ?? "mg",
    frequency: medication?.frequency ?? "",
    instructions: medication?.instructions ?? "",
    specialistId: medication?.specialist?.id ?? "",
    startDate: medication?.startDate ?? "",
    endDate: medication?.endDate ?? "",
    status: medication?.status ?? "ACTIVE",
    purpose: medication?.purpose ?? "",
    sideEffectsNotes: medication?.sideEffectsNotes ?? "",
  };
}

export function MedicationForm({
  initial,
  specialists,
  isSubmitting,
  submitLabel,
  onSubmit,
}: MedicationFormProps) {
  const [form, setForm] = useState<MedicationInput>(() => toInput(initial));
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function updateField<K extends keyof MedicationInput>(key: K, value: MedicationInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!form.medicationName.trim()) {
      setFieldErrors({ medicationName: "Medication name is required" });
      return;
    }

    if (!form.dosage.trim()) {
      setFieldErrors({ dosage: "Dosage is required" });
      return;
    }

    if (!form.unit.trim()) {
      setFieldErrors({ unit: "Unit is required" });
      return;
    }

    if (!form.frequency.trim()) {
      setFieldErrors({ frequency: "Frequency is required" });
      return;
    }

    if (!form.startDate) {
      setFieldErrors({ startDate: "Start date is required" });
      return;
    }

    if (form.endDate && form.endDate < form.startDate) {
      setFieldErrors({ endDate: "End date must be on or after start date" });
      return;
    }

    const payload: MedicationInput = {
      medicationName: form.medicationName.trim(),
      dosage: form.dosage.trim(),
      unit: form.unit.trim(),
      frequency: form.frequency.trim(),
      instructions: form.instructions?.trim() || undefined,
      specialistId: form.specialistId || undefined,
      startDate: form.startDate,
      endDate: form.endDate || undefined,
      status: form.status,
      purpose: form.purpose?.trim() || undefined,
      sideEffectsNotes: form.sideEffectsNotes?.trim() || undefined,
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

      setError(submitError instanceof ApiClientError ? submitError.message : "Unable to save medication");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Medication name" error={fieldErrors.medicationName}>
          <input
            className="input-field"
            value={form.medicationName}
            onChange={(event) => updateField("medicationName", event.target.value)}
            disabled={isSubmitting}
            placeholder="Tamoxifen, Pembrolizumab"
          />
        </Field>

        <Field label="Status">
          <select
            className="input-field"
            value={form.status}
            onChange={(event) => updateField("status", event.target.value as MedicationStatus)}
            disabled={isSubmitting}
          >
            {STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Dosage" error={fieldErrors.dosage}>
          <input
            className="input-field"
            value={form.dosage}
            onChange={(event) => updateField("dosage", event.target.value)}
            disabled={isSubmitting}
            placeholder="20"
          />
        </Field>

        <Field label="Unit" error={fieldErrors.unit}>
          <input
            className="input-field"
            list="medication-units"
            value={form.unit}
            onChange={(event) => updateField("unit", event.target.value)}
            disabled={isSubmitting}
            placeholder="mg"
          />
          <datalist id="medication-units">
            {COMMON_UNITS.map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>
        </Field>

        <Field label="Frequency" error={fieldErrors.frequency}>
          <input
            className="input-field"
            value={form.frequency}
            onChange={(event) => updateField("frequency", event.target.value)}
            disabled={isSubmitting}
            placeholder="Once daily, every 3 weeks"
          />
        </Field>

        <Field label="Prescribing specialist">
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

        <Field label="Start date" error={fieldErrors.startDate}>
          <input
            className="input-field"
            type="date"
            value={form.startDate}
            onChange={(event) => updateField("startDate", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="End date (optional)" error={fieldErrors.endDate}>
          <input
            className="input-field"
            type="date"
            value={form.endDate ?? ""}
            onChange={(event) => updateField("endDate", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>
      </div>

      <Field label="Instructions">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.instructions ?? ""}
          onChange={(event) => updateField("instructions", event.target.value)}
          disabled={isSubmitting}
          placeholder="Take with food, avoid grapefruit, etc."
        />
      </Field>

      <Field label="Purpose">
        <textarea
          className="input-field min-h-20 resize-y"
          value={form.purpose ?? ""}
          onChange={(event) => updateField("purpose", event.target.value)}
          disabled={isSubmitting}
          placeholder="Why this medication was prescribed"
        />
      </Field>

      <Field label="Side effects or notes">
        <textarea
          className="input-field min-h-20 resize-y"
          value={form.sideEffectsNotes ?? ""}
          onChange={(event) => updateField("sideEffectsNotes", event.target.value)}
          disabled={isSubmitting}
          placeholder="Side effects you've noticed or other notes"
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
