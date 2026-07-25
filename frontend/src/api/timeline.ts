import { apiRequest } from "./client";

export type TimelineEventCategory =
  | "APPOINTMENT"
  | "DOCUMENT"
  | "MEDICATION"
  | "OPINION"
  | "MANUAL";

export type TimelineSourceType =
  | "APPOINTMENT"
  | "DOCUMENT"
  | "MEDICATION"
  | "OPINION"
  | "MANUAL";

export type ManualTimelineEventType =
  | "DIAGNOSIS"
  | "SURGERY"
  | "HOSPITALIZATION"
  | "TREATMENT"
  | "PROCEDURE"
  | "MILESTONE"
  | "OTHER";

export type TimelineEvent = {
  eventKey: string;
  category: TimelineEventCategory;
  title: string;
  summary: string;
  eventDate: string;
  endDate: string | null;
  sourceType: TimelineSourceType | null;
  sourceId: string | null;
  sourcePath: string | null;
  manualEventType: ManualTimelineEventType | null;
};

export type TimelineDetailField = {
  label: string;
  value: string;
};

export type TimelineEventDetail = {
  eventKey: string;
  category: TimelineEventCategory;
  title: string;
  summary: string;
  eventDate: string;
  endDate: string | null;
  sourceType: TimelineSourceType | null;
  sourceId: string | null;
  sourcePath: string | null;
  manualEventType: ManualTimelineEventType | null;
  details: TimelineDetailField[];
};

export type ManualTimelineEventInput = {
  eventType: ManualTimelineEventType;
  title: string;
  eventDate: string;
  endDate?: string;
  description?: string;
  location?: string;
  specialistId?: string;
};

export function listTimelineEvents(category?: TimelineEventCategory): Promise<TimelineEvent[]> {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  const query = params.toString();
  return apiRequest<TimelineEvent[]>(`/api/v1/timeline${query ? `?${query}` : ""}`);
}

export function getTimelineEventDetail(eventKey: string): Promise<TimelineEventDetail> {
  const params = new URLSearchParams({ eventKey });
  return apiRequest<TimelineEventDetail>(`/api/v1/timeline/events/detail?${params.toString()}`);
}

export function createManualTimelineEvent(payload: ManualTimelineEventInput): Promise<TimelineEventDetail> {
  return apiRequest<TimelineEventDetail>("/api/v1/timeline/manual-events", {
    method: "POST",
    body: payload,
  });
}

export function updateManualTimelineEvent(
  id: string,
  payload: ManualTimelineEventInput,
): Promise<TimelineEventDetail> {
  return apiRequest<TimelineEventDetail>(`/api/v1/timeline/manual-events/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteManualTimelineEvent(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/timeline/manual-events/${id}`, { method: "DELETE" });
}
