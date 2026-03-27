import type {
  ApprovalActionRequest,
  IssueListResponse,
  MyWeekResponse,
  Standup,
  StandupDetailResponse,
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
import { createIssuesModule } from './issues/createIssuesModule.js';
import { createNotificationsModule } from './notifications/createNotificationsModule.js';
import { createProgramsModule } from './programs/createProgramsModule.js';
import { createSprintsModule } from './sprints/createSprintsModule.js';

import type {
  ApiAppDependencies,
  ModuleRegistration,
} from '../lib/app/types.js';
import type { WeeklyArtifactFilter } from '../lib/persistence/types.js';
import {
  createParameterizedRoute,
  errorResponse,
  getWorkspaceId,
  ok,
  parseJsonBody,
  readIssueListQuery,
  readPersonListQuery,
  readWeeklyArtifactQuery,
  requireRouteParam,
  withErrorHandling,
} from './shared.js';

const toWeeklyArtifactFilter = (query: WeeklyArtifactQuery): WeeklyArtifactFilter => ({
  sprintId: query.sprintId,
  personId: query.personId,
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
