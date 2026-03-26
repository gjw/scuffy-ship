import { describe, expect, it } from 'vitest';

import { createApiApp } from './createApiApp.js';

describe('createApiApp', () => {
  it('registers the root health route', async () => {
    const app = createApiApp({
      config: {
        environment: 'test',
        appName: 'ship-api-test',
        port: 3001,
        host: '127.0.0.1',
        baseUrl: 'http://127.0.0.1:3001',
      },
    });

    const response = await app.handle({
      method: 'GET',
      path: '/health',
      headers: {},
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      appName: 'ship-api-test',
      environment: 'test',
      auth: { mode: 'boundary' },
      realtime: { ok: true },
    });
  });

  it('exposes future module boundaries for planned resources', () => {
    const app = createApiApp();

    expect(app.modules.map((moduleDefinition) => moduleDefinition.key)).toEqual([
      'health',
      'issues',
      'programs',
      'sprints',
      'notifications',
    ]);
  });
});
