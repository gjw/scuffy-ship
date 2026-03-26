import type { EntityVisibility, IsoTimestamp } from '@ship/shared';

import type { ApiAppDependencies, ApiRoute } from '../app/types.js';

interface HealthDependencyStatus {
  readonly kind: string;
  readonly description: string;
  readonly present: boolean;
}

interface HealthResponseBody {
  readonly status: 'ok';
  readonly visibility: EntityVisibility;
  readonly checkedAt: IsoTimestamp;
  readonly environment: ApiAppDependencies['config']['environment'];
  readonly boundaries: {
    readonly config: {
      readonly host: string;
      readonly port: number;
      readonly environment: ApiAppDependencies['config']['environment'];
      readonly present: true;
    };
    readonly persistence: HealthDependencyStatus & {
      readonly health: 'ok' | 'degraded';
    };
    readonly auth: HealthDependencyStatus;
    readonly realtime: HealthDependencyStatus;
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
      environment: dependencies.config.environment,
      boundaries: {
        config: {
          host: dependencies.config.host,
          port: dependencies.config.port,
          environment: dependencies.config.environment,
          present: true,
        },
        persistence: {
          kind: dependencies.persistence.kind,
          description: dependencies.persistence.description,
          present: true,
          health: persistenceHealthy ? 'ok' : 'degraded',
        },
        auth: {
          kind: dependencies.auth.kind,
          description: dependencies.auth.description,
          present: true,
        },
        realtime: {
          kind: dependencies.realtime.kind,
          description: dependencies.realtime.description,
          present: true,
        },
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
