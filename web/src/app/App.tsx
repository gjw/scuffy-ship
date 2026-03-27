import { useEffect, useMemo, useState } from 'react';

import { AdminPage } from '../features/admin/AdminPage.js';
import { AuthProvider, useAuth } from '../features/auth/AuthContext.js';
import { LoginPage } from '../features/auth/LoginPage.js';
import { DashboardPage } from '../features/dashboard/DashboardPage.js';
import { IssuesPage } from '../features/issues/IssuesPage.js';
import { MyWeekPage } from '../features/my-week/MyWeekPage.js';
import { ProgramsPage } from '../features/programs/ProgramsPage.js';
import { ProjectsPage } from '../features/projects/ProjectsPage.js';
import { SearchPage } from '../features/search/SearchPage.js';
import { SettingsPage } from '../features/settings/SettingsPage.js';
import { TeamPage } from '../features/team/TeamPage.js';
import { WeeklyArtifactsPage } from '../features/weekly-artifacts/WeeklyArtifactsPage.js';
import { AppShell } from './AppShell.js';
import { defaultRoutePath, resolveRoute } from './routes.js';

function getHashPath(): string {
  if (typeof window === 'undefined') {
    return defaultRoutePath;
  }

  const hash = window.location.hash.replace(/^#/, '');
  return hash.length > 0 ? hash : defaultRoutePath;
}

function setHashPath(path: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.location.hash = path;
}

function renderPage(routeKey: ReturnType<typeof resolveRoute>['key'], activeRoute: ReturnType<typeof resolveRoute>) {
  switch (routeKey) {
    case 'login':
      return <LoginPage route={activeRoute} />;
    case 'dashboard':
      return <DashboardPage route={activeRoute} />;
    case 'issues':
      return <IssuesPage route={activeRoute} />;
    case 'programs':
      return <ProgramsPage route={activeRoute} />;
    case 'projects':
      return <ProjectsPage route={activeRoute} />;
    case 'my-week':
      return <MyWeekPage route={activeRoute} />;
    case 'team':
      return <TeamPage route={activeRoute} />;
    case 'weekly-artifacts':
      return <WeeklyArtifactsPage route={activeRoute} />;
    case 'admin':
      return <AdminPage route={activeRoute} />;
    case 'settings':
      return <SettingsPage route={activeRoute} />;
    case 'search':
      return <SearchPage route={activeRoute} />;
    default: {
      const exhaustiveCheck: never = routeKey;
      return exhaustiveCheck;
    }
  }
}

function BootstrappedApp() {
  const auth = useAuth();
  const [currentPath, setCurrentPath] = useState<string>(getHashPath);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const syncPath = (): void => {
      setCurrentPath(getHashPath());
    };

    syncPath();
    window.addEventListener('hashchange', syncPath);

    return () => {
      window.removeEventListener('hashchange', syncPath);
    };
  }, []);

  const activeRoute = useMemo(() => resolveRoute(currentPath), [currentPath]);
  const isAuthenticated = auth.status === 'authenticated';

  useEffect(() => {
    if (auth.status === 'bootstrapping') {
      return;
    }

    if (!isAuthenticated && activeRoute.key !== 'login') {
      setHashPath('/login');
      return;
    }

    if (isAuthenticated && activeRoute.key === 'login') {
      setHashPath(defaultRoutePath);
    }
  }, [activeRoute.key, auth.status, isAuthenticated]);

  const page = useMemo(() => {
    if (auth.status === 'bootstrapping') {
      return <p>Checking session…</p>;
    }

    const resolvedRoute = !isAuthenticated && activeRoute.key !== 'login' ? resolveRoute('/login') : activeRoute;
    return renderPage(resolvedRoute.key, resolvedRoute);
  }, [activeRoute, auth.status, isAuthenticated]);

  const shellRoute = !isAuthenticated && activeRoute.key !== 'login' ? resolveRoute('/login') : activeRoute;

  return (
    <AppShell activeRoute={shellRoute} isAuthenticated={isAuthenticated}>
      {page}
    </AppShell>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BootstrappedApp />
    </AuthProvider>
  );
}
