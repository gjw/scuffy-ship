import type { ApiAppDependencies } from '../app/types.js';
import type { ApiConfig } from '../config/loadConfig.js';
import { createMemoryAuth } from '../auth/createMemoryAuth.js';
import { createMemoryPersistence } from '../persistence/createMemoryPersistence.js';

export const createDefaultDependencies = (config: ApiConfig): ApiAppDependencies => {
  const persistence = createMemoryPersistence();

  return {
    config,
    persistence,
    auth: createMemoryAuth(persistence),
    realtime: {
      kind: 'placeholder',
      description: 'Realtime event boundary for notifications and approval updates.',
      async publish() {
        return undefined;
      },
    },
  };
};
