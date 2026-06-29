/**
 * Centralised API client for the SECURE_AUTH backend.
 *
 * All endpoints read the base URL from the VITE_API_BASE_URL env variable so
 * that switching between local development, staging, and production requires
 * only a single env change.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Build headers, optionally injecting a Bearer token. */
function headers(token?: string | null, json = false): HeadersInit {
  const h: HeadersInit = {};
  if (json) h["Content-Type"] = "application/json";
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

/**
 * Unwrap a fetch Response: parses JSON and throws on non-2xx status.
 * The error message prefers the API's `message` field when present.
 */
async function unwrap<T>(res: Response): Promise<T> {
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error((data.message as string | undefined) ?? `HTTP ${res.status}`);
  }
  return data as T;
}

// ---------------------------------------------------------------------------
// Auth endpoints
// ---------------------------------------------------------------------------

export interface LoginResponse {
  access_token?: string;
  user?: { id: string; email: string; firstName: string; lastName: string };
  mfaPending?: boolean;
  pendingToken?: string;
}

/** POST /auth/login — credentials-based login (stage 1). */
export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: headers(null, true),
    body: JSON.stringify({ email, password }),
  });
  return unwrap<LoginResponse>(res);
}

/** POST /auth/login/totp — TOTP verification (stage 2). */
export async function loginTotp(pendingToken: string, code: string): Promise<LoginResponse> {
  const res = await fetch(`${BASE_URL}/auth/login/totp`, {
    method: "POST",
    headers: headers(pendingToken, true),
    body: JSON.stringify({ code }),
  });
  return unwrap<LoginResponse>(res);
}

/** POST /auth/totp/backup — backup-code login (stage 2 fallback). */
export async function loginWithBackupCode(
  pendingToken: string,
  code: string,
): Promise<LoginResponse> {
  const res = await fetch(`${BASE_URL}/auth/totp/backup`, {
    method: "POST",
    headers: headers(pendingToken, true),
    body: JSON.stringify({ code }),
  });
  return unwrap<LoginResponse>(res);
}

// ---------------------------------------------------------------------------
// TOTP / MFA management endpoints  (require a full JWT access token)
// ---------------------------------------------------------------------------

export interface TotpStatusResponse {
  enabled: boolean;
}

/** GET /auth/totp/status — fetch MFA enabled state for the current user. */
export async function getTotpStatus(token: string): Promise<TotpStatusResponse> {
  const res = await fetch(`${BASE_URL}/auth/totp/status`, {
    headers: headers(token),
  });
  return unwrap<TotpStatusResponse>(res);
}

export interface TotpSetupResponse {
  qrDataUrl: string;
  secret: string;
}

/** POST /auth/totp/setup — initialise TOTP enrollment (returns QR + secret). */
export async function setupTotp(token: string): Promise<TotpSetupResponse> {
  const res = await fetch(`${BASE_URL}/auth/totp/setup`, {
    method: "POST",
    headers: headers(token),
  });
  return unwrap<TotpSetupResponse>(res);
}

export interface TotpConfirmResponse {
  backupCodes: string[];
}

/** POST /auth/totp/confirm — verify the first code and activate TOTP. */
export async function confirmTotp(token: string, code: string): Promise<TotpConfirmResponse> {
  const res = await fetch(`${BASE_URL}/auth/totp/confirm`, {
    method: "POST",
    headers: headers(token, true),
    body: JSON.stringify({ code }),
  });
  return unwrap<TotpConfirmResponse>(res);
}

/** POST /auth/totp/disable — deactivate TOTP using a live code. */
export async function disableTotp(token: string, code: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/auth/totp/disable`, {
    method: "POST",
    headers: headers(token, true),
    body: JSON.stringify({ code }),
  });
  await unwrap<Record<string, unknown>>(res);
}
