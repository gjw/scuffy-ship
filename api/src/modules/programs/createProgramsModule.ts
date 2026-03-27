import type {
  ApiAppDependencies,
  ModuleRegistration,
} from '../../lib/app/types.js';
import {
  getWorkspaceId,
  ok,
  withErrorHandling,
} from '../shared.js';

export const createProgramsModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'programs',
  routes: [
    {
      method: 'GET',
      path: '/programs',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const items = await dependencies.persistence.listPrograms(workspaceId);
        return ok({ items, nextCursor: null });
      }),
    },
  ],
});
