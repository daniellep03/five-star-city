/**
 * Bearer-token storage. Uses localStorage so a session survives reloads.
 * This is real app code (not a sandboxed artifact), so localStorage is fine;
 * access is guarded in case storage is unavailable (e.g. private mode).
 */
const KEY = 'fsc_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    /* storage unavailable — session will be memory-only for this tab */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
