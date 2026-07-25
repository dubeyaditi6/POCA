import { apiRequest } from "./client";

export type LinkedSpecialist = {
  id: string;
  fullName: string;
  specialty: string;
  organization: string | null;
};

export type LinkedDocument = {
  id: string;
  documentLabel: string;
  documentUrl: string | null;
  notes: string | null;
};

export type MedicalOpinion = {
  id: string;
  opinionLabel: string;
  opinionDate: string;
  specialist: LinkedSpecialist | null;
  organization: string | null;
  summary: string | null;
  recommendedTreatment: string | null;
  supportingReasoning: string | null;
  risksConcerns: string | null;
  questionsRaised: string | null;
  followUpActions: string | null;
  linkedDocuments: LinkedDocument[];
  createdAt: string;
  updatedAt: string;
};

export type LinkedDocumentInput = {
  documentLabel: string;
  documentUrl?: string;
  notes?: string;
};

export type MedicalOpinionInput = {
  opinionLabel: string;
  opinionDate: string;
  specialistId?: string;
  organization?: string;
  summary?: string;
  recommendedTreatment?: string;
  supportingReasoning?: string;
  risksConcerns?: string;
  questionsRaised?: string;
  followUpActions?: string;
  linkedDocuments?: LinkedDocumentInput[];
};

export type ComparisonAlignment = "AGREE" | "DIFFER" | "PARTIAL" | "INSUFFICIENT";

export type ComparisonFieldValue = {
  opinionId: string;
  opinionLabel: string;
  value: string | null;
};

export type ComparisonField = {
  field: string;
  label: string;
  alignment: ComparisonAlignment;
  values: ComparisonFieldValue[];
};

export type OpinionComparison = {
  opinions: MedicalOpinion[];
  fields: ComparisonField[];
};

export function listMedicalOpinions(label?: string): Promise<MedicalOpinion[]> {
  const query = label?.trim() ? `?label=${encodeURIComponent(label.trim())}` : "";
  return apiRequest<MedicalOpinion[]>(`/api/v1/medical-opinions${query}`);
}

export function getMedicalOpinion(id: string): Promise<MedicalOpinion> {
  return apiRequest<MedicalOpinion>(`/api/v1/medical-opinions/${id}`);
}

export function compareMedicalOpinions(opinionIds: string[]): Promise<OpinionComparison> {
  return apiRequest<OpinionComparison>("/api/v1/medical-opinions/compare", {
    method: "POST",
    body: { opinionIds },
  });
}

export function createMedicalOpinion(payload: MedicalOpinionInput): Promise<MedicalOpinion> {
  return apiRequest<MedicalOpinion>("/api/v1/medical-opinions", { method: "POST", body: payload });
}

export function updateMedicalOpinion(id: string, payload: MedicalOpinionInput): Promise<MedicalOpinion> {
  return apiRequest<MedicalOpinion>(`/api/v1/medical-opinions/${id}`, { method: "PUT", body: payload });
}

export function deleteMedicalOpinion(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/medical-opinions/${id}`, { method: "DELETE" });
}
