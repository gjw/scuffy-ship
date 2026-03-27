import type { AppRoute } from '../../app/routes.js';
import { useState } from 'react';

import { useAuth } from './AuthContext.js';

type AuthMode = 'login' | 'register';

interface AuthFormState {
  email: string;
  password: string;
  workspaceSlug: string;
  displayName: string;
  workspaceName: string;
}

interface LoginPageProps {
  route: AppRoute;
}

const styles = {
  layout: {
    display: 'grid',
    gap: '24px',
    gridTemplateColumns: 'minmax(0, 420px) minmax(0, 1fr)',
    alignItems: 'start',
  },
  card: {
    border: '1px solid #1f2937',
    borderRadius: '16px',
    backgroundColor: '#0f172a',
    padding: '24px',
    boxShadow: '0 20px 45px rgba(15, 23, 42, 0.35)',
  },
  sectionTitle: {
    margin: '0 0 8px',
    fontSize: '1.5rem',
  },
  summary: {
    margin: '0 0 20px',
    color: '#cbd5e1',
    lineHeight: 1.5,
  },
  toggleRow: {
    display: 'inline-flex',
    borderRadius: '999px',
    backgroundColor: '#111827',
    padding: '4px',
    gap: '4px',
    marginBottom: '20px',
  },
  toggleButton: {
    border: 'none',
    borderRadius: '999px',
    padding: '8px 14px',
    cursor: 'pointer',
    backgroundColor: 'transparent',
    color: '#cbd5e1',
    fontWeight: 600,
  },
  toggleButtonActive: {
    backgroundColor: '#2563eb',
    color: '#eff6ff',
  },
  form: {
    display: 'grid',
    gap: '14px',
  },
  field: {
    display: 'grid',
    gap: '6px',
  },
  label: {
    color: '#cbd5e1',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  input: {
    borderRadius: '10px',
    border: '1px solid #334155',
    backgroundColor: '#020617',
    color: '#f8fafc',
    padding: '10px 12px',
    font: 'inherit',
  },
  submitButton: {
    marginTop: '8px',
    border: 'none',
    borderRadius: '12px',
    padding: '12px 16px',
    backgroundColor: '#2563eb',
    color: '#eff6ff',
    cursor: 'pointer',
    fontWeight: 700,
  },
  mutedPanel: {
    border: '1px solid #1e293b',
    borderRadius: '16px',
    padding: '24px',
    backgroundColor: '#111827',
    display: 'grid',
    gap: '16px',
  },
  bulletList: {
    margin: 0,
    paddingLeft: '20px',
    color: '#cbd5e1',
    display: 'grid',
    gap: '8px',
  },
  error: {
    margin: 0,
    borderRadius: '10px',
    border: '1px solid #7f1d1d',
    backgroundColor: '#450a0a',
    color: '#fecaca',
    padding: '10px 12px',
  },
  routeMeta: {
    margin: 0,
    color: '#93c5fd',
    fontSize: '0.8rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
} as const;

const initialFormState: AuthFormState = {
  email: '',
  password: '',
  workspaceSlug: '',
  displayName: '',
  workspaceName: '',
};

export function LoginPage({ route }: LoginPageProps) {
  const auth = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [formState, setFormState] = useState<AuthFormState>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const errorMessage = localError ?? auth.errorMessage;

  const submitLabel = mode === 'login' ? 'Sign in to workspace' : 'Create workspace and continue';

  const handleFieldChange = (field: keyof AuthFormState, value: string): void => {
    setFormState((currentState) => ({
      ...currentState,
      [field]: value,
    }));
    if (localError !== null) {
      setLocalError(null);
    }
    if (auth.errorMessage !== null) {
      auth.clearError();
    }
  };

  const handleModeChange = (nextMode: AuthMode): void => {
    setMode(nextMode);
    setLocalError(null);
    auth.clearError();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setIsSubmitting(true);
    setLocalError(null);
    auth.clearError();

    try {
      if (mode === 'login') {
        await auth.login({
          email: formState.email,
          password: formState.password,
          workspaceSlug: formState.workspaceSlug,
        });
      } else {
        await auth.register({
          email: formState.email,
          password: formState.password,
          displayName: formState.displayName,
          workspaceName: formState.workspaceName,
          workspaceSlug: formState.workspaceSlug,
        });
      }
    } catch (error: unknown) {
      setLocalError(error instanceof Error ? error.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section style={styles.layout}>
      <div style={styles.card}>
        <p style={styles.routeMeta}>{route.label}</p>
        <h3 style={styles.sectionTitle}>Enter your workspace</h3>
        <p style={styles.summary}>
          Sign in with an existing workspace membership, or register the first workspace owner to bootstrap a new Ship installation.
        </p>
        <div style={styles.toggleRow} role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            style={{
              ...styles.toggleButton,
              ...(mode === 'login' ? styles.toggleButtonActive : {}),
            }}
            onClick={() => {
              handleModeChange('login');
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            style={{
              ...styles.toggleButton,
              ...(mode === 'register' ? styles.toggleButtonActive : {}),
            }}
            onClick={() => {
              handleModeChange('register');
            }}
          >
            Register workspace
          </button>
        </div>
        <form style={styles.form} onSubmit={(event) => void handleSubmit(event)}>
          {errorMessage === null ? null : <p style={styles.error}>{errorMessage}</p>}
          <div style={styles.field}>
            <label style={styles.label} htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={formState.email}
              style={styles.input}
              onChange={(event) => {
                handleFieldChange('email', event.currentTarget.value);
              }}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label} htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              value={formState.password}
              style={styles.input}
              onChange={(event) => {
                handleFieldChange('password', event.currentTarget.value);
              }}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label} htmlFor="auth-workspace-slug">
              Workspace slug
            </label>
            <input
              id="auth-workspace-slug"
              type="text"
              autoComplete="organization"
              required
              value={formState.workspaceSlug}
              style={styles.input}
              onChange={(event) => {
                handleFieldChange('workspaceSlug', event.currentTarget.value);
              }}
            />
          </div>
          {mode === 'login' ? null : (
            <>
              <div style={styles.field}>
                <label style={styles.label} htmlFor="auth-display-name">
                  Your display name
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={formState.displayName}
                  style={styles.input}
                  onChange={(event) => {
                    handleFieldChange('displayName', event.currentTarget.value);
                  }}
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label} htmlFor="auth-workspace-name">
                  Workspace name
                </label>
                <input
                  id="auth-workspace-name"
                  type="text"
                  autoComplete="organization-title"
                  required
                  value={formState.workspaceName}
                  style={styles.input}
                  onChange={(event) => {
                    handleFieldChange('workspaceName', event.currentTarget.value);
                  }}
                />
              </div>
            </>
          )}
          <button type="submit" disabled={isSubmitting || auth.status === 'bootstrapping'} style={styles.submitButton}>
            {isSubmitting ? 'Submitting…' : submitLabel}
          </button>
        </form>
      </div>
      <aside style={styles.mutedPanel}>
        <div>
          <h3 style={styles.sectionTitle}>Protected bootstrap rules</h3>
          <p style={styles.summary}>
            Session state is centralized so later feature screens can rely on the current workspace, membership, and refreshed session token.
          </p>
        </div>
        <ul style={styles.bulletList}>
          <li>Anonymous visitors resolve to the login surface before workspace routes render.</li>
          <li>Successful login or registration redirects into the dashboard app shell automatically.</li>
          <li>Bootstrapping validates the stored session token and clears stale local state when the session is missing or expired.</li>
        </ul>
      </aside>
    </section>
  );
}
