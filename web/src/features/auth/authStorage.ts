const sessionStorageKey = 'ship.auth.sessionToken';

export function readStoredSessionToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const token = window.localStorage.getItem(sessionStorageKey);
  return token === null || token.trim().length === 0 ? null : token;
}

export function writeStoredSessionToken(sessionToken: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(sessionStorageKey, sessionToken);
}

export function clearStoredSessionToken(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(sessionStorageKey);
}
