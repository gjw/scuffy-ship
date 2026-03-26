import { describe, expect, it } from 'vitest';

import { appRoutes, defaultRoutePath, resolveRoute } from './routes.js';

describe('appRoutes', () => {
  it('covers the expected top-level route map', () => {
    expect(appRoutes.map((route) => route.path)).toEqual([
      '/login',
      '/dashboard',
      '/issues',
      '/programs',
      '/projects',
      '/my-week',
      '/team',
      '/weekly-artifacts',
      '/admin',
      '/settings',
      '/search',
    ]);
  });

  it('resolves the default dashboard route for root and unknown paths', () => {
    expect(defaultRoutePath).toBe('/dashboard');
    expect(resolveRoute('/').path).toBe('/dashboard');
    expect(resolveRoute('/missing').path).toBe('/dashboard');
  });

  it('keeps private surfaces marked private', () => {
    const privateKeys = appRoutes
      .filter((route) => route.visibility === 'private')
      .map((route) => route.key);

    expect(privateKeys).toEqual(['login', 'my-week', 'admin', 'settings']);
  });
});
