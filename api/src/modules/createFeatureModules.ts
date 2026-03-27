import type {
  ApprovalActionRequest,
  IssueDetailResponse,
  IssueListQuery,
  IssueListResponse,
  IssueWriteInput,
  IssuePriority,
  IssueStatus,
  MyWeekResponse,
  PageRequest,
  PersonListQuery,
  SprintDetailResponse,
  SprintListQuery,
  SprintListResponse,
  SprintStatusActionRequest,
  SprintUpdateInput,
  SprintWriteInput,
  Standup,
  StandupDetailResponse,
  StandupListResponse,
  TeamDirectoryResponse,
  WeeklyArtifactDetailResponse,
  WeeklyArtifactQuery,
  WeeklyPlan,
  WeeklyPlanDetailResponse,
  WeeklyPlanListResponse,
  WeeklyPlanWriteInput,
  WeeklyRetro,
  WeeklyRetroDetailResponse,
  WeeklyRetroListResponse,
  WeeklyRetroWriteInput,
  WeeklyReview,
  WeeklyReviewDetailResponse,
  WeeklyReviewListResponse,
  WeeklyReviewWriteInput,
} from '@ship/shared';

import { createAuthModule } from './createAuthModule.js';

import type {
  ApiAppDependencies,
  ApiRoute,
  ModuleRegistration,
  RequestContext,
  RouteResponse,
} from '../lib/app/types.js';
import type { WeeklyArtifactFilter } from '../lib/persistence/types.js';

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

  const parsed = JSON.parse(context.body) as unknown;
  return parsed as TBody;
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

const readSprintListQuery = (url: URL): SprintListQuery => ({
  ...readPageRequest(url),
  programId: url.searchParams.get('programId'),
  status: (url.searchParams.get('status') as SprintListQuery['status']) ?? null,
});

