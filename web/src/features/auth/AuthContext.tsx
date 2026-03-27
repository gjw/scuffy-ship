import type { AuthResponse, LoginRequest, RegisterRequest, SessionStatus } from '@ship/shared';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { authClient, AuthClientError } from './authClient.js';
import { clearStoredSessionToken, readStoredSessionToken, writeStoredSessionToken } from './authStorage.js';

export interface AuthState {
  status: 'bootstrapping' | 'anonymous' | 'authenticated';
  session: AuthResponse | null;
  sessionStatus: SessionStatus | null;
  errorMessage: string | null;
}

export interface AuthContextValue extends AuthState {
  login(request: LoginRequest): Promise<void>;
  register(request: RegisterRequest): Promise<void>;
  logout(): Promise<void>;
  refresh(): Promise<void>;
  clearError(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getErrorMessage(error: unknown): string {
  if (error instanceof AuthClientError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected authentication error.';
}

function createAnonymousState(): AuthState {
  return {
    status: 'anonymous',
    session: null,
    sessionStatus: null,
    errorMessage: null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: 'bootstrapping',
    session: null,
    sessionStatus: null,
    errorMessage: null,
  });

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async (): Promise<void> => {
      const storedToken = readStoredSessionToken();
      if (storedToken === null) {
        if (!cancelled) {
          setState(createAnonymousState());
        }
        return;
      }

      try {
        const sessionStatus = await authClient.getSessionStatus(storedToken);
        if (!sessionStatus.active) {
          clearStoredSessionToken();
          if (!cancelled) {
            setState({
              ...createAnonymousState(),
              sessionStatus,
            });
          }
          return;
        }

        const session = await authClient.refreshSession(storedToken);
        writeStoredSessionToken(session.session.sessionToken);
        if (!cancelled) {
          setState({
            status: 'authenticated',
            session,
            sessionStatus,
            errorMessage: null,
          });
        }
      } catch (error: unknown) {
        clearStoredSessionToken();
        if (!cancelled) {
          setState({
            ...createAnonymousState(),
            errorMessage: getErrorMessage(error),
          });
        }
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      clearError() {
        setState((currentState) => ({
          ...currentState,
          errorMessage: null,
        }));
      },
      async login(request: LoginRequest) {
        const session = await authClient.login(request);
        writeStoredSessionToken(session.session.sessionToken);
        setState({
          status: 'authenticated',
          session,
          sessionStatus: {
            active: true,
            reason: 'active',
            membershipStatus: session.workspace.membership.status,
          },
          errorMessage: null,
        });
      },
      async register(request: RegisterRequest) {
        const session = await authClient.register(request);
        writeStoredSessionToken(session.session.sessionToken);
        setState({
          status: 'authenticated',
          session,
          sessionStatus: {
            active: true,
            reason: 'active',
            membershipStatus: session.workspace.membership.status,
          },
          errorMessage: null,
        });
      },
      async logout() {
        const sessionToken = state.session?.session.sessionToken ?? readStoredSessionToken();
        clearStoredSessionToken();

        if (sessionToken !== null) {
          try {
            await authClient.logout(sessionToken);
          } catch {
            // noop: local logout should still succeed if server session is already gone
          }
        }

        setState(createAnonymousState());
      },
      async refresh() {
        const sessionToken = state.session?.session.sessionToken ?? readStoredSessionToken();
        if (sessionToken === null) {
          setState(createAnonymousState());
          return;
        }

        const session = await authClient.refreshSession(sessionToken);
        writeStoredSessionToken(session.session.sessionToken);
        setState({
          status: 'authenticated',
          session,
          sessionStatus: {
            active: true,
            reason: 'active',
            membershipStatus: session.workspace.membership.status,
          },
          errorMessage: null,
        });
      },
    }),
    [state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return context;
}
