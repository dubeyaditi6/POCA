import { FormEvent, useState, type ReactNode } from "react";
import { ApiClientError } from "../api/client";
import type { LinkedDocumentInput, MedicalOpinion, MedicalOpinionInput } from "../api/medicalOpinions";
import type { Specialist } from "../api/specialists";

const LABEL_SUGGESTIONS = ["First Opinion", "Second Opinion", "Mayo Clinic Review", "Tumor Board Summary"];

type OpinionFormProps = {
  initial?: MedicalOpinion | null;
  specialists: Specialist[];
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: MedicalOpinionInput) => Promise<void>;
};

function toInput(opinion?: MedicalOpinion | null): MedicalOpinionInput {
  return {
    opinionLabel: opinion?.opinionLabel ?? "",
    opinionDate: opinion?.opinionDate ?? "",
    specialistId: opinion?.specialist?.id ?? "",
    organization: opinion?.organization ?? "",
    summary: opinion?.summary ?? "",
    recommendedTreatment: opinion?.recommendedTreatment ?? "",
    supportingReasoning: opinion?.supportingReasoning ?? "",
    risksConcerns: opinion?.risksConcerns ?? "",
    questionsRaised: opinion?.questionsRaised ?? "",
    followUpActions: opinion?.followUpActions ?? "",
    linkedDocuments:
      opinion?.linkedDocuments.map((document) => ({
        documentLabel: document.documentLabel,
        documentUrl: document.documentUrl ?? "",
        notes: document.notes ?? "",
      })) ?? [],
  };
}

