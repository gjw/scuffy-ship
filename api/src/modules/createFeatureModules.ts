import type {
  IssueListQuery,
  IssueListResponse,
  MyWeekResponse,
  PageRequest,
  PersonListQuery,
  SprintDetailResponse,
  SprintListQuery,
  SprintListResponse,
  SprintStatusActionRequest,
  SprintUpdateInput,
  SprintWriteInput,
  StandupListResponse,
  TeamDirectoryResponse,
} from '@ship/shared';

import type { ApiAppDependencies, ApiRoute, ModuleRegistration, RequestContext, RouteResponse } from '../lib/app/types.js';

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
} as const;

const ok = (body: unknown, status = 200): RouteResponse => ({
  status,
  headers: jsonHeaders,
  body: JSON.stringify(body),
});

const errorResponse = (status: number, error: string): RouteResponse => ({
  status,
  headers: jsonHeaders,
  body: JSON.stringify({ error }),
});

const parseJsonBody = <TBody>(context: RequestContext): TBody => {
  if (context.body === undefined) {
    throw new Error('Request body is required.');
  }

  const parsed = JSON.parse(context.body) as TBody;
  return parsed;
};

const getWorkspaceId = (context: RequestContext): string => {
  const workspaceId = context.headers['x-workspace-id'];
  if (workspaceId === undefined || workspaceId.length === 0) {
    throw new Error('x-workspace-id header is required.');
  }

  return workspaceId;
};

const readPageRequest = (url: URL): PageRequest => ({
  cursor: url.searchParams.get('cursor'),
  limit: Number(url.searchParams.get('limit') ?? '50'),
});

const readPersonListQuery = (url: URL): PersonListQuery => ({
  ...readPageRequest(url),
  search: url.searchParams.get('search'),
  managerPersonId: url.searchParams.get('managerPersonId'),
});

const readSprintListQuery = (url: URL): SprintListQuery => ({
  ...readPageRequest(url),
  programId: url.searchParams.get('programId'),
  status: (url.searchParams.get('status') as SprintListQuery['status']) ?? null,
});

const readIssueListQuery = (url: URL): IssueListQuery => ({
  ...readPageRequest(url),
  programId: url.searchParams.get('programId'),
  projectId: url.searchParams.get('projectId'),
  sprintId: url.searchParams.get('sprintId'),
  assigneePersonId: url.searchParams.get('assigneePersonId'),
  status: (url.searchParams.get('status') as IssueListQuery['status']) ?? null,
  priority: (url.searchParams.get('priority') as IssueListQuery['priority']) ?? null,
  includeDeleted: url.searchParams.get('includeDeleted') === 'true',
  backlogOnly: url.searchParams.get('backlogOnly') === 'true',
  search: url.searchParams.get('search'),
});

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

const requireRouteParam = (params: Readonly<Record<string, string | undefined>>, key: string): string => {
  const value = params[key];
  if (value === undefined || value.length === 0) {
    throw new Error(`Route parameter ${key} is required.`);
  }

  return value;
};

const createParameterizedRoute = (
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

const withErrorHandling = (
  handler: (context: RequestContext) => Promise<RouteResponse>,
): ((context: RequestContext) => Promise<RouteResponse>) => async (context) => {
  try {
    return await handler(context);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error.';
    return errorResponse(400, message);
  }
};

const createPeopleModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'people',
  routes: [
    {
      method: 'GET',
      path: '/team',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        return ok(await dependencies.persistence.getTeamDirectory(workspaceId, readPersonListQuery(context.url)) satisfies TeamDirectoryResponse);
      }),
    },
    createParameterizedRoute('GET', '/people/:personId/issues', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const personId = requireRouteParam(params, 'personId');
      const person = await dependencies.persistence.getPerson(workspaceId, personId);
      if (person === null) {
        return errorResponse(404, 'Person not found.');
      }
      return ok({
        items: [...await dependencies.persistence.listIssuesForPerson(workspaceId, personId, readIssueListQuery(context.url))],
        nextCursor: null,
      } satisfies IssueListResponse);
    }),
  ],
});

const createIssuesModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'issues',
  routes: [
    {
      method: 'GET',
      path: '/issues',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const items = await dependencies.persistence.listIssues(workspaceId, readIssueListQuery(context.url));
        return ok({ items, nextCursor: null });
      }),
    },
  ],
});

const createProgramsModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'programs',
  routes: [
    {
      method: 'GET',
      path: '/programs',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const items = await dependencies.persistence.listPrograms(workspaceId);
        return ok({ items, nextCursor: null });
      }),
    },
  ],
});

const createSprintsModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'sprints',
  routes: [
    {
      method: 'GET',
      path: '/sprints',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const items = await dependencies.persistence.listSprints(workspaceId, readSprintListQuery(context.url));
        return ok({ items: [...items], nextCursor: null } satisfies SprintListResponse);
      }),
    },
    {
      method: 'POST',
      path: '/sprints',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const sprint = await dependencies.persistence.createSprint(workspaceId, parseJsonBody<SprintWriteInput>(context));
        return ok(sprint, 201);
      }),
    },
    createParameterizedRoute('GET', '/sprints/:sprintId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const sprintId = requireRouteParam(params, 'sprintId');
      const detail = await dependencies.persistence.getSprintDetail(workspaceId, sprintId);
      if (detail === null) {
        return errorResponse(404, 'Sprint not found.');
      }
      return ok(detail satisfies SprintDetailResponse);
    }),
    createParameterizedRoute('PUT', '/sprints/:sprintId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const sprintId = requireRouteParam(params, 'sprintId');
      const sprint = await dependencies.persistence.updateSprint(
        workspaceId,
        sprintId,
        parseJsonBody<SprintUpdateInput>(context),
      );
      if (sprint === null) {
        return errorResponse(404, 'Sprint not found.');
      }
      return ok(sprint);
    }),
    createParameterizedRoute('POST', '/sprints/:sprintId/status', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const sprintId = requireRouteParam(params, 'sprintId');
      const request = parseJsonBody<SprintStatusActionRequest>(context);
      const sprint = await dependencies.persistence.updateSprintStatus(workspaceId, sprintId, request.status);
      if (sprint === null) {
        return errorResponse(404, 'Sprint not found.');
      }
      return ok(sprint);
    }),
    createParameterizedRoute('GET', '/sprints/:sprintId/issues', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const sprintId = requireRouteParam(params, 'sprintId');
      const sprint = await dependencies.persistence.getSprint(workspaceId, sprintId);
      if (sprint === null) {
        return errorResponse(404, 'Sprint not found.');
      }
      const items = await dependencies.persistence.listIssuesForSprint(workspaceId, sprint.id);
      return ok({ items: [...items], nextCursor: null });
    }),
    createParameterizedRoute('GET', '/sprints/:sprintId/standups', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const sprintId = requireRouteParam(params, 'sprintId');
      const sprint = await dependencies.persistence.getSprint(workspaceId, sprintId);
      if (sprint === null) {
        return errorResponse(404, 'Sprint not found.');
      }
      const items = await dependencies.persistence.listStandupsForSprint(workspaceId, sprint.id);
      return ok({ items: [...items], nextCursor: null } satisfies StandupListResponse);
    }),
  ],
});

const createMyWeekModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'my-week',
  routes: [
    {
      method: 'GET',
      path: '/my-week',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const personId = context.url.searchParams.get('personId');
        if (personId === null) {
          throw new Error('personId query parameter is required.');
        }
        return ok(await dependencies.persistence.getMyWeek(workspaceId, personId) satisfies MyWeekResponse);
      }),
    },
  ],
});

const createNotificationsModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'notifications',
  routes: [
    {
      method: 'GET',
      path: '/notifications',
      handler: async () => ok({
        module: 'notifications',
        status: 'not_implemented',
        dependencyDescription: dependencies.realtime.description,
      }),
    },
  ],
});

export const createFeatureModules = (dependencies: ApiAppDependencies): readonly ModuleRegistration[] => [
  createPeopleModule(dependencies),
  createIssuesModule(dependencies),
  createProgramsModule(dependencies),
  createSprintsModule(dependencies),
  createMyWeekModule(dependencies),
  createNotificationsModule(dependencies),
];
