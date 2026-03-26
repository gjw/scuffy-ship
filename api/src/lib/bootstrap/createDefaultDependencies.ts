import type { ApiAppDependencies } from '../app/types.js';
import type { ApiConfig } from '../config/loadConfig.js';
import { createMemoryAuth } from '../auth/createMemoryAuth.js';
import { createMemoryPersistence } from '../persistence/createMemoryPersistence.js';
import { createNoopRealtime } from '../realtime/createNoopRealtime.js';

export const createDefaultDependencies = (config: ApiConfig): ApiAppDependencies => {
  const persistence = createMemoryPersistence();

  return {
    config,
    persistence,
    auth: createMemoryAuth(persistence),
    realtime: createNoopRealtime(),
  };
};
