import { apiRequest } from "./client";

export type PortalConnection = {
  id: string;
  portalName: string;
  portalUrl: string;
  uploadUrl: string | null;
  description: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PortalConnectionInput = {
  portalName: string;
  portalUrl: string;
  uploadUrl?: string;
  description?: string;
  notes?: string;
};

export function listPortalConnections(): Promise<PortalConnection[]> {
  return apiRequest<PortalConnection[]>("/api/v1/portal-connections");
}

export function createPortalConnection(payload: PortalConnectionInput): Promise<PortalConnection> {
  return apiRequest<PortalConnection>("/api/v1/portal-connections", { method: "POST", body: payload });
}

export function updatePortalConnection(
  id: string,
  payload: PortalConnectionInput,
): Promise<PortalConnection> {
  return apiRequest<PortalConnection>(`/api/v1/portal-connections/${id}`, { method: "PUT", body: payload });
}

export function deletePortalConnection(id: string): Promise<void> {
  return apiRequest<void>(`/api/v1/portal-connections/${id}`, { method: "DELETE" });
}
