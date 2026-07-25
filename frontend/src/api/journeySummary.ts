import { apiRequest, getAccessToken, getApiBaseUrl, notifyUnauthorized } from "./client";

export type JourneyPatientProfileSection = {
  accountEmail: string;
  accountHolderType: string;
  profileId: string;
};

export type JourneyDiagnosisEntry = {
  title: string;
  eventDate: string;
  description: string | null;
};

export type JourneyCareTeamMember = {
  fullName: string;
  specialty: string;
  organization: string | null;
  phoneNumber: string | null;
  email: string | null;
};

export type JourneyMedicationEntry = {
  medicationName: string;
  dosage: string;
  frequency: string;
  startDate: string;
  purpose: string | null;
  specialistName: string | null;
};

export type JourneyHistoryEntry = {
  eventDate: string;
  title: string;
  summary: string;
};

export type JourneyDocumentEntry = {
  displayName: string;
  documentType: string;
  dateOfService: string | null;
  facility: string | null;
  uploadedAt: string;
};

export type JourneyOpinionEntry = {
  opinionLabel: string;
  opinionDate: string;
  organization: string | null;
  summary: string | null;
  recommendedTreatment: string | null;
};

export type JourneyAppointmentEntry = {
  title: string;
  appointmentDate: string;
  startTime: string;
  appointmentType: string;
  location: string | null;
  specialistName: string | null;
};

export type JourneyFollowUpEntry = {
  source: string;
  itemType: "QUESTION" | "FOLLOW_UP" | string;
  text: string;
};

export type JourneySummary = {
  generatedAt: string;
  disclaimer: string;
  patientProfile: JourneyPatientProfileSection;
  diagnosesAndConditions: JourneyDiagnosisEntry[];
  careTeam: JourneyCareTeamMember[];
  activeMedications: JourneyMedicationEntry[];
  treatmentAndProcedureHistory: JourneyHistoryEntry[];
  recentImagingDocuments: JourneyDocumentEntry[];
  recentMedicalDocuments: JourneyDocumentEntry[];
  medicalOpinions: JourneyOpinionEntry[];
  upcomingAppointments: JourneyAppointmentEntry[];
  openQuestionsAndFollowUp: JourneyFollowUpEntry[];
};

export function getJourneySummary(): Promise<JourneySummary> {
  return apiRequest<JourneySummary>("/api/v1/journey-summary");
}

export async function downloadJourneySummaryPdf(): Promise<void> {
  const token = getAccessToken();
  const response = await fetch(`${getApiBaseUrl()}/api/v1/journey-summary/export.pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (response.status === 401) {
    notifyUnauthorized();
    throw new Error("Your session expired. Log in again.");
  }

  if (!response.ok) {
    throw new Error("Unable to download PDF");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `poca-journey-summary-${new Date().toISOString().slice(0, 10)}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}
