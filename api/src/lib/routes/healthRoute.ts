import type { EntityVisibility, IsoTimestamp } from '@ship/shared';

import type { ApiAppDependencies, ApiRoute } from '../app/types.js';

interface HealthResponseBody {
  readonly status: 'ok';
  readonly visibility: EntityVisibility;
  readonly checkedAt: IsoTimestamp;
  readonly services: {
    readonly persistence: 'ok' | 'degraded';
    readonly auth: 'ok';
    readonly realtime: 'ok';
  };
}

export const createHealthRoute = (dependencies: ApiAppDependencies): ApiRoute => ({
  method: 'GET',
  path: '/health',
  async handler() {
    const persistenceHealthy = await dependencies.persistence.isHealthy();
    const body: HealthResponseBody = {
      status: 'ok',
      visibility: 'workspace',
      checkedAt: new Date().toISOString(),
      services: {
        persistence: persistenceHealthy ? 'ok' : 'degraded',
        auth: 'ok',
        realtime: 'ok',
      },
    };

    return {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(body),
    };
  },
});
