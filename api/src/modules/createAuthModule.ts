import type { LoginRequest, RegisterRequest, SessionRefreshRequest, WorkspaceAccessCheck } from '@ship/shared';

import type { ApiAppDependencies, ModuleRegistration, RequestContext, RouteResponse } from '../lib/app/types.js';

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
} as const;

const parseJsonBody = async <T>(context: RequestContext): Promise<T> => {
  const body = context.body;
  if (body === undefined || body.length === 0) {
    throw new Error('Request body is required');
  }

  return JSON.parse(body) as T;
};

const getBearerToken = (context: RequestContext): string => {
  const authorization = context.headers.authorization;
  if (authorization === undefined) {
    throw new Error('Authorization header is required');
  }

  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || token === undefined || token.length === 0) {
    throw new Error('Authorization header must be a Bearer token');
  }

  return token;
};

const toJsonResponse = (status: number, payload: unknown): RouteResponse => ({
  status,
  headers: jsonHeaders,
  body: JSON.stringify(payload),
});

const withErrorHandling = (handler: (context: RequestContext) => Promise<RouteResponse>) => async (
  context: RequestContext,
): Promise<RouteResponse> => {
  try {
    return await handler(context);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    const status = /denied|invalid|exists|not found|required|active/i.test(message) ? 400 : 500;
    return toJsonResponse(status, { error: message });
  }
};

export const createAuthModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'auth',
  routes: [
    {
      method: 'POST',
      path: '/auth/register',
      handler: withErrorHandling(async (context) => {
        const request = await parseJsonBody<RegisterRequest>(context);
        const response = await dependencies.auth.register(request);
        return toJsonResponse(201, response);
      }),
    },
    {
      method: 'POST',
      path: '/auth/login',
      handler: withErrorHandling(async (context) => {
        const request = await parseJsonBody<LoginRequest>(context);
        const response = await dependencies.auth.login(request);
        return toJsonResponse(200, response);
      }),
    },
    {
      method: 'POST',
      path: '/auth/session/refresh',
      handler: withErrorHandling(async (context) => {
        const request = await parseJsonBody<SessionRefreshRequest>(context);
        const response = await dependencies.auth.refreshSession(request.sessionToken);
        return toJsonResponse(200, response);
      }),
    },
    {
      method: 'POST',
      path: '/auth/logout',
      handler: withErrorHandling(async (context) => {
        const token = getBearerToken(context);
        await dependencies.auth.logout(token);
        return toJsonResponse(200, { ok: true });
      }),
    },
    {
      method: 'GET',
      path: '/auth/session',
      handler: withErrorHandling(async (context) => {
        const token = getBearerToken(context);
        const status = await dependencies.auth.getSessionStatus(token);
        return toJsonResponse(200, status);
      }),
    },
    {
      method: 'POST',
      path: '/auth/workspace-access',
      handler: withErrorHandling(async (context) => {
        const token = getBearerToken(context);
        const request = await parseJsonBody<WorkspaceAccessCheck>(context);
        const response = await dependencies.auth.requireWorkspaceAccess(token, request);
        return toJsonResponse(response.allowed ? 200 : 403, response);
      }),
    },
  ],
});
