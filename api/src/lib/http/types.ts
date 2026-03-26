export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequest {
  readonly method: HttpMethod;
  readonly path: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: unknown;
}

export interface ApiResponse {
  readonly status: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body: unknown;
}

export interface RouteMatch {
  readonly params: Readonly<Record<string, string>>;
}

export interface ApiRequestContext {
  readonly request: ApiRequest;
  readonly params: Readonly<Record<string, string>>;
  readonly config: import('../config/createApiConfig.js').ApiConfig;
  readonly persistence: import('../persistence/types.js').PersistenceAdapter;
  readonly auth: import('../auth/types.js').AuthSessionBoundary;
  readonly realtime: import('../realtime/types.js').RealtimeBoundary;
}

export interface ApiRouteDefinition {
  readonly method: HttpMethod;
  readonly path: string;
  readonly operationId: string;
  readonly summary: string;
  readonly handler: (context: ApiRequestContext) => Promise<ApiResponse>;
}

export interface ApiModule {
  readonly key: string;
  readonly routes: readonly ApiRouteDefinition[];
}

export interface ApiApp {
  readonly config: import('../config/createApiConfig.js').ApiConfig;
  readonly modules: readonly ApiModule[];
  readonly routes: readonly ApiRouteDefinition[];
  handle(request: ApiRequest): Promise<ApiResponse>;
}
