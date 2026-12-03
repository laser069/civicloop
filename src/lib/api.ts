const API_BASE = (process.env.NEXT_PUBLIC_API_URL) ?? "";
const TOKEN_KEY = "civicloop.token";

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

// --- session token (persisted in localStorage, observable) ---

type SessionListener = () => void;
const listeners = new Set<SessionListener>();

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Storage unavailable: the session just won't survive a reload.
  }
  listeners.forEach((listener) => listener());
}

export function onSessionChange(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// --- requests ---

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

async function parseResponse<T>(response: Response): Promise<T> {
  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    // Non-JSON body (e.g. proxy error); handled below.
  }
  if (!response.ok || !body?.success) {
    const code = body?.error?.code ?? "network-error";
    const message =
      body?.error?.message ??
      "Unable to reach the server. Check that the API is running.";
    if (response.status === 401 && getToken()) {
      // Token expired or revoked: drop the session so the UI returns to login.
      setToken(null);
    }
    throw new ApiError(code, message, response.status);
  }
  return body.data as T;
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiRequest<T>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  body?: unknown
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers: {
        ...authHeaders(),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "network-error",
      "Unable to reach the server. Check that the API is running.",
      0
    );
  }
  return parseResponse<T>(response);
}

export function apiUrl(path: string): string {
  return `${API_BASE}/api${path}`;
}

export function apiAuthHeaders(): Record<string, string> {
  return authHeaders();
}

// --- polling (replaces realtime listeners) ---

export const POLL_INTERVAL_MS = 5000;

export type Unsubscribe = () => void;

export function poll<T>(
  fetcher: () => Promise<T>,
  onData: (data: T) => void,
  onError: (error: Error) => void,
  intervalMs = POLL_INTERVAL_MS
): Unsubscribe {
  let cancelled = false;
  let inFlight = false;

  const tick = async () => {
    if (cancelled || inFlight) return;
    inFlight = true;
    try {
      const data = await fetcher();
      if (!cancelled) onData(data);
    } catch (err) {
      if (!cancelled) {
        onError(err instanceof Error ? err : new Error("Request failed."));
      }
    } finally {
      inFlight = false;
    }
  };

  void tick();
  const timer = setInterval(() => void tick(), intervalMs);
  return () => {
    cancelled = true;
    clearInterval(timer);
  };
}
