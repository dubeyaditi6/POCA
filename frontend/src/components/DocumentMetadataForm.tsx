import { FormEvent, useState, type ReactNode } from "react";
import {
  DOCUMENT_TYPE_GROUPS,
  type DocumentType,
  type MedicalDocument,
  type MedicalDocumentMetadataInput,
} from "../api/documents";
import type { PortalConnection } from "../api/portalConnections";
import type { Specialist } from "../api/specialists";

type DocumentMetadataFormProps = {
  initial?: MedicalDocument | null;
  specialists: Specialist[];
  portalConnections: PortalConnection[];
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: MedicalDocumentMetadataInput) => Promise<void>;
};

function toInput(document?: MedicalDocument | null): MedicalDocumentMetadataInput {
  return {
    displayName: document?.displayName ?? "",
    documentType: document?.documentType === "PATHOLOGY"
      ? "PATHOLOGY_REPORT"
      : document?.documentType === "LAB_RESULT"
        ? "ROUTINE_LAB_WORK"
        : document?.documentType === "CLINICAL_NOTE"
          ? "DOCTORS_NOTE"
          : (document?.documentType as DocumentType | undefined) ?? "CT_REPORT",
    dateOfService: document?.dateOfService ?? "",
    facility: document?.facility ?? "",
    specialistId: document?.specialist?.id ?? "",
    notes: document?.notes ?? "",
    tags: document?.tags ?? [],
    portalConnectionId: document?.portalConnection?.id ?? "",
  };
}

export function DocumentMetadataForm({
  initial,
  specialists,
  portalConnections,
  isSubmitting,
  submitLabel,
  onSubmit,
}: DocumentMetadataFormProps) {
  const [form, setForm] = useState<MedicalDocumentMetadataInput>(() => toInput(initial));
  const [tagsInput, setTagsInput] = useState(() => (initial?.tags ?? []).join(", "));
  const [error, setError] = useState<string | null>(null);

  function updateField<K extends keyof MedicalDocumentMetadataInput>(
    key: K,
    value: MedicalDocumentMetadataInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!form.displayName.trim()) {
      setError("Display name is required");
      return;
    }

    const payload: MedicalDocumentMetadataInput = {
      displayName: form.displayName.trim(),
      documentType: form.documentType,
      dateOfService: form.dateOfService || undefined,
      facility: form.facility?.trim() || undefined,
      specialistId: form.specialistId || undefined,
      notes: form.notes?.trim() || undefined,
      tags: tagsInput
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
      portalConnectionId: form.portalConnectionId || undefined,
    };

    try {
      await onSubmit(payload);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save document metadata");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Display name">
          <input
            className="input-field"
            value={form.displayName}
            onChange={(event) => updateField("displayName", event.target.value)}
            disabled={isSubmitting}
            placeholder="CT Chest - March 2026"
          />
        </Field>

        <Field label="Document type">
          <select
            className="input-field"
            value={form.documentType}
            onChange={(event) => updateField("documentType", event.target.value as DocumentType)}
            disabled={isSubmitting}
          >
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
        </Field>

        <Field label="Date of service">
          <input
            className="input-field"
            type="date"
            value={form.dateOfService ?? ""}
            onChange={(event) => updateField("dateOfService", event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="Facility">
          <input
            className="input-field"
            value={form.facility ?? ""}
            onChange={(event) => updateField("facility", event.target.value)}
            disabled={isSubmitting}
            placeholder="City Cancer Center"
          />
        </Field>

        <Field label="Specialist">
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

        <Field label="Related patient portal">
          <select
            className="input-field"
            value={form.portalConnectionId ?? ""}
            onChange={(event) => updateField("portalConnectionId", event.target.value)}
            disabled={isSubmitting}
          >
            <option value="">Not linked to a portal</option>
            {portalConnections.map((connection) => (
              <option key={connection.id} value={connection.id}>
                {connection.portalName}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Tags">
        <input
          className="input-field"
          value={tagsInput}
          onChange={(event) => setTagsInput(event.target.value)}
          disabled={isSubmitting}
          placeholder="baseline, chest, follow-up"
        />
      </Field>

      <Field label="Notes">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.notes ?? ""}
          onChange={(event) => updateField("notes", event.target.value)}
          disabled={isSubmitting}
          placeholder="Context about this document"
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
