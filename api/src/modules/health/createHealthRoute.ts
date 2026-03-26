import type { HealthDependencyStatus, HealthResponse } from '@ship/shared';

import type { ApiAppDependencies, ApiRoute, DependencyStatus } from '../../lib/app/types.js';

const createServiceStatus = (
  dependency: DependencyStatus,
  status: HealthDependencyStatus['status'],
): HealthDependencyStatus => ({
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
    const persistenceStatus: HealthDependencyStatus['status'] = persistenceHealthy ? 'ok' : 'degraded';
    const status: HealthResponse['status'] = persistenceStatus;
    const body: HealthResponse = {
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
