import { getAccessToken, getApiBaseUrl, notifyUnauthorized } from "./client";

export type DocumentType =
  | "CT_REPORT"
  | "MRI_REPORT"
  | "PET_REPORT"
  | "PATHOLOGY_REPORT"
  | "ROUTINE_LAB_WORK"
  | "DOCTORS_NOTE"
  | "DISCHARGE_SUMMARY"
  | "INSURANCE"
  | "OTHER";

/** @deprecated Legacy values kept for display of older records */
export type LegacyDocumentType = "PATHOLOGY" | "LAB_RESULT" | "CLINICAL_NOTE";

export type AnyDocumentType = DocumentType | LegacyDocumentType;

export type DocumentTypeGroup = {
  label: string;
  options: { value: DocumentType; label: string }[];
};

export const DOCUMENT_TYPE_GROUPS: DocumentTypeGroup[] = [
  {
    label: "Imaging reports",
    options: [
      { value: "CT_REPORT", label: "CT report" },
      { value: "MRI_REPORT", label: "MRI report" },
      { value: "PET_REPORT", label: "PET report" },
    ],
  },
  {
    label: "Pathology & labs",
    options: [
      { value: "PATHOLOGY_REPORT", label: "Pathology report" },
      { value: "ROUTINE_LAB_WORK", label: "Routine lab work" },
    ],
  },
  {
    label: "Clinical notes",
    options: [
      { value: "DOCTORS_NOTE", label: "Doctor's note" },
      { value: "DISCHARGE_SUMMARY", label: "Discharge summary" },
    ],
  },
  {
    label: "Administrative",
    options: [
      { value: "INSURANCE", label: "Insurance" },
      { value: "OTHER", label: "Other" },
    ],
  },
];

export const DOCUMENT_TYPE_OPTIONS = DOCUMENT_TYPE_GROUPS.flatMap((group) => group.options);

export type LinkedSpecialist = {
  id: string;
  fullName: string;
  specialty: string;
};

export type PortalConnectionSummary = {
  id: string;
  portalName: string;
  portalUrl: string;
  uploadUrl: string | null;
};

export type MedicalDocument = {
  id: string;
  displayName: string;
  documentType: AnyDocumentType;
  dateOfService: string | null;
  facility: string | null;
  specialist: LinkedSpecialist | null;
  notes: string | null;
  tags: string[];
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  storageKey: string;
  portalConnection: PortalConnectionSummary | null;
  createdAt: string;
  updatedAt: string;
};

export type MedicalDocumentMetadataInput = {
  displayName: string;
  documentType: DocumentType;
  dateOfService?: string;
  facility?: string;
  specialistId?: string;
  notes?: string;
  tags?: string[];
  portalConnectionId?: string;
};

export type DocumentFilters = {
  documentType?: DocumentType;
  facility?: string;
  tag?: string;
  search?: string;
};

function getAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers.Accept = "application/json";
  }
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(`Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

async function parseError(response: Response): Promise<never> {
  if (response.status === 401) notifyUnauthorized();

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await response.json()) as { message?: string };
    throw new Error(body.message ?? `Request failed (${response.status})`);
  }

  throw new Error(`Request failed (${response.status})`);
}

export function listDocuments(filters: DocumentFilters = {}): Promise<MedicalDocument[]> {
  const params = new URLSearchParams();
  if (filters.documentType) params.set("documentType", filters.documentType);
  if (filters.facility?.trim()) params.set("facility", filters.facility.trim());
  if (filters.tag?.trim()) params.set("tag", filters.tag.trim());
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  const query = params.toString();

  return fetch(`${getApiBaseUrl()}/api/v1/documents${query ? `?${query}` : ""}`, {
    headers: {
      Accept: "application/json",
      ...getAuthHeaders(),
    },
  }).then(async (response) => {
    if (!response.ok) return parseError(response);
    return parseJsonResponse<MedicalDocument[]>(response);
  });
}

export function getDocument(id: string): Promise<MedicalDocument> {
  return fetch(`${getApiBaseUrl()}/api/v1/documents/${id}`, {
    headers: {
      Accept: "application/json",
      ...getAuthHeaders(),
    },
  }).then(async (response) => {
    if (!response.ok) return parseError(response);
    return parseJsonResponse<MedicalDocument>(response);
  });
}

export function uploadDocument(file: File, metadata: MedicalDocumentMetadataInput): Promise<MedicalDocument> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append(
    "metadata",
    new File([JSON.stringify(metadata)], "metadata.json", { type: "application/json" }),
  );

  return fetch(`${getApiBaseUrl()}/api/v1/documents`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: formData,
  }).then(async (response) => {
    if (!response.ok) return parseError(response);
    return parseJsonResponse<MedicalDocument>(response);
  });
}

export function updateDocumentMetadata(
  id: string,
  metadata: MedicalDocumentMetadataInput,
): Promise<MedicalDocument> {
  return fetch(`${getApiBaseUrl()}/api/v1/documents/${id}`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(metadata),
  }).then(async (response) => {
    if (!response.ok) return parseError(response);
    return parseJsonResponse<MedicalDocument>(response);
  });
}

export function deleteDocument(id: string): Promise<void> {
  return fetch(`${getApiBaseUrl()}/api/v1/documents/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  }).then(async (response) => {
    if (!response.ok) return parseError(response);
  });
}

export function downloadDocument(id: string, inline = false): Promise<Blob> {
  return fetch(`${getApiBaseUrl()}/api/v1/documents/${id}/download?inline=${inline}`, {
    headers: getAuthHeaders(),
  }).then(async (response) => {
    if (!response.ok) return parseError(response);
    return response.blob();
  });
}

const LEGACY_DOCUMENT_TYPE_LABELS: Record<LegacyDocumentType, string> = {
  PATHOLOGY: "Pathology report",
  LAB_RESULT: "Routine lab work",
  CLINICAL_NOTE: "Doctor's note",
};

export function documentTypeLabel(type: AnyDocumentType) {
  if (type in LEGACY_DOCUMENT_TYPE_LABELS) {
    return LEGACY_DOCUMENT_TYPE_LABELS[type as LegacyDocumentType];
  }
  return DOCUMENT_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type;
}

export function documentTypeGroupLabel(type: AnyDocumentType) {
  if (type === "CT_REPORT" || type === "MRI_REPORT" || type === "PET_REPORT") return "Imaging reports";
  if (type === "PATHOLOGY_REPORT" || type === "PATHOLOGY" || type === "ROUTINE_LAB_WORK" || type === "LAB_RESULT") {
    return "Pathology & labs";
  }
  if (type === "DOCTORS_NOTE" || type === "CLINICAL_NOTE" || type === "DISCHARGE_SUMMARY") return "Clinical notes";
  return "Administrative";
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ACCEPTED_FILE_TYPES = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
};

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function groupDocumentsByType(documents: MedicalDocument[]) {
  const groups = new Map<string, MedicalDocument[]>();

  for (const document of documents) {
    const label = documentTypeGroupLabel(document.documentType);
    const current = groups.get(label) ?? [];
    current.push(document);
    groups.set(label, current);
  }

  return [
    "Imaging reports",
    "Pathology & labs",
    "Clinical notes",
    "Administrative",
  ].map((label) => ({ label, documents: groups.get(label) ?? [] }));
}
