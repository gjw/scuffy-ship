import type {
  LoginRequest,
  LogoutRequest,
  RegisterRequest,
  SessionRefreshRequest,
  SessionStatus,
  WorkspaceAccessCheck,
  WorkspaceAccessResult,
} from '@ship/shared';

import type { ApiAppDependencies, ModuleRegistration, RequestContext, RouteResponse } from '../lib/app/types.js';

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
} as const;

const errorResponse = (status: number, error: string): RouteResponse => ({
  status,
  headers: jsonHeaders,
  body: JSON.stringify({ error }),
});

const toJsonResponse = (status: number, payload: unknown): RouteResponse => ({
  status,
  headers: jsonHeaders,
  body: JSON.stringify(payload),
});

const parseJsonBody = <T>(context: RequestContext): T => {
  const body = context.body;
  if (body === undefined || body.trim().length === 0) {
    throw new Error('Request body is required.');
  }

  try {
    return JSON.parse(body) as T;
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
};

const getBearerToken = (context: RequestContext): string => {
  const authorization = context.headers.authorization;
  if (authorization === undefined || authorization.trim().length === 0) {
    throw new Error('Authorization header is required.');
  }

  const [scheme, token, ...extraParts] = authorization.trim().split(/\s+/u);
  if (scheme !== 'Bearer' || token === undefined || token.length === 0 || extraParts.length > 0) {
    throw new Error('Authorization header must be a Bearer token.');
  }

  return token;
};

const readSessionTokenFromBody = (context: RequestContext): string => {
  const request = parseJsonBody<SessionRefreshRequest | LogoutRequest>(context);
  if (typeof request.sessionToken !== 'string' || request.sessionToken.trim().length === 0) {
    throw new Error('sessionToken is required.');
  }

  return request.sessionToken;
};

const mapErrorToStatus = (message: string): number => {
  if (/request body is required|valid json|authorization header|sessiontoken is required/iu.test(message)) {
    return 400;
  }

  if (/already exists/iu.test(message)) {
    return 409;
  }

  if (/invalid credentials|session not found/iu.test(message)) {
    return 401;
  }

  if (/workspace access denied|membership is not active|user is not an active member of workspace/iu.test(message)) {
    return 403;
  }

  if (/workspace not found|user not found for session/iu.test(message)) {
    return 404;
  }

  return 500;
};

const withErrorHandling = (handler: (context: RequestContext) => Promise<RouteResponse>) => async (
  context: RequestContext,
): Promise<RouteResponse> => {
  try {
    return await handler(context);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    return errorResponse(mapErrorToStatus(message), message);
  }
};

const createSessionStatusHandler = (dependencies: ApiAppDependencies) => async (context: RequestContext): Promise<RouteResponse> => {
  const token = getBearerToken(context);
  const status: SessionStatus = await dependencies.auth.getSessionStatus(token);
  return toJsonResponse(200, status);
};

const createWorkspaceAccessHandler =
  (dependencies: ApiAppDependencies) => async (context: RequestContext): Promise<RouteResponse> => {
    const token = getBearerToken(context);
    const request = parseJsonBody<WorkspaceAccessCheck>(context);
    const response: WorkspaceAccessResult = await dependencies.auth.requireWorkspaceAccess(token, request);
    return toJsonResponse(200, response);
  };

export const createAuthModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'auth',
  routes: [
    {
      method: 'POST',
      path: '/auth/register',
      handler: withErrorHandling(async (context) => {
        const request = parseJsonBody<RegisterRequest>(context);
        const response = await dependencies.auth.register(request);
        return toJsonResponse(201, response);
      }),
    },
    {
      method: 'POST',
      path: '/auth/login',
      handler: withErrorHandling(async (context) => {
        const request = parseJsonBody<LoginRequest>(context);
        const response = await dependencies.auth.login(request);
        return toJsonResponse(200, response);
      }),
    },
    {
      method: 'POST',
      path: '/auth/session/refresh',
      handler: withErrorHandling(async (context) => {
        const token = readSessionTokenFromBody(context);
        const response = await dependencies.auth.refreshSession(token);
        return toJsonResponse(200, response);
      }),
    },
    {
      method: 'POST',
      path: '/auth/logout',
      handler: withErrorHandling(async (context) => {
        const token = context.headers.authorization === undefined ? readSessionTokenFromBody(context) : getBearerToken(context);
        await dependencies.auth.logout(token);
        return toJsonResponse(200, { ok: true });
      }),
    },
    {
      method: 'GET',
      path: '/auth/session',
      handler: withErrorHandling(createSessionStatusHandler(dependencies)),
    },
    {
      method: 'POST',
      path: '/auth/workspace-access',
      handler: withErrorHandling(createWorkspaceAccessHandler(dependencies)),
    },
  ],
});
