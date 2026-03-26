import { createFeatureModules } from '../../modules/createFeatureModules.js';
import { createHealthRoute } from '../../modules/health/createHealthRoute.js';
import type {
  ApiApp,
  ApiAppDependencies,
  ApiRoute,
  ApiRouteRecord,
  DependencyStatus,
  ModuleRegistration,
  RequestContext,
  RouteResponse,
} from './types.js';

const notFoundResponse: RouteResponse = {
  status: 404,
  headers: {
    'content-type': 'application/json; charset=utf-8',
  },
  body: JSON.stringify({ error: 'Not Found' }),
};

const normalizePath = (pathname: string): string => {
  const trimmed = pathname.trim();

  if (trimmed.length === 0) {
    return '/';
  }

  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const collapsedSlashes = withLeadingSlash.replace(/\/+/g, '/');

  if (collapsedSlashes.length > 1 && collapsedSlashes.endsWith('/')) {
    return collapsedSlashes.slice(0, -1);
  }

  return collapsedSlashes;
};

const createDependencyStatus = (dependencies: ApiAppDependencies): ApiApp['dependencyStatus'] => ({
  config: {
    kind: 'static-config',
    description: `API config loaded for ${dependencies.config.host}:${String(dependencies.config.port)} (${dependencies.config.environment}).`,
    present: true,
  },
  persistence: {
    kind: dependencies.persistence.kind,
    description: dependencies.persistence.description,
    present: true,
  },
  auth: {
    kind: dependencies.auth.kind,
    description: dependencies.auth.description,
    present: true,
  },
  realtime: {
    kind: dependencies.realtime.kind,
    description: dependencies.realtime.description,
    present: true,
  },
});

const createRouteRecord = (module: string, route: ApiRoute): ApiRouteRecord => ({
  module,
  method: route.method,
  path: route.path,
  normalizedPath: normalizePath(route.path),
});

const collectRoutes = (
  modules: readonly ModuleRegistration[],
  dependencies: ApiAppDependencies,
  dependencyStatus: {
    readonly config: DependencyStatus;
    readonly persistence: DependencyStatus;
    readonly auth: DependencyStatus;
    readonly realtime: DependencyStatus;
  },
): readonly ApiRoute[] => [
  createHealthRoute(dependencies, dependencyStatus),
  ...modules.flatMap((moduleRegistration) => moduleRegistration.routes),
];

const createRouteRegistry = (
  modules: readonly ModuleRegistration[],
  routes: readonly ApiRoute[],
): readonly ApiRouteRecord[] => {
  const moduleNamesByPath = new Map<string, string>();

  for (const moduleRegistration of modules) {
    for (const route of moduleRegistration.routes) {
      moduleNamesByPath.set(`${route.method}:${normalizePath(route.path)}`, moduleRegistration.name);
    }
  }

  return routes.map((route) => {
    const key = `${route.method}:${normalizePath(route.path)}`;
    const moduleName = moduleNamesByPath.get(key) ?? 'health';

    return createRouteRecord(moduleName, route);
  });
};

const matchRoute = (routes: readonly ApiRoute[], context: RequestContext): ApiRoute | undefined => {
  const requestMethod = context.method.toUpperCase();
  const requestPath = normalizePath(context.url.pathname);
  const exactMatch = routes.find(
    (route) => route.method.toUpperCase() === requestMethod && normalizePath(route.path) === requestPath,
  );
  if (exactMatch !== undefined) {
    return exactMatch;
  }

  return routes.find((route) => {
    if (route.method.toUpperCase() !== requestMethod || !route.path.includes(':')) {
      return false;
    }

    const routeParts = normalizePath(route.path).split('/').filter(Boolean);
    const requestParts = requestPath.split('/').filter(Boolean);
    if (routeParts.length !== requestParts.length) {
      return false;
    }

    return routeParts.every((part, index) => part.startsWith(':') || part === requestParts[index]);
  });
};

export const createApiApp = (dependencies: ApiAppDependencies): ApiApp => {
  const modules = createFeatureModules(dependencies);
  const dependencyStatus = createDependencyStatus(dependencies);
  const routes = collectRoutes(modules, dependencies, dependencyStatus);
  const routeRegistry = createRouteRegistry(modules, routes);

  return {
    config: dependencies.config,
    routes,
    routeRegistry,
    modules,
    dependencies,
    dependencyStatus,
    async handleRequest(context: RequestContext): Promise<RouteResponse> {
      const route = matchRoute(routes, context);

      if (route === undefined) {
        return notFoundResponse;
      }

      return route.handler(context);
    },
  };
};
