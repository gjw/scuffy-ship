import type { ApiAppDependencies } from '../app/types.js';
import type { AuthBoundary } from '../auth/types.js';
import { createMemoryAuth } from '../auth/createMemoryAuth.js';
import type { ApiConfig } from '../config/loadConfig.js';
import { createMemoryPersistence } from '../persistence/createMemoryPersistence.js';
import type { PersistenceAdapter } from '../persistence/types.js';
import { createNoopRealtime } from '../realtime/createNoopRealtime.js';
import type { RealtimeBoundary } from '../realtime/types.js';

export interface DefaultInfrastructureAdapters {
  readonly persistence: PersistenceAdapter;
  readonly auth: AuthBoundary;
  readonly realtime: RealtimeBoundary;
}

const createDefaultInfrastructureAdapters = (): DefaultInfrastructureAdapters => {
  const persistence = createMemoryPersistence();

  return {
    persistence,
    auth: createMemoryAuth({ persistence }),
    realtime: createNoopRealtime(),
  };
};

export const createDefaultDependencies = (config: ApiConfig): ApiAppDependencies => {
  const adapters = createDefaultInfrastructureAdapters();

  return {
    config,
    ...adapters,
  };
};
