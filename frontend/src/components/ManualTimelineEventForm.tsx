import { FormEvent, useState } from "react";
import { ApiClientError } from "../api/client";
import type {
  ManualTimelineEventInput,
  ManualTimelineEventType,
  TimelineEventDetail,
} from "../api/timeline";
import type { Specialist } from "../api/specialists";
import { manualEventTypeLabel } from "./TimelineEventIcon";

const EVENT_TYPES: ManualTimelineEventType[] = [
  "DIAGNOSIS",
  "SURGERY",
  "HOSPITALIZATION",
  "TREATMENT",
  "PROCEDURE",
  "MILESTONE",
  "OTHER",
];

type ManualTimelineEventFormProps = {
  initial?: TimelineEventDetail | null;
  specialists: Specialist[];
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: ManualTimelineEventInput) => Promise<void>;
};

function toInput(detail?: TimelineEventDetail | null): ManualTimelineEventInput {
  return {
    eventType: detail?.manualEventType ?? "OTHER",
    title: detail?.title ?? "",
    eventDate: detail?.eventDate ?? "",
    endDate: detail?.endDate ?? "",
    description: detail?.details.find((field) => field.label === "Description")?.value ?? "",
    location: detail?.details.find((field) => field.label === "Location")?.value ?? "",
    specialistId: "",
  };
}

export function ManualTimelineEventForm({
  initial,
  specialists,
  isSubmitting,
  submitLabel,
  onSubmit,
}: ManualTimelineEventFormProps) {
  const [form, setForm] = useState<ManualTimelineEventInput>(() => toInput(initial));
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function updateField<K extends keyof ManualTimelineEventInput>(key: K, value: ManualTimelineEventInput[K]) {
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

    if (!form.eventDate) {
      setFieldErrors({ eventDate: "Event date is required" });
      return;
    }

    if (form.endDate && form.endDate < form.eventDate) {
      setFieldErrors({ endDate: "End date must be on or after event date" });
      return;
    }

    try {
      await onSubmit({
        eventType: form.eventType,
        title: form.title.trim(),
        eventDate: form.eventDate,
        endDate: form.endDate?.trim() || undefined,
        description: form.description?.trim() || undefined,
        location: form.location?.trim() || undefined,
        specialistId: form.specialistId?.trim() || undefined,
      });
    } catch (submitError) {
      if (submitError instanceof ApiClientError) {
        setError(submitError.message);
        if (submitError.body.errors) {
          setFieldErrors(
            Object.fromEntries(submitError.body.errors.map((item) => [item.field, item.message])),
          );
        }
      } else {
        setError("Unable to save timeline event");
      }
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <div>
        <label className="form-label" htmlFor="eventType">
          Event type
        </label>
        <select
          id="eventType"
          className="form-input"
          value={form.eventType}
          onChange={(event) => updateField("eventType", event.target.value as ManualTimelineEventType)}
        >
          {EVENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {manualEventTypeLabel(type)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="form-label" htmlFor="title">
          Title
        </label>
        <input
          id="title"
          className="form-input"
          value={form.title}
          onChange={(event) => updateField("title", event.target.value)}
          maxLength={255}
        />
        {fieldErrors.title && <p className="form-error">{fieldErrors.title}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="form-label" htmlFor="eventDate">
            Event date
          </label>
          <input
            id="eventDate"
            type="date"
            className="form-input"
            value={form.eventDate}
            onChange={(event) => updateField("eventDate", event.target.value)}
          />
          {fieldErrors.eventDate && <p className="form-error">{fieldErrors.eventDate}</p>}
        </div>

        <div>
          <label className="form-label" htmlFor="endDate">
            End date (optional)
          </label>
          <input
            id="endDate"
            type="date"
            className="form-input"
            value={form.endDate ?? ""}
            onChange={(event) => updateField("endDate", event.target.value)}
          />
          {fieldErrors.endDate && <p className="form-error">{fieldErrors.endDate}</p>}
        </div>
      </div>

      <div>
        <label className="form-label" htmlFor="location">
          Location (optional)
        </label>
        <input
          id="location"
          className="form-input"
          value={form.location ?? ""}
          onChange={(event) => updateField("location", event.target.value)}
          maxLength={255}
        />
      </div>

      <div>
        <label className="form-label" htmlFor="specialistId">
          Specialist (optional)
        </label>
        <select
          id="specialistId"
          className="form-input"
          value={form.specialistId ?? ""}
          onChange={(event) => updateField("specialistId", event.target.value)}
        >
          <option value="">No specialist linked</option>
          {specialists.map((specialist) => (
            <option key={specialist.id} value={specialist.id}>
              {specialist.fullName} · {specialist.specialty}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="form-label" htmlFor="description">
          Description (optional)
        </label>
        <textarea
          id="description"
          className="form-input min-h-24"
          value={form.description ?? ""}
          onChange={(event) => updateField("description", event.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
