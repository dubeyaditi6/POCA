import type { AccountHolderType, User } from "../auth/AuthContext";

const TOKEN_KEY = "poca.accessToken";
const USER_KEY = "poca.user";
const configuredUrl = import.meta.env.VITE_API_BASE_URL;

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized(): void {
  clearSessionStorage();
  unauthorizedHandler?.();
}

export function getAccessToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function clearSessionStorage(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function loadSessionFromStorage(): { accessToken: string; user: unknown } | null {
  const accessToken = sessionStorage.getItem(TOKEN_KEY);
  const userRaw = sessionStorage.getItem(USER_KEY);
  if (!accessToken || !userRaw) return null;

  try {
    return { accessToken, user: JSON.parse(userRaw) as unknown };
  } catch {
    clearSessionStorage();
    return null;
  }
}

export function saveSessionStorage(accessToken: string, user: unknown): void {
  sessionStorage.setItem(TOKEN_KEY, accessToken);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getApiBaseUrl(): string {
  if (configuredUrl) {
    return configuredUrl;
  }

  if (import.meta.env.DEV) {
    return "http://localhost:8080";
  }

  throw new Error("VITE_API_BASE_URL is not configured");
}

export type ApiError = {
  status: number;
  error: string;
  message: string;
  errors?: { field: string; message: string }[];
};

export class ApiClientError extends Error {
  status: number;
  body: ApiError;

  constructor(status: number, body: ApiError) {
    super(body.message);
    this.status = status;
    this.body = body;
  }
}

type AuthResponse = {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  user: User;
};

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.auth !== false) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiClientError(0, {
      status: 0,
      error: "Network Error",
      message: "Unable to reach the server. Check your connection and try again.",
    });
  }

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? ((await response.json()) as ApiError | T)
    : null;

  if (!response.ok) {
    if (response.status === 401 && options.auth !== false) {
      notifyUnauthorized();
    }

    throw new ApiClientError(
      response.status,
      payload && typeof payload === "object" && "message" in payload
        ? (payload as ApiError)
        : { status: response.status, error: response.statusText, message: "Request failed" },
    );
  }

  return payload as T;
}

export function register(payload: {
  email: string;
  password: string;
  accountHolderType: AccountHolderType;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function login(payload: { email: string; password: string }): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function logout(): Promise<void> {
  return apiRequest<void>("/api/v1/auth/logout", { method: "POST" });
}

export function getCurrentUser(): Promise<User> {
  return apiRequest<User>("/api/v1/auth/me");
}

export type ForgotPasswordResponse = {
  message: string;
  resetUrl?: string | null;
};

export function forgotPassword(email: string): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>("/api/v1/auth/forgot-password", {
    method: "POST",
    body: { email },
    auth: false,
  });
}

export function resetPassword(token: string, password: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
    method: "POST",
    body: { token, password },
    auth: false,
  });
}

export type HealthResponse = { status: string; service: string; timestamp: string };

export function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/api/v1/health", { auth: false });
}
