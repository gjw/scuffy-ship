import {
  createAnonymousAuthSessionBoundary,
  type AuthSessionBoundary,
} from '../lib/auth/types.js';
import { createApiConfig, type ApiConfig } from '../lib/config/createApiConfig.js';
import type {
  ApiApp,
  ApiModule,
  ApiRequest,
  ApiRequestContext,
  ApiResponse,
  ApiRouteDefinition,
  RouteMatch,
} from '../lib/http/types.js';
import {
  createPlaceholderPersistenceAdapter,
  type PersistenceAdapter,
} from '../lib/persistence/types.js';
import {
  createNoopRealtimeBoundary,
  type RealtimeBoundary,
} from '../lib/realtime/types.js';
import { createHealthModule } from '../modules/health/createHealthModule.js';
import { createIssuesModule } from '../modules/issues/createIssuesModule.js';
import { createNotificationsModule } from '../modules/notifications/createNotificationsModule.js';
import { createProgramsModule } from '../modules/programs/createProgramsModule.js';
import { createSprintsModule } from '../modules/sprints/createSprintsModule.js';

export interface ApiAppDependencies {
  readonly config?: ApiConfig;
  readonly persistence?: PersistenceAdapter;
  readonly auth?: AuthSessionBoundary;
  readonly realtime?: RealtimeBoundary;
  readonly modules?: readonly ApiModule[];
}

const normalizePath = (path: string): string => {
  if (path === '') {
    return '/';
  }

  return path.startsWith('/') ? path : `/${path}`;
};

const matchPath = (routePath: string, requestPath: string): RouteMatch | null => {
  const normalizedRoute = normalizePath(routePath);
  const normalizedRequest = normalizePath(requestPath);

  if (normalizedRoute === normalizedRequest) {
    return { params: {} };
  }

  return null;
};

const notFoundResponse = (request: ApiRequest): ApiResponse => ({
  status: 404,
  body: {
    error: 'not_found',
    message: `No route registered for ${request.method} ${request.path}`,
  },
});

const defaultModules = (): readonly ApiModule[] => [
  createHealthModule(),
  createIssuesModule(),
  createProgramsModule(),
  createSprintsModule(),
  createNotificationsModule(),
];

export const createApiApp = (dependencies: ApiAppDependencies = {}): ApiApp => {
  const config = dependencies.config ?? createApiConfig();
  const persistence = dependencies.persistence ?? createPlaceholderPersistenceAdapter();
  const auth = dependencies.auth ?? createAnonymousAuthSessionBoundary();
  const realtime = dependencies.realtime ?? createNoopRealtimeBoundary();
  const modules = dependencies.modules ?? defaultModules();
  const routes = modules.flatMap((moduleDefinition) => [...moduleDefinition.routes]);

  return {
    config,
    modules,
    routes,
    async handle(request: ApiRequest): Promise<ApiResponse> {
      for (const route of routes) {
        if (route.method !== request.method) {
          continue;
        }

        const match = matchPath(route.path, request.path);
        if (match === null) {
          continue;
        }

        const context: ApiRequestContext = {
          request,
          params: match.params,
          config,
          persistence,
          auth,
          realtime,
        };

        return route.handler(context);
      }

      return notFoundResponse(request);
    },
  };
};

export const listRegisteredRoutes = (modules: readonly ApiModule[]): readonly ApiRouteDefinition[] =>
  modules.flatMap((moduleDefinition) => [...moduleDefinition.routes]);
