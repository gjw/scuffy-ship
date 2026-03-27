import type {
  LoginRequest,
  LogoutRequest,
  RegisterRequest,
  SessionRefreshRequest,
  SessionStatus,
  WorkspaceAccessCheck,
  WorkspaceAccessResult,
  WorkspaceMembershipRole,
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

const parseJsonBody = (context: RequestContext): unknown => {
  const body = context.body;
  if (body === undefined || body.trim().length === 0) {
    throw new Error('Request body is required.');
  }

  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readRequiredString = (value: unknown, fieldName: string): string => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${fieldName} is required.`);
  }

  return value;
};

const workspaceMembershipRoles = new Set<WorkspaceMembershipRole>(['admin', 'member']);

const isWorkspaceMembershipRole = (value: string): value is WorkspaceMembershipRole =>
  workspaceMembershipRoles.has(value as WorkspaceMembershipRole);

const parseRegisterRequest = (context: RequestContext): RegisterRequest => {
  const body = parseJsonBody(context);
  if (!isRecord(body)) {
    throw new Error('Request body must be a JSON object.');
  }

  return {
    email: readRequiredString(body.email, 'email'),
    password: readRequiredString(body.password, 'password'),
    displayName: readRequiredString(body.displayName, 'displayName'),
    workspaceName: readRequiredString(body.workspaceName, 'workspaceName'),
    workspaceSlug: readRequiredString(body.workspaceSlug, 'workspaceSlug'),
  };
};

const parseLoginRequest = (context: RequestContext): LoginRequest => {
  const body = parseJsonBody(context);
  if (!isRecord(body)) {
    throw new Error('Request body must be a JSON object.');
  }

  return {
    email: readRequiredString(body.email, 'email'),
    password: readRequiredString(body.password, 'password'),
    workspaceSlug: readRequiredString(body.workspaceSlug, 'workspaceSlug'),
  };
};

const parseWorkspaceAccessCheck = (context: RequestContext): WorkspaceAccessCheck => {
  const body = parseJsonBody(context);
  if (!isRecord(body)) {
    throw new Error('Request body must be a JSON object.');
  }

  const minimumRole = readRequiredString(body.minimumRole, 'minimumRole');
  if (!isWorkspaceMembershipRole(minimumRole)) {
    throw new Error('minimumRole must be a valid workspace membership role.');
  }

  return {
    workspaceId: readRequiredString(body.workspaceId, 'workspaceId'),
    minimumRole,
  };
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
  const body = parseJsonBody(context);
  if (!isRecord(body)) {
    throw new Error('Request body must be a JSON object.');
  }

  return readRequiredString(body.sessionToken, 'sessionToken');
};

const mapErrorToStatus = (message: string): number => {
  if (/request body is required|valid json|json object|authorization header|sessiontoken is required|email is required|password is required|displayname is required|workspacename is required|workspaceslug is required|workspaceid is required|minimumrole is required|minimumrole must be a valid workspace membership role/iu.test(message)) {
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
    const request = parseWorkspaceAccessCheck(context);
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
        const request = parseRegisterRequest(context);
        const response = await dependencies.auth.register(request);
        return toJsonResponse(201, response);
      }),
    },
    {
      method: 'POST',
      path: '/auth/login',
      handler: withErrorHandling(async (context) => {
        const request = parseLoginRequest(context);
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
