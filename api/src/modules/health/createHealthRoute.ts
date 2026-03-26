import type { EntityVisibility, IsoTimestamp } from '@ship/shared';

import type { ApiAppDependencies, ApiRoute, DependencyStatus } from '../../lib/app/types.js';

interface HealthServiceStatus extends DependencyStatus {
  readonly status: 'ok' | 'degraded';
}

interface HealthResponseBody {
  readonly status: 'ok' | 'degraded';
  readonly visibility: EntityVisibility;
  readonly checkedAt: IsoTimestamp;
  readonly environment: ApiAppDependencies['config']['environment'];
  readonly services: {
    readonly config: HealthServiceStatus;
    readonly persistence: HealthServiceStatus;
    readonly auth: HealthServiceStatus;
    readonly realtime: HealthServiceStatus;
  };
}

const createServiceStatus = (
  dependency: DependencyStatus,
  status: HealthServiceStatus['status'],
): HealthServiceStatus => ({
  ...dependency,
  status,
});

export const createHealthRoute = (
  dependencies: ApiAppDependencies,
  dependencyStatus: {
    readonly config: DependencyStatus;
    readonly persistence: DependencyStatus;
    readonly auth: DependencyStatus;
    readonly realtime: DependencyStatus;
  },
): ApiRoute => ({
  method: 'GET',
  path: '/health',
  async handler() {
    const persistenceHealthy = await dependencies.persistence.isHealthy();
    const persistenceStatus = persistenceHealthy ? 'ok' : 'degraded';
    const status: HealthResponseBody['status'] = persistenceStatus;
    const body: HealthResponseBody = {
      status,
      visibility: 'workspace',
      checkedAt: new Date().toISOString(),
      environment: dependencies.config.environment,
      services: {
        config: createServiceStatus(dependencyStatus.config, 'ok'),
        persistence: createServiceStatus(dependencyStatus.persistence, persistenceStatus),
        auth: createServiceStatus(dependencyStatus.auth, 'ok'),
        realtime: createServiceStatus(dependencyStatus.realtime, 'ok'),
      },
    };

    return {
      status: persistenceHealthy ? 200 : 503,
      headers: {
        'content-type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(body),
    };
  },
});
