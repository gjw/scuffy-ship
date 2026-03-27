import type { CSSProperties, ReactNode } from 'react';

import { useAuth } from '../features/auth/AuthContext.js';
import type { AppRoute } from './routes.js';
import { appRoutes } from './routes.js';

interface AppShellProps {
  activeRoute: AppRoute;
  isAuthenticated: boolean;
  children: ReactNode;
}

const frameStyles = {
  app: {
    display: 'grid',
    gridTemplateColumns: '240px 1fr',
    minHeight: '100vh',
    backgroundColor: '#111827',
    color: '#f9fafb',
    fontFamily: 'Inter, system-ui, sans-serif',
  },
  loginApp: {
    minHeight: '100vh',
    backgroundColor: '#111827',
    color: '#f9fafb',
    fontFamily: 'Inter, system-ui, sans-serif',
    padding: '48px 32px',
  },
  sidebar: {
    borderRight: '1px solid #1f2937',
    padding: '24px 16px',
    backgroundColor: '#0f172a',
  },
  brand: {
    fontSize: '1.25rem',
    fontWeight: 700,
    margin: '0 0 8px',
  },
  subtitle: {
    fontSize: '0.875rem',
    color: '#94a3b8',
    margin: '0 0 24px',
  },
  navList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'grid',
    gap: '8px',
  },
  navLink: {
    display: 'block',
    borderRadius: '10px',
    padding: '10px 12px',
    color: '#cbd5e1',
    textDecoration: 'none',
    border: '1px solid transparent',
  },
  navLinkActive: {
    backgroundColor: '#1d4ed8',
    color: '#eff6ff',
    borderColor: '#60a5fa',
  },
  navMeta: {
    marginTop: '24px',
    borderTop: '1px solid #1e293b',
    paddingTop: '16px',
    display: 'grid',
    gap: '10px',
  },
  navMetaCard: {
    border: '1px solid #1e293b',
    borderRadius: '12px',
    padding: '12px',
    backgroundColor: '#111827',
  },
  navMetaLabel: {
    margin: '0 0 4px',
    color: '#94a3b8',
    fontSize: '0.75rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  navMetaValue: {
    margin: 0,
    color: '#f8fafc',
  },
  sessionCard: {
    marginTop: '16px',
    border: '1px solid #1e293b',
    borderRadius: '12px',
    padding: '12px',
    backgroundColor: '#111827',
    display: 'grid',
    gap: '8px',
  },
  logoutButton: {
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '8px 12px',
    backgroundColor: '#020617',
    color: '#e2e8f0',
    cursor: 'pointer',
    fontWeight: 600,
  },
  main: {
    padding: '32px',
  },
  header: {
    marginBottom: '24px',
  },
  eyebrow: {
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    fontSize: '0.75rem',
    color: '#93c5fd',
    margin: '0 0 8px',
  },
  title: {
    fontSize: '2rem',
    margin: '0 0 8px',
  },
  description: {
    margin: 0,
    color: '#cbd5e1',
    maxWidth: '48rem',
  },
} as const;

function buildNavLinkStyle(isActive: boolean): CSSProperties {
  return isActive ? { ...frameStyles.navLink, ...frameStyles.navLinkActive } : frameStyles.navLink;
}

function LoginLayout({ activeRoute, children }: Pick<AppShellProps, 'activeRoute' | 'children'>) {
  return (
    <div style={frameStyles.loginApp}>
      <header style={frameStyles.header}>
        <p style={frameStyles.eyebrow}>{activeRoute.visibility} surface</p>
        <h1 style={frameStyles.title}>Ship</h1>
        <p style={frameStyles.description}>{activeRoute.description}</p>
      </header>
      {children}
    </div>
  );
}

function ProtectedLayout({ activeRoute, children }: Pick<AppShellProps, 'activeRoute' | 'children'>) {
  const auth = useAuth();
  const workspaceRoutes = appRoutes.filter((route) => route.visibility === 'workspace').length;
  const privateRoutes = appRoutes.filter((route) => route.visibility === 'private').length;
  const workspaceSummary = auth.session?.workspace;
  const user = auth.session?.user;

  return (
    <div style={frameStyles.app}>
      <aside style={frameStyles.sidebar}>
        <h1 style={frameStyles.brand}>Ship</h1>
        <p style={frameStyles.subtitle}>Core work management navigation across programs, projects, issues, and team.</p>
        <nav aria-label="Primary navigation">
          <ul style={frameStyles.navList}>
            {appRoutes
              .filter((route) => route.key !== 'login')
              .map((route) => {
                const isActive = route.key === activeRoute.key;

                return (
                  <li key={route.key}>
                    <a href={`#${route.path}`} style={buildNavLinkStyle(isActive)}>
                      {route.label}
                    </a>
                  </li>
                );
              })}
          </ul>
        </nav>
        <div style={frameStyles.navMeta}>
          <div style={frameStyles.navMetaCard}>
            <p style={frameStyles.navMetaLabel}>Workspace routes</p>
            <p style={frameStyles.navMetaValue}>{workspaceRoutes}</p>
          </div>
          <div style={frameStyles.navMetaCard}>
            <p style={frameStyles.navMetaLabel}>Private routes</p>
            <p style={frameStyles.navMetaValue}>{privateRoutes - 1}</p>
          </div>
        </div>
        {workspaceSummary === undefined || user === undefined ? null : (
          <section style={frameStyles.sessionCard} aria-label="Current session">
            <div>
              <p style={frameStyles.navMetaLabel}>Workspace</p>
              <p style={frameStyles.navMetaValue}>{workspaceSummary.workspace.name}</p>
            </div>
            <div>
              <p style={frameStyles.navMetaLabel}>Signed in as</p>
              <p style={frameStyles.navMetaValue}>{user.displayName}</p>
            </div>
            <div>
              <p style={frameStyles.navMetaLabel}>Membership</p>
              <p style={frameStyles.navMetaValue}>
                {workspaceSummary.membership.role} · {workspaceSummary.membership.status}
              </p>
            </div>
            <button
              type="button"
              style={frameStyles.logoutButton}
              onClick={() => {
                void auth.logout();
              }}
            >
              Sign out
            </button>
          </section>
        )}
      </aside>
      <main style={frameStyles.main}>
        <header style={frameStyles.header}>
          <p style={frameStyles.eyebrow}>{activeRoute.visibility} surface</p>
          <h2 style={frameStyles.title}>{activeRoute.label}</h2>
          <p style={frameStyles.description}>{activeRoute.description}</p>
        </header>
        {children}
      </main>
    </div>
  );
}

export function AppShell({ activeRoute, isAuthenticated, children }: AppShellProps) {
  if (!isAuthenticated || activeRoute.key === 'login') {
    return <LoginLayout activeRoute={activeRoute}>{children}</LoginLayout>;
  }

  return <ProtectedLayout activeRoute={activeRoute}>{children}</ProtectedLayout>;
}
