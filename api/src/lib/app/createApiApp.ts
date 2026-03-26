import { createFeatureModules } from '../../modules/createFeatureModules.js';
import { createHealthRoute } from '../routes/healthRoute.js';
import type { ApiApp, ApiAppDependencies, ApiRoute, ModuleRegistration, RequestContext, RouteResponse } from './types.js';

const notFoundResponse: RouteResponse = {
  status: 404,
  headers: {
    'content-type': 'application/json; charset=utf-8',
  },
  body: JSON.stringify({ error: 'Not Found' }),
};

const normalizePath = (pathname: string): string => {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }

  return pathname;
};

const collectRoutes = (modules: readonly ModuleRegistration[], dependencies: ApiAppDependencies): readonly ApiRoute[] => [
  createHealthRoute(dependencies),
  ...modules.flatMap((moduleRegistration) => moduleRegistration.routes),
];

const matchRoute = (routes: readonly ApiRoute[], context: RequestContext): ApiRoute | undefined => routes.find(
  (route) => route.method === context.method && normalizePath(route.path) === normalizePath(context.url.pathname),
);

export const createApiApp = (dependencies: ApiAppDependencies): ApiApp => {
  const modules = createFeatureModules(dependencies);
  const routes = collectRoutes(modules, dependencies);

  return {
    config: dependencies.config,
    routes,
    modules,
    dependencies,
    listRoutes(): readonly ApiRoute[] {
      return routes;
    },
    async handleRequest(context: RequestContext): Promise<RouteResponse> {
      const route = matchRoute(routes, context);

      if (route === undefined) {
        return notFoundResponse;
      }

      return route.handler(context);
    },
  };
};
