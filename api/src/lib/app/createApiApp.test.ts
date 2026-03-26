import { describe, expect, it } from 'vitest';

import { createDefaultDependencies } from '../bootstrap/createDefaultDependencies.js';
import { createApiApp } from './createApiApp.js';
import type { RequestContext } from './types.js';

const createRequestContext = (path: string): RequestContext => ({
  method: 'GET',
  url: new URL(`http://localhost${path}`),
  requestId: 'req-test',
  headers: {},
});

describe('createApiApp', () => {
  it('lists the bootstrap route registry including health and placeholder modules', () => {
    const app = createApiApp(createDefaultDependencies({
      host: '127.0.0.1',
      port: 3000,
      environment: 'test',
    }));

    expect(app.modules.map((moduleRegistration) => moduleRegistration.name)).toEqual([
      'issues',
      'programs',
      'sprints',
      'notifications',
    ]);

    expect(app.listRoutes().map((route) => `${route.method} ${route.path}`)).toEqual([
      'GET /health',
      'GET /issues',
      'GET /programs',
      'GET /sprints',
      'GET /notifications',
    ]);
  });

  it('serves health payload with dependency boundary presence and persistence health', async () => {
    const app = createApiApp(createDefaultDependencies({
      host: '127.0.0.1',
      port: 3001,
      environment: 'test',
    }));

    const response = await app.handleRequest(createRequestContext('/health/'));

    expect(response.status).toBe(200);
    expect(response.headers).toEqual({
      'content-type': 'application/json; charset=utf-8',
    });

    const body = JSON.parse(response.body ?? '') as {
      status: string;
      environment: string;
      boundaries: {
        config: { host: string; port: number; environment: string; present: boolean };
        persistence: { kind: string; description: string; present: boolean; health: string };
        auth: { kind: string; description: string; present: boolean };
        realtime: { kind: string; description: string; present: boolean };
      };
    };

    expect(body.status).toBe('ok');
    expect(body.environment).toBe('test');
    expect(body.boundaries.config).toEqual({
      host: '127.0.0.1',
      port: 3001,
      environment: 'test',
      present: true,
    });
    expect(body.boundaries.persistence.present).toBe(true);
    expect(body.boundaries.persistence.health).toBe('ok');
    expect(body.boundaries.auth.present).toBe(true);
    expect(body.boundaries.realtime.present).toBe(true);
  });
});
