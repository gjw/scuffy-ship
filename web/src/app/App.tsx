import { useEffect, useMemo, useState } from 'react';

import { AdminPage } from '../features/admin/AdminPage';
import { LoginPage } from '../features/auth/LoginPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { IssuesPage } from '../features/issues/IssuesPage';
import { MyWeekPage } from '../features/my-week/MyWeekPage';
import { ProgramsPage } from '../features/programs/ProgramsPage';
import { ProjectsPage } from '../features/projects/ProjectsPage';
import { SearchPage } from '../features/search/SearchPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TeamPage } from '../features/team/TeamPage';
import { WeeklyArtifactsPage } from '../features/weekly-artifacts/WeeklyArtifactsPage';
import { AppShell } from './AppShell';
import { defaultRoutePath, resolveRoute } from './routes';

function getHashPath(): string {
  if (typeof window === 'undefined') {
    return defaultRoutePath;
  }

  const hash = window.location.hash.replace(/^#/, '');
  return hash.length > 0 ? hash : defaultRoutePath;
}

export function App(): JSX.Element {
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

  const page = (() => {
    switch (activeRoute.key) {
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
        const exhaustiveCheck: never = activeRoute.key;
        return exhaustiveCheck;
      }
    }
  })();

  return <AppShell activeRoute={activeRoute}>{page}</AppShell>;
}
