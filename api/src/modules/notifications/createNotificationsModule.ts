import type {
  ApiAppDependencies,
  ModuleRegistration,
} from '../../lib/app/types.js';
import { ok } from '../shared.js';

export const createNotificationsModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'notifications',
  routes: [
    {
      method: 'GET',
      path: '/notifications',
      handler: async () => ok({
        module: 'notifications',
        status: 'not_implemented',
        dependencyDescription: dependencies.realtime.description,
      }),
    },
  ],
});
