import { apiRequest } from "./client";

export type MedicationStatus = "ACTIVE" | "PAUSED" | "COMPLETED";
export type MedicationFilter = "ACTIVE" | "PAST";

export type LinkedSpecialist = {
  id: string;
  fullName: string;
  specialty: string;
};

export type Medication = {
  id: string;
  medicationName: string;
  dosage: string;
  unit: string;
  frequency: string;
  instructions: string | null;
  specialist: LinkedSpecialist | null;
  startDate: string;
  endDate: string | null;
  status: MedicationStatus;
  purpose: string | null;
  sideEffectsNotes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MedicationInput = {
  medicationName: string;
  dosage: string;
  unit: string;
  frequency: string;
  instructions?: string;
  specialistId?: string;
  startDate: string;
  endDate?: string;
  status?: MedicationStatus;
  purpose?: string;
  sideEffectsNotes?: string;
};

export function listMedications(filter?: MedicationFilter, name?: string): Promise<Medication[]> {
  const params = new URLSearchParams();
  if (filter) params.set("filter", filter);
  if (name?.trim()) params.set("name", name.trim());
  const query = params.toString();
  return apiRequest<Medication[]>(`/api/v1/medications${query ? `?${query}` : ""}`);
}

export function getMedication(id: string): Promise<Medication> {
  return apiRequest<Medication>(`/api/v1/medications/${id}`);
}

export function createMedication(payload: MedicationInput): Promise<Medication> {
  return apiRequest<Medication>("/api/v1/medications", { method: "POST", body: payload });
}

export function updateMedication(id: string, payload: MedicationInput): Promise<Medication> {
  return apiRequest<Medication>(`/api/v1/medications/${id}`, { method: "PUT", body: payload });
}

export function deleteMedication(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/medications/${id}`, { method: "DELETE" });
}
