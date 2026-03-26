import type { ApiAppDependencies, ModuleRegistration } from '../lib/app/types.js';

const createModule = (name: string, basePath: string, dependencyDescription: string): ModuleRegistration => ({
  name,
  routes: [
    {
      method: 'GET',
      path: basePath,
      handler: async () => ({
        status: 501,
        headers: {
          'content-type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify({
          module: name,
          status: 'not_implemented',
          dependencyDescription,
        }),
      }),
    },
  ],
});

export const createFeatureModules = (dependencies: ApiAppDependencies): readonly ModuleRegistration[] => [
  createModule('issues', '/issues', dependencies.persistence.description),
  createModule('programs', '/programs', dependencies.persistence.description),
  createModule('sprints', '/sprints', dependencies.persistence.description),
  createModule('notifications', '/notifications', dependencies.realtime.description),
];