const readPersonListQuery = (url: URL): PersonListQuery => ({
  ...readPageRequest(url),
  search: url.searchParams.get('search'),
  managerPersonId: url.searchParams.get('managerPersonId'),
  includeHidden: url.searchParams.get('includeHidden') === 'true',
  userAccountId: url.searchParams.get('userAccountId'),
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

const readIssueListQuery = (url: URL): IssueListQuery => ({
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

const readWeeklyArtifactQuery = (url: URL): WeeklyArtifactQuery => ({
  ...readPageRequest(url),
  sprintId: url.searchParams.get('sprintId'),
  personId: url.searchParams.get('personId'),
});

const toWeeklyArtifactFilter = (query: WeeklyArtifactQuery): WeeklyArtifactFilter => ({
  sprintId: query.sprintId,
  personId: query.personId,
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

const createIssuesModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'issues',
  routes: [
    {
      method: 'GET',
      path: '/issues',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const items = await dependencies.persistence.listIssues(workspaceId, readIssueListQuery(context.url));
        return ok({ items: [...items], nextCursor: null } satisfies IssueListResponse);
      }),
    },
    {
      method: 'POST',
      path: '/issues',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const body = parseJsonBody<IssueWriteInput>(context);
        const issue = await dependencies.persistence.createIssue(workspaceId, {
          ...body,
          actorPersonId: body.assigneePersonId,
        });
        return ok(issue, 201);
      }),
    },
    createParameterizedRoute('GET', '/issues/:issueId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const issueId = requireRouteParam(params, 'issueId');
      const issue = await dependencies.persistence.getIssue(workspaceId, issueId);
      if (issue === null) {
        return errorResponse(404, 'Issue not found.');
      }
      return ok({ issue, comments: [], auditTrail: [] } satisfies IssueDetailResponse);
    }),
    createParameterizedRoute('PUT', '/issues/:issueId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const issueId = requireRouteParam(params, 'issueId');
      const body = parseJsonBody<IssueWriteInput>(context);
      const issue = await dependencies.persistence.updateIssue(
        workspaceId,
        issueId,
        {
          ...body,
          actorPersonId: body.assigneePersonId,
        },
      );
      if (issue === null) {
        return errorResponse(404, 'Issue not found.');
      }
      return ok(issue);
    }),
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

const findMatchingArtifact = <TArtifact extends { id: string }>(
  items: readonly TArtifact[],
  artifactId: string,
): TArtifact | null => items.find((item) => item.id === artifactId) ?? null;

const toWeeklyPlanDetailResponse = (weeklyPlan: WeeklyPlan): WeeklyPlanDetailResponse => ({
  weeklyPlan,
  approval: weeklyPlan.approval,
  comments: [],
});

const toWeeklyArtifactDetailResponse = <TArtifact extends WeeklyRetro | WeeklyReview>(artifact: TArtifact): WeeklyArtifactDetailResponse<TArtifact> => ({
  artifact,
  approval: artifact.approval,
  comments: [],
});

const toStandupDetailResponse = (standup: Standup): StandupDetailResponse => ({ standup });

const createWeeklyArtifactsModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'weekly-artifacts',
  routes: [
    {
      method: 'GET',
      path: '/weekly-plans',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const query = readWeeklyArtifactQuery(context.url);
        const items = await dependencies.persistence.listWeeklyPlans(workspaceId, toWeeklyArtifactFilter(query));
        return ok({ items: [...items], nextCursor: null } satisfies WeeklyPlanListResponse);
      }),
    },
    {
      method: 'POST',
      path: '/weekly-plans',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const body = parseJsonBody<WeeklyPlanWriteInput>(context);
        const weeklyPlan = await dependencies.persistence.createWeeklyPlan(workspaceId, {
          ...body,
          actorPersonId: body.personId,
        });
        return ok(weeklyPlan, 201);
      }),
    },
    createParameterizedRoute('GET', '/weekly-plans/:weeklyPlanId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const weeklyPlanId = requireRouteParam(params, 'weeklyPlanId');
      const weeklyPlan = await dependencies.persistence.getWeeklyPlan(workspaceId, weeklyPlanId);
      if (weeklyPlan === null) {
        return errorResponse(404, 'Weekly plan not found.');
      }
      return ok(toWeeklyPlanDetailResponse(weeklyPlan));
    }),
    createParameterizedRoute('POST', '/weekly-plans/:weeklyPlanId/approval', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const weeklyPlanId = requireRouteParam(params, 'weeklyPlanId');
      const request = parseJsonBody<ApprovalActionRequest>(context);
      if (request.targetEntityType !== 'weekly_plan') {
        return errorResponse(400, 'Approval target entity type must be weekly_plan.');
      }
      const weeklyPlan = await dependencies.persistence.approveWeeklyPlan(workspaceId, weeklyPlanId, {
        approverPersonId: request.targetEntityId,
        action: request.action,
        comment: request.comment,
      });
      if (weeklyPlan === null) {
        return errorResponse(404, 'Weekly plan not found.');
      }
      return ok(toWeeklyPlanDetailResponse(weeklyPlan));
    }),
    {
      method: 'GET',
      path: '/weekly-retros',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const query = readWeeklyArtifactQuery(context.url);
        const items = await dependencies.persistence.listWeeklyRetros(workspaceId, toWeeklyArtifactFilter(query));
        return ok({ items: [...items], nextCursor: null } satisfies WeeklyRetroListResponse);
      }),
    },
    {
      method: 'POST',
      path: '/weekly-retros',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const body = parseJsonBody<WeeklyRetroWriteInput>(context);
        const weeklyRetro = await dependencies.persistence.createWeeklyRetro(workspaceId, {
          ...body,
          actorPersonId: body.personId,
        });
        return ok(weeklyRetro, 201);
      }),
    },
    createParameterizedRoute('GET', '/weekly-retros/:weeklyRetroId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const weeklyRetroId = requireRouteParam(params, 'weeklyRetroId');
      const weeklyRetro = await dependencies.persistence.getWeeklyRetro(workspaceId, weeklyRetroId);
      if (weeklyRetro === null) {
        return errorResponse(404, 'Weekly retro not found.');
      }
      return ok(toWeeklyArtifactDetailResponse(weeklyRetro) satisfies WeeklyRetroDetailResponse);
    }),
    {
      method: 'GET',
      path: '/weekly-reviews',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const query = readWeeklyArtifactQuery(context.url);
        const items = await dependencies.persistence.listWeeklyReviews(workspaceId, toWeeklyArtifactFilter(query));
        return ok({ items: [...items], nextCursor: null } satisfies WeeklyReviewListResponse);
      }),
    },
    {
      method: 'POST',
      path: '/weekly-reviews',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const body = parseJsonBody<WeeklyReviewWriteInput>(context);
        const weeklyReview = await dependencies.persistence.createWeeklyReview(workspaceId, {
          ...body,
          actorPersonId: body.personId,
        });
        return ok(weeklyReview, 201);
      }),
    },
    createParameterizedRoute('GET', '/weekly-reviews/:weeklyReviewId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const weeklyReviewId = requireRouteParam(params, 'weeklyReviewId');
      const weeklyReview = await dependencies.persistence.getWeeklyReview(workspaceId, weeklyReviewId);
      if (weeklyReview === null) {
        return errorResponse(404, 'Weekly review not found.');
      }
      return ok(toWeeklyArtifactDetailResponse(weeklyReview) satisfies WeeklyReviewDetailResponse);
    }),
    createParameterizedRoute('GET', '/sprints/:sprintId/standups/:standupId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const sprintId = requireRouteParam(params, 'sprintId');
      const standupId = requireRouteParam(params, 'standupId');
      const sprint = await dependencies.persistence.getSprint(workspaceId, sprintId);
      if (sprint === null) {
        return errorResponse(404, 'Sprint not found.');
      }
      const standups = await dependencies.persistence.listStandupsForSprint(workspaceId, sprint.id);
      const standup = findMatchingArtifact(standups, standupId);
      if (standup === null) {
        return errorResponse(404, 'Standup not found.');
      }
      return ok(toStandupDetailResponse(standup));
    }),
  ],
});

const createPeopleModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
  name: 'people',
  routes: [
    {
      method: 'GET',
      path: '/team',
      handler: withErrorHandling(async (context) => {
        const workspaceId = getWorkspaceId(context);
        const directory = await dependencies.persistence.listPeopleDirectory(workspaceId, readPersonListQuery(context.url));
        return ok(directory satisfies TeamDirectoryResponse);
      }),
    },
    createParameterizedRoute('GET', '/people/:personId', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const personId = requireRouteParam(params, 'personId');
      const person = await dependencies.persistence.getPerson(workspaceId, personId);
      if (person === null) {
        return errorResponse(404, 'Person not found.');
      }
      return ok(person);
    }),
    createParameterizedRoute('GET', '/people/:personId/issues', async (context, params) => {
      const workspaceId = getWorkspaceId(context);
      const personId = requireRouteParam(params, 'personId');
      const person = await dependencies.persistence.getPerson(workspaceId, personId);
      if (person === null) {
        return errorResponse(404, 'Person not found.');
      }
      const items = await dependencies.persistence.listIssues(workspaceId, {
        ...readIssueListQuery(context.url),
        assigneePersonId: personId,
      });
      return ok({ items: [...items], nextCursor: null } satisfies IssueListResponse);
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
  createAuthModule(dependencies),
  createIssuesModule(dependencies),
  createProgramsModule(dependencies),
  createSprintsModule(dependencies),
  createWeeklyArtifactsModule(dependencies),
  createPeopleModule(dependencies),
  createMyWeekModule(dependencies),
  createNotificationsModule(dependencies),
];
