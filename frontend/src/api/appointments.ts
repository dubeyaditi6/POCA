import { apiRequest } from "./client";

export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";
export type AppointmentFilter = "UPCOMING" | "COMPLETED" | "CANCELLED";

export type LinkedSpecialist = {
  id: string;
  fullName: string;
  specialty: string;
};

export type Appointment = {
  id: string;
  title: string;
  appointmentDate: string;
  startTime: string;
  endTime: string | null;
  appointmentType: string;
  specialist: LinkedSpecialist | null;
  location: string | null;
  status: AppointmentStatus;
  preparationNotes: string | null;
  questionsToAsk: string | null;
  appointmentNotes: string | null;
  followUpInstructions: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AppointmentInput = {
  title: string;
  appointmentDate: string;
  startTime: string;
  endTime?: string;
  appointmentType: string;
  specialistId?: string;
  location?: string;
  status?: AppointmentStatus;
  preparationNotes?: string;
  questionsToAsk?: string;
  appointmentNotes?: string;
  followUpInstructions?: string;
};

export function listAppointments(filter?: AppointmentFilter): Promise<Appointment[]> {
  const query = filter ? `?filter=${encodeURIComponent(filter)}` : "";
  return apiRequest<Appointment[]>(`/api/v1/appointments${query}`);
}

export function listUpcomingAppointments(): Promise<Appointment[]> {
  return apiRequest<Appointment[]>("/api/v1/appointments/upcoming");
}

export function createAppointment(payload: AppointmentInput): Promise<Appointment> {
  return apiRequest<Appointment>("/api/v1/appointments", { method: "POST", body: payload });
}

export function updateAppointment(id: string, payload: AppointmentInput): Promise<Appointment> {
  return apiRequest<Appointment>(`/api/v1/appointments/${id}`, { method: "PUT", body: payload });
}

export function deleteAppointment(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/appointments/${id}`, { method: "DELETE" });
}
