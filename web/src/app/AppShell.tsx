import type { CSSProperties, ReactNode } from 'react';

import type { AppRoute } from './routes.js';
import { appRoutes } from './routes.js';

interface AppShellProps {
  activeRoute: AppRoute;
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
};

function buildNavLinkStyle(isActive: boolean): CSSProperties {
  return isActive
    ? { ...frameStyles.navLink, ...frameStyles.navLinkActive }
    : frameStyles.navLink;
}

export function AppShell({ activeRoute, children }: AppShellProps) {
  const workspaceRoutes = appRoutes.filter((route) => route.visibility === 'workspace').length;
  const privateRoutes = appRoutes.filter((route) => route.visibility === 'private').length;

  return (
    <div style={frameStyles.app}>
      <aside style={frameStyles.sidebar}>
        <h1 style={frameStyles.brand}>Ship</h1>
        <p style={frameStyles.subtitle}>Core work management navigation across programs, projects, issues, and team.</p>
        <nav aria-label="Primary navigation">
          <ul style={frameStyles.navList}>
            {appRoutes.map((route) => {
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
            <p style={frameStyles.navMetaValue}>{privateRoutes}</p>
          </div>
        </div>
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
