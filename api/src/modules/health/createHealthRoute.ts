import type { HealthDependencyStatus, HealthResponse, HealthServices, HealthStatus } from '@ship/shared';

import type { ApiAppDependencies, ApiRoute, DependencyStatus } from '../../lib/app/types.js';

const createServiceStatus = (dependency: DependencyStatus, status: HealthStatus): HealthDependencyStatus => ({
  kind: dependency.kind,
  description: dependency.description,
  present: dependency.present,
  status,
});

const createHealthServices = (
  dependencyStatus: {
    readonly config: DependencyStatus;
    readonly persistence: DependencyStatus;
    readonly auth: DependencyStatus;
    readonly realtime: DependencyStatus;
  },
  persistenceStatus: HealthStatus,
): HealthServices => ({
  config: createServiceStatus(dependencyStatus.config, 'ok'),
  persistence: createServiceStatus(dependencyStatus.persistence, persistenceStatus),
  auth: createServiceStatus(dependencyStatus.auth, 'ok'),
  realtime: createServiceStatus(dependencyStatus.realtime, 'ok'),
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
    const persistenceStatus: HealthStatus = persistenceHealthy ? 'ok' : 'degraded';
    const body: HealthResponse = {
      status: persistenceStatus,
      visibility: 'workspace',
      checkedAt: new Date().toISOString(),
      environment: dependencies.config.environment,
      services: createHealthServices(dependencyStatus, persistenceStatus),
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
