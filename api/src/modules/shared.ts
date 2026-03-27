import type {
  ApprovalActionRequest,
  IssueListQuery,
  IssuePriority,
  IssueStatus,
  PageRequest,
  PersonListQuery,
  SprintListQuery,
  WeeklyArtifactQuery,
} from '@ship/shared';

import type {
  ApiRoute,
  RequestContext,
  RouteResponse,
} from '../lib/app/types.js';

export const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
} as const;

export const ok = (body: unknown, status = 200): RouteResponse => ({
  status,
  headers: jsonHeaders,
  body: JSON.stringify(body),
});

export const errorResponse = (status: number, error: string): RouteResponse => ({
  status,
  headers: jsonHeaders,
  body: JSON.stringify({ error }),
});

export const parseJsonBody = <TBody>(context: RequestContext): TBody => {
  if (context.body === undefined) {
    throw new Error('Request body is required.');
  }

  const parsed = JSON.parse(context.body) as unknown;
  return parsed as TBody;
};

export const getWorkspaceId = (context: RequestContext): string => {
  const workspaceId = context.headers['x-workspace-id'];
  if (workspaceId === undefined || workspaceId.length === 0) {
    throw new Error('x-workspace-id header is required.');
  }

  return workspaceId;
};

export const readPageRequest = (url: URL): PageRequest => ({
  cursor: url.searchParams.get('cursor'),
  limit: Number(url.searchParams.get('limit') ?? '50'),
});

const issueStatuses = new Set<NonNullable<IssueListQuery['status']>>([
  'triage',
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'done',
  'cancelled',
]);

const issuePriorities = new Set<NonNullable<IssueListQuery['priority']>>([
  'low',
  'medium',
  'high',
  'urgent',
]);

const issueScopes = new Set<NonNullable<IssueListQuery['scope']>>([
  'all',
  'backlog',
  'triage',
  'completed',
  'my-work',
]);

const isIssueStatus = (value: string): value is IssueStatus => issueStatuses.has(value as IssueStatus);

const readIssueStatus = (value: string | null): IssueListQuery['status'] => {
  if (value === null || !isIssueStatus(value)) {
    return null;
  }

  return value;
};

const isIssuePriority = (value: string): value is IssuePriority => issuePriorities.has(value as IssuePriority);

const readIssuePriority = (value: string | null): IssueListQuery['priority'] => {
  if (value === null || !isIssuePriority(value)) {
    return null;
  }

  return value;
};

const isIssueScope = (value: string): value is NonNullable<IssueListQuery['scope']> =>
  issueScopes.has(value as NonNullable<IssueListQuery['scope']>);

const readIssueScope = (value: string | null): IssueListQuery['scope'] => {
  if (value === null || !isIssueScope(value)) {
    return null;
  }

  return value;
};

export const readIssueListQuery = (url: URL): IssueListQuery => ({
  ...readPageRequest(url),
  programId: url.searchParams.get('programId'),
  projectId: url.searchParams.get('projectId'),
  sprintId: url.searchParams.get('sprintId'),
  assigneePersonId: url.searchParams.get('assigneePersonId'),
  status: readIssueStatus(url.searchParams.get('status')),
  priority: readIssuePriority(url.searchParams.get('priority')),
  includeDeleted: url.searchParams.get('includeDeleted') === 'true',
  backlogOnly: url.searchParams.get('backlogOnly') === 'true',
  scope: readIssueScope(url.searchParams.get('scope')),
  currentPersonId: url.searchParams.get('currentPersonId'),
  search: url.searchParams.get('search'),
});

export const readSprintListQuery = (url: URL): SprintListQuery => ({
  ...readPageRequest(url),
  programId: url.searchParams.get('programId'),
  status: (url.searchParams.get('status') as SprintListQuery['status']) ?? null,
});

export const readWeeklyArtifactQuery = (url: URL): WeeklyArtifactQuery => ({
  ...readPageRequest(url),
  sprintId: url.searchParams.get('sprintId'),
  personId: url.searchParams.get('personId'),
});

export const readPersonListQuery = (url: URL): PersonListQuery => ({
  ...readPageRequest(url),
  search: url.searchParams.get('search'),
  managerPersonId: url.searchParams.get('managerPersonId'),
  includeHidden: url.searchParams.get('includeHidden') === 'true',
  userAccountId: url.searchParams.get('userAccountId'),
  accountLinkStatus: ((): PersonListQuery['accountLinkStatus'] => {
    const value = url.searchParams.get('accountLinkStatus');
    return value === 'linked' || value === 'unlinked' || value === 'unresolved' ? value : null;
  })(),
});

export const requireRouteParam = (params: Readonly<Record<string, string | undefined>>, key: string): string => {
  const value = params[key];
  if (value === undefined || value.length === 0) {
    throw new Error(`Route parameter ${key} is required.`);
  }

  return value;
};

const createPathMatcher = (template: string): ((path: string) => Record<string, string> | null) => {
  const templateParts = template.split('/').filter(Boolean);

  return (path: string) => {
    const pathParts = path.split('/').filter(Boolean);
    if (templateParts.length !== pathParts.length) {
      return null;
    }

    const params: Record<string, string> = {};
    for (let index = 0; index < templateParts.length; index += 1) {
      const templatePart = templateParts[index];
      const pathPart = pathParts[index];
      if (templatePart === undefined || pathPart === undefined) {
        return null;
      }

      if (templatePart.startsWith(':')) {
        params[templatePart.slice(1)] = pathPart;
        continue;
      }

      if (templatePart !== pathPart) {
        return null;
      }
    }

    return params;
  };
};

export const createParameterizedRoute = (
  method: string,
  path: string,
  handler: (context: RequestContext, params: Readonly<Record<string, string | undefined>>) => Promise<RouteResponse>,
): ApiRoute => {
  const match = createPathMatcher(path);

  return {
    method,
    path,
    async handler(context) {
      const params = match(context.url.pathname);
      if (params === null) {
        return errorResponse(404, 'Not Found');
      }

      return handler(context, params);
    },
  };
};

export const withErrorHandling = (
  handler: (context: RequestContext) => Promise<RouteResponse>,
): ((context: RequestContext) => Promise<RouteResponse>) => async (context) => {
  try {
    return await handler(context);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error.';
    return errorResponse(400, message);
  }
};

export const readApprovalAction = (context: RequestContext): ApprovalActionRequest =>
  parseJsonBody<ApprovalActionRequest>(context);
