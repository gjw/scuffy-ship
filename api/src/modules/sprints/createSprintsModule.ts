import type {
  SprintDetailResponse,
  SprintListResponse,
  SprintStatusActionRequest,
  SprintUpdateInput,
  SprintWriteInput,
  StandupListResponse,
} from '@ship/shared';

import type {
  ApiAppDependencies,
  ModuleRegistration,
} from '../../lib/app/types.js';
import {
  createParameterizedRoute,
  errorResponse,
  getWorkspaceId,
  ok,
  parseJsonBody,
  readSprintListQuery,
  requireRouteParam,
  withErrorHandling,
} from '../shared.js';

export const createSprintsModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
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
