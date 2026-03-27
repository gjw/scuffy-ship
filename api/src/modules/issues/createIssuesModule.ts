import type {
  IssueDetailResponse,
  IssueListResponse,
  IssueWriteInput,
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
  readIssueListQuery,
  requireRouteParam,
  withErrorHandling,
} from '../shared.js';

export const createIssuesModule = (dependencies: ApiAppDependencies): ModuleRegistration => ({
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
