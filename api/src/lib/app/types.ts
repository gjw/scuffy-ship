import type { ApiConfig } from '../config/loadConfig.js';
import type { AuthBoundary } from '../auth/types.js';
import type { PersistenceAdapter } from '../persistence/types.js';
import type { RealtimeBoundary } from '../realtime/types.js';

export interface RequestContext {
  readonly method: string;
  readonly url: URL;
  readonly requestId: string;
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly body?: string;
}

export interface RouteResponse {
  readonly status: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
}

export type RouteHandler = (context: RequestContext) => RouteResponse | Promise<RouteResponse>;

export interface ApiRoute {
  readonly method: string;
  readonly path: string;
  readonly handler: RouteHandler;
}

export interface ModuleRegistration {
  readonly name: string;
  readonly routes: readonly ApiRoute[];
}

export interface ApiAppDependencies {
  readonly config: ApiConfig;
  readonly persistence: PersistenceAdapter;
  readonly auth: AuthBoundary;
  readonly realtime: RealtimeBoundary;
}

export interface ApiApp {
  readonly config: ApiConfig;
  readonly routes: readonly ApiRoute[];
  readonly modules: readonly ModuleRegistration[];
  readonly dependencies: ApiAppDependencies;
  listRoutes(): readonly ApiRoute[];
  handleRequest(context: RequestContext): Promise<RouteResponse>;
}
