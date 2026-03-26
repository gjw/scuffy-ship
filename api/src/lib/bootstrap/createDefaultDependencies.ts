import type { ApiAppDependencies } from '../app/types.js';
import type { ApiConfig } from '../config/loadConfig.js';

export const createDefaultDependencies = (config: ApiConfig): ApiAppDependencies => ({
  config,
  persistence: {
    kind: 'placeholder',
    description: 'Persistence adapter boundary for future database integration.',
    async isHealthy() {
      return true;
    },
  },
  auth: {
    kind: 'placeholder',
    description: 'Auth/session middleware boundary for future workspace-aware session resolution.',
    async getSessionActor() {
      return null;
    },
  },
  realtime: {
    kind: 'placeholder',
    description: 'Realtime event boundary for notifications and approval updates.',
    async publish() {
      return undefined;
    },
  },
});
