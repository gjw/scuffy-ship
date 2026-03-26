import type { EntityVisibility } from '@ship/shared';

export interface AppRoute {
  key:
    | 'login'
    | 'dashboard'
    | 'issues'
    | 'programs'
    | 'projects'
    | 'my-week'
    | 'team'
    | 'weekly-artifacts'
    | 'admin'
    | 'settings'
    | 'search';
  path: `/${string}`;
  label: string;
  description: string;
  visibility: EntityVisibility;
}

export const appRoutes = [
  {
    key: 'login',
    path: '/login',
    label: 'Login',
    description: 'Workspace login and session entry point.',
    visibility: 'private',
  },
  {
    key: 'dashboard',
    path: '/dashboard',
    label: 'Dashboard',
    description: 'Overview of work, health, and recent activity.',
    visibility: 'workspace',
  },
  {
    key: 'issues',
    path: '/issues',
    label: 'Issues',
    description: 'Track and triage work items across programs and sprints.',
    visibility: 'workspace',
  },
  {
    key: 'programs',
    path: '/programs',
    label: 'Programs',
    description: 'View programs as the root container for planned work.',
    visibility: 'workspace',
  },
  {
    key: 'projects',
    path: '/projects',
    label: 'Projects',
    description: 'Browse projects grouped under programs.',
    visibility: 'workspace',
  },
  {
    key: 'my-week',
    path: '/my-week',
    label: 'My Week',
    description: 'Personal weekly planning, review, and execution surface.',
    visibility: 'private',
  },
  {
    key: 'team',
    path: '/team',
    label: 'Team',
    description: 'Team directory, capacity, and collaboration views.',
    visibility: 'workspace',
  },
  {
    key: 'weekly-artifacts',
    path: '/weekly-artifacts',
    label: 'Weekly Artifacts',
    description: 'Plans, retros, reviews, and related approval workflows.',
    visibility: 'workspace',
  },
  {
    key: 'admin',
    path: '/admin',
    label: 'Admin',
    description: 'Workspace administration and governance tools.',
    visibility: 'private',
  },
  {
    key: 'settings',
    path: '/settings',
    label: 'Settings',
    description: 'User and workspace configuration screens.',
    visibility: 'private',
  },
  {
    key: 'search',
    path: '/search',
    label: 'Search',
    description: 'Global search across work, people, and knowledge.',
    visibility: 'workspace',
  },
] as const satisfies readonly AppRoute[];

export type AppRouteKey = (typeof appRoutes)[number]['key'];

export const defaultRoutePath = '/dashboard';

export function normalizePathname(pathname: string): string {
  if (pathname.length === 0) {
    return defaultRoutePath;
  }

  if (pathname === '/') {
    return defaultRoutePath;
  }

  return pathname.endsWith('/') && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname;
}

export function resolveRoute(pathname: string): AppRoute {
  const normalizedPathname = normalizePathname(pathname);

  return (
    appRoutes.find((route) => route.path === normalizedPathname) ??
    appRoutes.find((route) => route.path === defaultRoutePath) ??
    appRoutes[0]
  );
}