export function OpinionForm({
  initial,
  specialists,
  isSubmitting,
  submitLabel,
  onSubmit,
}: OpinionFormProps) {
  const [form, setForm] = useState<MedicalOpinionInput>(() => toInput(initial));
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function updateField<K extends keyof MedicalOpinionInput>(key: K, value: MedicalOpinionInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateDocument(index: number, patch: Partial<LinkedDocumentInput>) {
    setForm((current) => ({
      ...current,
      linkedDocuments: (current.linkedDocuments ?? []).map((document, documentIndex) =>
        documentIndex === index ? { ...document, ...patch } : document,
      ),
    }));
  }

  function addDocument() {
    setForm((current) => ({
      ...current,
      linkedDocuments: [...(current.linkedDocuments ?? []), { documentLabel: "", documentUrl: "", notes: "" }],
    }));
  }

  function removeDocument(index: number) {
    setForm((current) => ({
      ...current,
      linkedDocuments: (current.linkedDocuments ?? []).filter((_, documentIndex) => documentIndex !== index),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!form.opinionLabel.trim()) {
      setFieldErrors({ opinionLabel: "Opinion label is required" });
      return;
    }

    if (!form.opinionDate) {
      setFieldErrors({ opinionDate: "Date is required" });
      return;
    }

    const payload: MedicalOpinionInput = {
      opinionLabel: form.opinionLabel.trim(),
      opinionDate: form.opinionDate,
      specialistId: form.specialistId || undefined,
      organization: form.organization?.trim() || undefined,
      summary: form.summary?.trim() || undefined,
      recommendedTreatment: form.recommendedTreatment?.trim() || undefined,
      supportingReasoning: form.supportingReasoning?.trim() || undefined,
      risksConcerns: form.risksConcerns?.trim() || undefined,
      questionsRaised: form.questionsRaised?.trim() || undefined,
      followUpActions: form.followUpActions?.trim() || undefined,
      linkedDocuments: (form.linkedDocuments ?? [])
        .map((document) => ({
          documentLabel: document.documentLabel.trim(),
          documentUrl: document.documentUrl?.trim() || undefined,
          notes: document.notes?.trim() || undefined,
        }))
        .filter((document) => document.documentLabel.length > 0),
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

      setError(submitError instanceof ApiClientError ? submitError.message : "Unable to save opinion");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Opinion label" error={fieldErrors.opinionLabel}>
          <input
            className="input-field"
            list="opinion-label-suggestions"
            value={form.opinionLabel}
            onChange={(event) => updateField("opinionLabel", event.target.value)}
            disabled={isSubmitting}
            placeholder="First Opinion, Second Opinion"
          />
          <datalist id="opinion-label-suggestions">
            {LABEL_SUGGESTIONS.map((label) => (
              <option key={label} value={label} />
            ))}
          </datalist>
        </Field>

        <Field label="Date" error={fieldErrors.opinionDate}>
          <input
            className="input-field"
            type="date"
            value={form.opinionDate}
            onChange={(event) => updateField("opinionDate", event.target.value)}
            disabled={isSubmitting}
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

        <Field label="Organization or cancer center">
          <input
            className="input-field"
            value={form.organization ?? ""}
            onChange={(event) => updateField("organization", event.target.value)}
            disabled={isSubmitting}
            placeholder="Mayo Clinic, City Cancer Center"
          />
        </Field>
      </div>

      <Field label="Summary">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.summary ?? ""}
          onChange={(event) => updateField("summary", event.target.value)}
          disabled={isSubmitting}
          placeholder="High-level summary of this opinion"
        />
      </Field>

      <Field label="Recommended treatment or next steps">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.recommendedTreatment ?? ""}
          onChange={(event) => updateField("recommendedTreatment", event.target.value)}
          disabled={isSubmitting}
          placeholder="What the specialist recommends doing next"
        />
      </Field>

      <Field label="Supporting reasoning">
        <textarea
          className="input-field min-h-24 resize-y"
          value={form.supportingReasoning ?? ""}
          onChange={(event) => updateField("supportingReasoning", event.target.value)}
          disabled={isSubmitting}
          placeholder="Why they recommend this approach"
        />
      </Field>

      <Field label="Risks or concerns">
        <textarea
          className="input-field min-h-20 resize-y"
          value={form.risksConcerns ?? ""}
          onChange={(event) => updateField("risksConcerns", event.target.value)}
          disabled={isSubmitting}
          placeholder="Side effects, trade-offs, or concerns noted"
        />
      </Field>

      <Field label="Questions raised">
        <textarea
          className="input-field min-h-20 resize-y"
          value={form.questionsRaised ?? ""}
          onChange={(event) => updateField("questionsRaised", event.target.value)}
          disabled={isSubmitting}
          placeholder="Open questions from this visit or review"
        />
      </Field>

      <Field label="Follow-up actions">
        <textarea
          className="input-field min-h-20 resize-y"
          value={form.followUpActions ?? ""}
          onChange={(event) => updateField("followUpActions", event.target.value)}
          disabled={isSubmitting}
          placeholder="Tests, referrals, or next appointments"
        />
      </Field>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-700">Linked documents</p>
            <p className="text-xs text-slate-500">Optional references until document uploads are available.</p>
          </div>
          <button className="btn-secondary" type="button" onClick={addDocument} disabled={isSubmitting}>
            Add document
          </button>
        </div>

        {(form.linkedDocuments ?? []).length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
            No linked documents yet.
          </p>
        ) : (
          <div className="space-y-3">
            {(form.linkedDocuments ?? []).map((document, index) => (
              <div key={index} className="rounded-xl border border-slate-200 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Document label">
                    <input
                      className="input-field"
                      value={document.documentLabel}
                      onChange={(event) => updateDocument(index, { documentLabel: event.target.value })}
                      disabled={isSubmitting}
                      placeholder="Pathology report"
                    />
                  </Field>
                  <Field label="Link or reference">
                    <input
                      className="input-field"
                      value={document.documentUrl ?? ""}
                      onChange={(event) => updateDocument(index, { documentUrl: event.target.value })}
                      disabled={isSubmitting}
                      placeholder="https://..."
                    />
                  </Field>
                </div>
                <Field label="Notes">
                  <textarea
                    className="input-field mt-3 min-h-16 resize-y"
                    value={document.notes ?? ""}
                    onChange={(event) => updateDocument(index, { notes: event.target.value })}
                    disabled={isSubmitting}
                    placeholder="Where to find this document"
                  />
                </Field>
                <button
                  className="mt-3 text-sm font-semibold text-red-700 hover:underline"
                  type="button"
                  onClick={() => removeDocument(index)}
                  disabled={isSubmitting}
                >
                  Remove document
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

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
