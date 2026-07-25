import { apiRequest } from "./client";

export type Specialist = {
  id: string;
  fullName: string;
  specialty: string;
  organization: string | null;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  lastAppointmentDate: string | null;
  nextAppointmentDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SpecialistInput = {
  fullName: string;
  specialty: string;
  organization?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  notes?: string;
  lastAppointmentDate?: string;
  nextAppointmentDate?: string;
};

export function listSpecialists(specialty?: string): Promise<Specialist[]> {
  const query = specialty?.trim() ? `?specialty=${encodeURIComponent(specialty.trim())}` : "";
  return apiRequest<Specialist[]>(`/api/v1/specialists${query}`);
}

export function createSpecialist(payload: SpecialistInput): Promise<Specialist> {
  return apiRequest<Specialist>("/api/v1/specialists", { method: "POST", body: payload });
}

export function updateSpecialist(id: string, payload: SpecialistInput): Promise<Specialist> {
  return apiRequest<Specialist>(`/api/v1/specialists/${id}`, { method: "PUT", body: payload });
}

export function deleteSpecialist(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/specialists/${id}`, { method: "DELETE" });
}
