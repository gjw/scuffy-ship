import type { HealthDependencyStatus, HealthResponse, HealthServices, HealthStatus } from '@ship/shared';

import type { ApiAppDependencies, ApiRoute, DependencyStatus } from '../app/types.js';

const createServiceStatus = (dependency: DependencyStatus, status: HealthStatus): HealthDependencyStatus => ({
  kind: dependency.kind,
  description: dependency.description,
  present: dependency.present,
  status,
});

const createHealthServices = (
  dependencies: ApiAppDependencies,
  persistenceStatus: HealthStatus,
): HealthServices => {
  const configDependency: DependencyStatus = {
    kind: 'static-config',
    description: `API config loaded for ${dependencies.config.host}:${String(dependencies.config.port)} (${dependencies.config.environment}).`,
    present: true,
  };

  return {
    config: createServiceStatus(configDependency, 'ok'),
    persistence: createServiceStatus(
      {
        kind: dependencies.persistence.kind,
        description: dependencies.persistence.description,
        present: true,
      },
      persistenceStatus,
    ),
    auth: createServiceStatus(
      {
        kind: dependencies.auth.kind,
        description: dependencies.auth.description,
        present: true,
      },
      'ok',
    ),
    realtime: createServiceStatus(
      {
        kind: dependencies.realtime.kind,
        description: dependencies.realtime.description,
        present: true,
      },
      'ok',
    ),
  };
};

export const createHealthRoute = (dependencies: ApiAppDependencies): ApiRoute => ({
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
      services: createHealthServices(dependencies, persistenceStatus),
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
