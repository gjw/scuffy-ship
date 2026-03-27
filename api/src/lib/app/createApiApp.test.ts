import test from 'node:test';
import assert from 'node:assert/strict';

import type {
  AuthResponse,
  HealthResponse,
  Issue,
  IssueDetailResponse,
  IssueWriteInput,
  Program,
  SessionStatus,
  Sprint,
  Standup,
  StandupDetailResponse,
  WeeklyPlan,
  WeeklyPlanDetailResponse,
  WeeklyRetroDetailResponse,
  WeeklyReviewDetailResponse,
  WorkspaceAccessResult,
} from '@ship/shared';

import { createApiApp } from './createApiApp.js';
import type { ApiAppDependencies } from './types.js';
import { createMemoryPersistence } from '../persistence/createMemoryPersistence.js';
import { createMemoryAuth } from '../auth/createMemoryAuth.js';
import { createNoopRealtime } from '../realtime/createNoopRealtime.js';
import { normalizeConfig } from '../config/loadConfig.js';
import type { PersistenceSeedModules, SeedPlanningSnapshotInput } from '../persistence/types.js';

const workspaceId = 'workspace-1';
const programEngineeringId = 'program-engineering';
const programOperationsId = 'program-operations';
const sprintPlanningId = 'sprint-planning';
const sprintActiveId = 'sprint-active';
const sprintOpsId = 'sprint-ops';
const personId = 'person-1';

const createBaseProgram = (id: string, name: string): Program => ({
  id,
  workspaceId,
  name,
  description: `${name} description`,
  emoji: '🚢',
  color: '#0055ff',
  responsiblePersonId: null,
  accountablePersonId: null,
  consultedPersonIds: [],
  informedPersonIds: [],
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createBaseSprint = (overrides: Partial<Sprint> & Pick<Sprint, 'id' | 'programId' | 'name' | 'sprintNumber' | 'status' | 'startsAt' | 'endsAt'>): Sprint => ({
  id: overrides.id,
  workspaceId,
  programId: overrides.programId,
  name: overrides.name,
  sprintNumber: overrides.sprintNumber,
  status: overrides.status,
  startsAt: overrides.startsAt,
  endsAt: overrides.endsAt,
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-10T00:00:00.000Z',
  updatedAt: '2026-03-10T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createIssue = (id: string, sprintId: string, assigneePersonId: string | null, title: string): Issue => ({
  id,
  workspaceId,
  programId: sprintId === sprintOpsId ? programOperationsId : programEngineeringId,
  projectId: null,
  sprintId,
  assigneePersonId,
  parentIssueId: null,
  title,
  description: `${title} details`,
  status: 'todo',
  priority: 'medium',
  estimatePoints: 3,
  dueDate: null,
  rejectionReason: null,
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-10T00:00:00.000Z',
  updatedAt: '2026-03-10T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createIssueWriteInput = (
  overrides: Partial<IssueWriteInput> & Pick<IssueWriteInput, 'programId' | 'title'>,
): IssueWriteInput => ({
  programId: overrides.programId,
  projectId: overrides.projectId ?? null,
  sprintId: overrides.sprintId ?? null,
  assigneePersonId: overrides.assigneePersonId ?? null,
  parentIssueId: overrides.parentIssueId ?? null,
  title: overrides.title,
  description: overrides.description ?? `${overrides.title} details`,
  status: overrides.status ?? 'todo',
  priority: overrides.priority ?? 'high',
  estimatePoints: overrides.estimatePoints ?? 5,
  dueDate: overrides.dueDate ?? null,
  rejectionReason: overrides.rejectionReason ?? null,
  visibility: overrides.visibility ?? 'workspace',
});

const createDependencies = async (seed = false): Promise<ApiAppDependencies> => {
  const persistence = createMemoryPersistence();

  if (seed) {
    const planningSeedModules: Pick<PersistenceSeedModules, 'core'> = {
      core: {
        kind: 'planning-core',
        data: {
          people: [
            {
              id: personId,
              workspaceId,
              userAccount: { userId: 'user-1' },
              userId: 'user-1',
              email: 'alex@example.com',
              fullName: 'Alex Person',
              title: 'Engineer',
              roleLabel: 'Product',
              isDirectoryVisible: true,
              capacityHoursPerWeek: 40,
              reportsToPersonId: null,
              visibility: 'workspace',
              createdByPersonId: null,
              updatedByPersonId: null,
              createdAt: '2026-03-10T00:00:00.000Z',
              updatedAt: '2026-03-10T00:00:00.000Z',
              deletedAt: null,
            },
          ],
          programs: [
            createBaseProgram(programEngineeringId, 'Engineering'),
            createBaseProgram(programOperationsId, 'Operations'),
          ],
          sprints: [
            createBaseSprint({
              id: sprintPlanningId,
              programId: programEngineeringId,
              name: 'Planning Sprint',
              sprintNumber: 11,
              status: 'planning',
              startsAt: '2026-03-01T00:00:00.000Z',
              endsAt: '2026-03-14T23:59:59.000Z',
            }),
            createBaseSprint({
              id: sprintActiveId,
              programId: programEngineeringId,
              name: 'Active Sprint',
              sprintNumber: 12,
              status: 'active',
              startsAt: '2026-03-15T00:00:00.000Z',
              endsAt: '2026-03-28T23:59:59.000Z',
            }),
            createBaseSprint({
              id: sprintOpsId,
              programId: programOperationsId,
              name: 'Ops Sprint',
              sprintNumber: 8,
              status: 'active',
              startsAt: '2026-03-15T00:00:00.000Z',
              endsAt: '2026-03-28T23:59:59.000Z',
            }),
          ],
          issues: [
            createIssue('issue-active', sprintActiveId, personId, 'Ship feature'),
            createIssue('issue-ops', sprintOpsId, personId, 'Run ops task'),
            createIssue('issue-planning', sprintPlanningId, personId, 'Plan next sprint'),
          ],
        },
      },
    };
    const seedInput: SeedPlanningSnapshotInput = {
      workspaceId,
      modules: planningSeedModules,
    };

    await persistence.seedPlanningSnapshot(seedInput);

    await persistence.createWeeklyPlan(workspaceId, {
      sprintId: sprintActiveId,
      personId,
      plan: 'Active sprint plan',
      successCriteria: 'Ship feature',
      confidencePercent: 90,
      visibility: 'workspace',
      actorPersonId: null,
    });

    await persistence.createWeeklyPlan(workspaceId, {
      sprintId: sprintPlanningId,
      personId,
      plan: 'Planning sprint plan',
      successCriteria: 'Prepare kickoff',
      confidencePercent: 60,
      visibility: 'workspace',
      actorPersonId: null,
    });

    await persistence.createStandup(workspaceId, {
      id: 'standup-1',
      workspaceId,
      sprintId: sprintActiveId,
      personId,
      yesterday: 'Reviewed PRs',
      today: 'Ship feature',
      blockers: 'None',
      standupForDate: '2026-03-20T09:00:00.000Z',
      visibility: 'workspace',
      deletedAt: null,
      createdAt: '2026-03-20T09:00:00.000Z',
      updatedAt: '2026-03-20T09:00:00.000Z',
      createdByPersonId: null,
      updatedByPersonId: null,
    });
    await persistence.createStandup(workspaceId, {
      id: 'standup-2',
      workspaceId,
      sprintId: sprintActiveId,
      personId,
      yesterday: 'Finished tests',
      today: 'Deploy',
      blockers: 'Waiting on review',
      standupForDate: '2026-03-21T09:00:00.000Z',
      visibility: 'workspace',
      deletedAt: null,
      createdAt: '2026-03-21T09:00:00.000Z',
      updatedAt: '2026-03-21T09:00:00.000Z',
      createdByPersonId: null,
      updatedByPersonId: null,
    });
  }

  return {
    config: { host: '127.0.0.1', port: 3000, environment: 'test' },
    persistence,
    auth: {
      kind: 'test-auth',
      description: 'Test auth boundary',
      async getSessionActor() {
        return null;
      },
      async register() {
        throw new Error('Not implemented');
      },
      async login() {
        throw new Error('Not implemented');
      },
      async refreshSession() {
        throw new Error('Not implemented');
      },
      async logout() {
        return undefined;
      },
      async requireWorkspaceAccess() {
        throw new Error('Not implemented');
      },
      async getSessionStatus() {
        return {
          active: false,
          reason: 'missing',
          membershipStatus: null,
        };
      },
    },
    realtime: {
      kind: 'noop',
      description: 'Noop realtime',
      async publish() {
        return undefined;
      },
    },
  };
};

test('health returns OK when persistence is healthy', async () => {
  const app = createApiApp(await createDependencies());

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health',
    headers: {},
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers?.['content-type'], 'application/json; charset=utf-8');

  const body = JSON.parse(response.body ?? '{}') as HealthResponse;
  assert.equal(body.status, 'ok');
  assert.equal(body.environment, 'test');
  assert.equal(body.services.persistence.kind, 'memory');
  assert.equal(body.services.persistence.status, 'ok');
});

test('health returns degraded when persistence health check fails', async () => {
  const dependencies = await createDependencies();
  const app = createApiApp({
    ...dependencies,
    persistence: {
      ...dependencies.persistence,
      async isHealthy() {
        return false;
      },
    },
  });

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health-degraded',
    headers: {},
  });

  assert.equal(response.status, 503);
  const body = JSON.parse(response.body ?? '{}') as HealthResponse;
  assert.equal(body.status, 'degraded');
  assert.equal(body.services.persistence.status, 'degraded');
});

test('routes normalize trailing slashes and missing resources return 404', async () => {
  const app = createApiApp(await createDependencies(true));

  const healthWithTrailingSlashResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health/'),
    requestId: 'req-health-trailing-slash',
    headers: {},
  });
  assert.equal(healthWithTrailingSlashResponse.status, 200);

  const issueDetailWithTrailingSlashResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/issues/issue-active/'),
    requestId: 'req-issue-trailing-slash',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(issueDetailWithTrailingSlashResponse.status, 200);

  const missingRouteResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/does-not-exist'),
    requestId: 'req-missing-route',
    headers: {},
  });
  assert.equal(missingRouteResponse.status, 404);
  assert.equal(JSON.parse(missingRouteResponse.body ?? '{}').error, 'Not Found');
});

test('route registry enumerates module names and normalized paths', async () => {
  const app = createApiApp(await createDependencies());

  const healthRoute = app.routeRegistry.find((route) => route.path === '/health');
  assert.deepEqual(healthRoute, {
    module: 'health',
    method: 'GET',
    path: '/health',
    normalizedPath: '/health',
  });

  const authRegisterRoute = app.routeRegistry.find((route) => route.path === '/auth/register');
  assert.deepEqual(authRegisterRoute, {
    module: 'auth',
    method: 'POST',
    path: '/auth/register',
    normalizedPath: '/auth/register',
  });

  const issuesRoute = app.routeRegistry.find((route) => route.path === '/issues');
  assert.deepEqual(issuesRoute, {
    module: 'issues',
    method: 'GET',
    path: '/issues',
    normalizedPath: '/issues',
  });

  const issueDetailRoute = app.routeRegistry.find((route) => route.path === '/issues/:issueId');
  assert.deepEqual(issueDetailRoute, {
    module: 'issues',
    method: 'GET',
    path: '/issues/:issueId',
    normalizedPath: '/issues/:issueId',
  });

  assert.deepEqual(
    app.modules.map((module) => module.name),
    ['auth', 'issues', 'programs', 'sprints', 'weekly-artifacts', 'people', 'my-week', 'notifications'],
  );
});

test('issues create, validate, transition, and move to backlog', async () => {
  const app = createApiApp(await createDependencies(true));

  const listResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/issues?programId=program-engineering&status=todo&limit=10'),
    requestId: 'req-issues-list',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(listResponse.status, 200);
  const listBody = JSON.parse(listResponse.body ?? '{}') as IssueDetailResponse[] | { items: Issue[] };
  if ('items' in listBody) {
    assert.equal(listBody.items.length, 2);
  }

  const backlogResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/issues/backlog'),
    requestId: 'req-issues-backlog',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(backlogResponse.status, 200);

  const createResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/issues'),
    requestId: 'req-issues-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify(
      createIssueWriteInput({
        programId: programEngineeringId,
        sprintId: sprintPlanningId,
        assigneePersonId: personId,
        title: 'Created issue',
      }),
    ),
  });

  assert.equal(createResponse.status, 201);

  const invalidCreateResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/issues'),
    requestId: 'req-issues-create-invalid',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify(
      createIssueWriteInput({
        programId: programEngineeringId,
        sprintId: sprintPlanningId,
        assigneePersonId: personId,
        title: '',
        description: 'Created issue details',
      }),
    ),
  });

  assert.equal(invalidCreateResponse.status, 400);
  assert.match(JSON.parse(invalidCreateResponse.body ?? '{}').error, /title is required/i);

  const invalidTransitionResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/issues/issue-created/transition'),
    requestId: 'req-issues-transition-invalid',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ status: 'planned' }),
  });

  assert.equal(invalidTransitionResponse.status, 400);

  const cancelWithoutReasonResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/issues/issue-created/transition'),
    requestId: 'req-issues-transition-cancel-no-reason',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ status: 'cancelled' }),
  });

  assert.equal(cancelWithoutReasonResponse.status, 400);

  const moveToBacklogResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/issues/issue-created/move-to-backlog'),
    requestId: 'req-issues-move-backlog',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(moveToBacklogResponse.status, 200);

  const getDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/issues/issue-created'),
    requestId: 'req-issues-detail-created',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(getDetailResponse.status, 200);
  const detailBody = JSON.parse(getDetailResponse.body ?? '{}') as IssueDetailResponse;
  assert.equal(detailBody.issue.id, 'issue-created');
});

test('sprints create, update, transition, and expose drill-down resources', async () => {
  const app = createApiApp(await createDependencies(true));

  const listResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/sprints?programId=program-engineering'),
    requestId: 'req-sprints-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(listResponse.status, 200);

  const createResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/sprints'),
    requestId: 'req-sprints-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      id: 'sprint-new',
      workspaceId,
      programId: programEngineeringId,
      name: 'New Sprint',
      sprintNumber: 13,
      status: 'planned',
      startsAt: '2026-04-01T00:00:00.000Z',
      endsAt: '2026-04-14T23:59:59.000Z',
      visibility: 'workspace',
      deletedAt: null,
      createdAt: '2026-03-20T00:00:00.000Z',
      updatedAt: '2026-03-20T00:00:00.000Z',
      createdByPersonId: null,
      updatedByPersonId: null,
    }),
  });
  assert.equal(createResponse.status, 201);

  const duplicateCreateResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/sprints'),
    requestId: 'req-sprints-create-duplicate',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      id: 'sprint-duplicate',
      workspaceId,
      programId: programEngineeringId,
      name: 'New Sprint',
      sprintNumber: 14,
      status: 'planned',
      startsAt: '2026-04-15T00:00:00.000Z',
      endsAt: '2026-04-28T23:59:59.000Z',
      visibility: 'workspace',
      deletedAt: null,
      createdAt: '2026-03-20T00:00:00.000Z',
      updatedAt: '2026-03-20T00:00:00.000Z',
      createdByPersonId: null,
      updatedByPersonId: null,
    }),
  });
  assert.equal(duplicateCreateResponse.status, 400);

  const updateResponse = await app.handleRequest({
    method: 'PUT',
    url: new URL('http://localhost/sprints/sprint-new'),
    requestId: 'req-sprints-update',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      name: 'Renamed Sprint',
      startsAt: '2026-04-02T00:00:00.000Z',
      endsAt: '2026-04-15T23:59:59.000Z',
      sprintNumber: 13,
    }),
  });
  assert.equal(updateResponse.status, 200);

  const duplicateUpdateResponse = await app.handleRequest({
    method: 'PUT',
    url: new URL('http://localhost/sprints/sprint-new'),
    requestId: 'req-sprints-update-duplicate',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      name: 'Ops Sprint',
      startsAt: '2026-04-02T00:00:00.000Z',
      endsAt: '2026-04-15T23:59:59.000Z',
      sprintNumber: 13,
    }),
  });
  assert.equal(duplicateUpdateResponse.status, 400);

  const activateResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/sprints/sprint-new/status'),
    requestId: 'req-sprints-status-active',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ action: 'activate' }),
  });
  assert.equal(activateResponse.status, 200);

  const completeExistingResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/sprints/sprint-active/status'),
    requestId: 'req-sprints-status-complete',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ action: 'complete' }),
  });
  assert.equal(completeExistingResponse.status, 200);

  const regressResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/sprints/sprint-new/status'),
    requestId: 'req-sprints-status-regress',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ action: 'regress' }),
  });
  assert.equal(regressResponse.status, 400);

  const sprintDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/sprints/sprint-active'),
    requestId: 'req-sprint-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(sprintDetailResponse.status, 200);
  const sprintDetailBody = JSON.parse(sprintDetailResponse.body ?? '{}') as Sprint;
  assert.equal(sprintDetailBody.id, sprintActiveId);

  const sprintIssuesResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/sprints/sprint-active/issues'),
    requestId: 'req-sprint-issues',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(sprintIssuesResponse.status, 200);

  const standupsResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/sprints/sprint-active/standups'),
    requestId: 'req-sprint-standups',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(standupsResponse.status, 200);
});

test('weekly artifacts create, approve, and report missing resources', async () => {
  const app = createApiApp(await createDependencies(true));

  const planListResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/weekly-plans?sprintId=${sprintActiveId}&personId=${personId}`),
    requestId: 'req-plan-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(planListResponse.status, 200);

  const planDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-plans/plan-active'),
    requestId: 'req-plan-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(planDetailResponse.status, 200);
  const planDetailBody = JSON.parse(planDetailResponse.body ?? '{}') as WeeklyPlanDetailResponse;
  assert.equal(planDetailBody.weeklyPlan.personId, personId);

  const createPlanResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans'),
    requestId: 'req-plan-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      id: 'plan-created',
      workspaceId,
      sprintId: sprintOpsId,
      personId,
      summary: 'Ops plan',
      goals: ['Stabilize systems'],
      risks: ['Vendor outage'],
      confidence: 'medium',
      visibility: 'workspace',
      approvalStatus: 'draft',
      approvedByPersonId: null,
      approvedAt: null,
      approvedVersion: null,
      changedSinceApproval: false,
      deletedAt: null,
      createdAt: '2026-03-15T00:00:00.000Z',
      updatedAt: '2026-03-15T00:00:00.000Z',
      createdByPersonId: null,
      updatedByPersonId: null,
    }),
  });
  assert.equal(createPlanResponse.status, 201);

  const approvalResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans/plan-created/approval'),
    requestId: 'req-plan-approval',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ action: 'approve', approverPersonId: personId }),
  });
  assert.equal(approvalResponse.status, 200);

  const invalidApprovalTargetResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans/plan-created/approval'),
    requestId: 'req-plan-approval-invalid',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ action: 'approve' }),
  });
  assert.equal(invalidApprovalTargetResponse.status, 400);

  const missingApprovalTargetResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans/missing/approval'),
    requestId: 'req-plan-approval-missing',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ action: 'approve', approverPersonId: personId }),
  });
  assert.equal(missingApprovalTargetResponse.status, 404);
  assert.equal(JSON.parse(missingApprovalTargetResponse.body ?? '{}').error, 'Weekly plan not found.');

  const retroListResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/weekly-retros?sprintId=${sprintActiveId}&personId=${personId}`),
    requestId: 'req-retro-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(retroListResponse.status, 200);

  const createRetroResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-retros'),
    requestId: 'req-retro-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      id: 'retro-created',
      workspaceId,
      sprintId: sprintActiveId,
      personId,
      wins: ['Delivered story'],
      improvements: ['Reduce PR wait time'],
      appreciations: ['Thanks team'],
      visibility: 'workspace',
      approvalStatus: 'draft',
      approvedByPersonId: null,
      approvedAt: null,
      approvedVersion: null,
      changedSinceApproval: false,
      deletedAt: null,
      createdAt: '2026-03-28T00:00:00.000Z',
      updatedAt: '2026-03-28T00:00:00.000Z',
      createdByPersonId: null,
      updatedByPersonId: null,
    }),
  });
  assert.equal(createRetroResponse.status, 201);

  const retroDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-retros/retro-created'),
    requestId: 'req-retro-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(retroDetailResponse.status, 200);
  const retroDetailBody = JSON.parse(retroDetailResponse.body ?? '{}') as WeeklyRetroDetailResponse;
  assert.equal(retroDetailBody.artifact.personId, personId);

  const reviewListResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/weekly-reviews?sprintId=${sprintActiveId}&personId=${personId}`),
    requestId: 'req-review-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(reviewListResponse.status, 200);

  const createReviewResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-reviews'),
    requestId: 'req-review-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      id: 'review-created',
      workspaceId,
      sprintId: sprintActiveId,
      personId,
      accomplishments: ['Delivered project'],
      learnings: ['Keep scope tighter'],
      supportNeeded: ['Design partnership'],
      visibility: 'workspace',
      approvalStatus: 'draft',
      approvedByPersonId: null,
      approvedAt: null,
      approvedVersion: null,
      changedSinceApproval: false,
      deletedAt: null,
      createdAt: '2026-03-28T00:00:00.000Z',
      updatedAt: '2026-03-28T00:00:00.000Z',
      createdByPersonId: null,
      updatedByPersonId: null,
    }),
  });
  assert.equal(createReviewResponse.status, 201);

  const reviewDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-reviews/review-created'),
    requestId: 'req-review-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(reviewDetailResponse.status, 200);
  const reviewDetailBody = JSON.parse(reviewDetailResponse.body ?? '{}') as WeeklyReviewDetailResponse;
  assert.equal(reviewDetailBody.artifact.personId, personId);

  const standupDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/standups/standup-1'),
    requestId: 'req-standup-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(standupDetailResponse.status, 200);
  const standupDetailBody = JSON.parse(standupDetailResponse.body ?? '{}') as StandupDetailResponse;
  assert.equal(standupDetailBody.standup.id, 'standup-1');

  const missingPlanResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-plans/missing'),
    requestId: 'req-plan-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingPlanResponse.status, 404);

  const missingRetroResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-retros/missing'),
    requestId: 'req-retro-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingRetroResponse.status, 404);

  const missingReviewResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-reviews/missing'),
    requestId: 'req-review-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingReviewResponse.status, 404);

  const missingStandupResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/standups/missing'),
    requestId: 'req-standup-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingStandupResponse.status, 404);
});

test('team directory and person detail responses respect visibility and missing resources', async () => {
  const app = createApiApp(await createDependencies(true));

  const teamResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/team'),
    requestId: 'req-team-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(teamResponse.status, 200);
  const teamBody = JSON.parse(teamResponse.body ?? '{}') as {
    items: Array<{
      person: { id: string };
      account: { linkStatus: string };
    }>;
    totalCount: number;
    includedHidden: boolean;
    appliedQuery: { search: string | null; includeHidden: boolean };
    accountSummary: {
      linkedUserAccountIds: string[];
      unresolvedUserAccountRefs: Array<{ userId: string }>;
      unlinkedPeopleCount: number;
    };
  };
  assert.equal(teamBody.totalCount, 1);
  assert.equal(teamBody.includedHidden, false);
  assert.equal(teamBody.appliedQuery.search, null);
  assert.equal(teamBody.items.length, 1);
  assert.equal(teamBody.items[0]?.person.id, personId);
  assert.equal(teamBody.items[0]?.account.linkStatus, 'unresolved');
  assert.deepEqual(teamBody.accountSummary.linkedUserAccountIds, []);
  assert.deepEqual(teamBody.accountSummary.unresolvedUserAccountRefs, [{ userId: 'user-1' }]);
  assert.equal(teamBody.accountSummary.unlinkedPeopleCount, 0);

  const filteredTeamResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/team?search=alex&managerPersonId=${personId}&accountLinkStatus=unresolved&userAccountId=user-1`),
    requestId: 'req-team-list-filtered',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(filteredTeamResponse.status, 200);
  const filteredTeamBody = JSON.parse(filteredTeamResponse.body ?? '{}') as {
    items: Array<{ person: { id: string } }>;
    totalCount: number;
    appliedQuery: {
      search: string | null;
      managerPersonId: string | null;
      accountLinkStatus: string | null;
      userAccountId: string | null;
    };
  };
  assert.equal(filteredTeamBody.totalCount, 0);
  assert.equal(filteredTeamBody.items.length, 0);
  assert.equal(filteredTeamBody.appliedQuery.search, 'alex');
  assert.equal(filteredTeamBody.appliedQuery.managerPersonId, personId);
  assert.equal(filteredTeamBody.appliedQuery.accountLinkStatus, 'unresolved');
  assert.equal(filteredTeamBody.appliedQuery.userAccountId, 'user-1');

  const hiddenTeamResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/team?includeHidden=true'),
    requestId: 'req-team-list-hidden',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(hiddenTeamResponse.status, 200);
  const hiddenTeamBody = JSON.parse(hiddenTeamResponse.body ?? '{}') as {
    includedHidden: boolean;
    appliedQuery: { includeHidden: boolean };
  };
  assert.equal(hiddenTeamBody.includedHidden, true);
  assert.equal(hiddenTeamBody.appliedQuery.includeHidden, true);

  const personResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/people/${personId}`),
    requestId: 'req-person-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(personResponse.status, 200);

  const assignedIssuesResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/people/${personId}/issues?status=todo&search=ops`),
    requestId: 'req-person-assigned-issues',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(assignedIssuesResponse.status, 200);
  const assignedIssuesBody = JSON.parse(assignedIssuesResponse.body ?? '{}') as {
    items: Array<{ id: string }>;
    nextCursor: string | null;
  };
  assert.deepEqual(assignedIssuesBody.items.map((issue) => issue.id), ['issue-ops']);
  assert.equal(assignedIssuesBody.nextCursor, null);

  const missingAssignedIssuesResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/people/missing/issues'),
    requestId: 'req-person-assigned-issues-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingAssignedIssuesResponse.status, 404);
  assert.equal(JSON.parse(missingAssignedIssuesResponse.body ?? '{}').error, 'Person not found.');

  const missingPersonResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/people/missing'),
    requestId: 'req-person-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingPersonResponse.status, 404);
});

test('my-week aggregates active and planning work across programs for a person', async () => {
  const app = createApiApp(await createDependencies(true));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/my-week?personId=${personId}`),
    requestId: 'req-my-week',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(response.status, 200);
  const body = JSON.parse(response.body ?? '{}') as {
    personId: string;
    active: Array<{ sprint: Sprint; program: Program; weeklyPlan: WeeklyPlan | null; assignedIssues: Issue[]; standups: Standup[] }>;
    planning: Array<{ sprint: Sprint; program: Program; weeklyPlan: WeeklyPlan | null; assignedIssues: Issue[]; standups: Standup[] }>;
  };

  assert.equal(body.personId, personId);
  assert.equal(body.active.length, 2);
  assert.equal(body.planning.length, 1);
  assert.deepEqual(
    body.active.map((entry) => entry.program.name).sort(),
    ['Engineering', 'Operations'],
  );
  assert.equal(body.active.find((entry) => entry.sprint.id === sprintActiveId)?.assignedIssues.length, 1);
  assert.equal(body.active.find((entry) => entry.sprint.id === sprintOpsId)?.assignedIssues.length, 1);
  assert.equal(body.planning[0]?.weeklyPlan?.sprintId, sprintPlanningId);
  assert.equal(body.active.find((entry) => entry.sprint.id === sprintActiveId)?.standups.length, 2);
});

test('auth routes register, login, refresh, logout, report session status, and check workspace access', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const app = createApiApp({
    config: normalizeConfig({ NODE_ENV: 'test' }),
    persistence,
    auth,
    realtime: createNoopRealtime(),
  });

  const registerResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/register'),
    requestId: 'req-auth-register',
    headers: {},
    body: JSON.stringify({
      email: 'user@example.com',
      password: 'secret-password',
      displayName: 'Test User',
      workspaceName: 'Example Workspace',
      workspaceSlug: 'example-workspace',
    }),
  });
  assert.equal(registerResponse.status, 201);
  const registered = JSON.parse(registerResponse.body ?? '{}') as AuthResponse;
  assert.equal(registered.user.email, 'user@example.com');

  const loginResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/login'),
    requestId: 'req-auth-login',
    headers: {},
    body: JSON.stringify({
      email: 'user@example.com',
      password: 'secret-password',
      workspaceSlug: 'EXAMPLE-WORKSPACE',
    }),
  });
  assert.equal(loginResponse.status, 200);
  const loggedIn = JSON.parse(loginResponse.body ?? '{}') as AuthResponse;
  assert.notEqual(loggedIn.session.sessionToken, registered.session.sessionToken);

  const refreshResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/session/refresh'),
    requestId: 'req-auth-refresh',
    headers: {},
    body: JSON.stringify({ sessionToken: loggedIn.session.sessionToken }),
  });
  assert.equal(refreshResponse.status, 200);
  const refreshed = JSON.parse(refreshResponse.body ?? '{}') as AuthResponse;
  assert.equal(refreshed.user.id, loggedIn.user.id);

  const sessionResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/auth/session'),
    requestId: 'req-auth-session',
    headers: { authorization: `Bearer ${loggedIn.session.sessionToken}` },
  });
  assert.equal(sessionResponse.status, 200);
  const sessionStatus = JSON.parse(sessionResponse.body ?? '{}') as SessionStatus;
  assert.deepEqual(sessionStatus, {
    active: true,
    reason: 'active',
    membershipStatus: 'active',
  });

  const workspaceAccessResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/workspace-access'),
    requestId: 'req-auth-access',
    headers: { authorization: `Bearer ${loggedIn.session.sessionToken}` },
    body: JSON.stringify({
      workspaceId: loggedIn.workspace.workspace.id,
      minimumRole: 'member',
    }),
  });
  assert.equal(workspaceAccessResponse.status, 200);
  const accessResult = JSON.parse(workspaceAccessResponse.body ?? '{}') as WorkspaceAccessResult;
  assert.equal(accessResult.allowed, true);
  assert.equal(accessResult.membership.workspaceId, loggedIn.workspace.workspace.id);

  const logoutResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/logout'),
    requestId: 'req-auth-logout',
    headers: { authorization: `Bearer ${loggedIn.session.sessionToken}` },
  });
  assert.equal(logoutResponse.status, 200);
  assert.deepEqual(JSON.parse(logoutResponse.body ?? '{}'), { ok: true });

  const bodyFallbackLogoutResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/logout'),
    requestId: 'req-auth-logout-body-fallback',
    headers: {},
    body: JSON.stringify({ sessionToken: refreshed.session.sessionToken }),
  });
  assert.equal(bodyFallbackLogoutResponse.status, 200);
  assert.deepEqual(JSON.parse(bodyFallbackLogoutResponse.body ?? '{}'), { ok: true });

  const loggedOutSessionResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/auth/session'),
    requestId: 'req-auth-session-logged-out',
    headers: { authorization: `Bearer ${loggedIn.session.sessionToken}` },
  });
  assert.equal(loggedOutSessionResponse.status, 200);
  assert.deepEqual(JSON.parse(loggedOutSessionResponse.body ?? '{}'), {
    active: false,
    reason: 'revoked',
    membershipStatus: 'active',
  } satisfies SessionStatus);
});

test('auth routes return stable error responses for malformed requests and expected auth failures', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const app = createApiApp({
    config: normalizeConfig({ NODE_ENV: 'test' }),
    persistence,
    auth,
    realtime: createNoopRealtime(),
  });

  const invalidJsonResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/register'),
    requestId: 'req-auth-invalid-json',
    headers: {},
    body: '{',
  });
  assert.equal(invalidJsonResponse.status, 400);
  assert.equal(JSON.parse(invalidJsonResponse.body ?? '{}').error, 'Request body must be valid JSON.');

  const missingBodyResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/login'),
    requestId: 'req-auth-missing-body',
    headers: {},
  });
  assert.equal(missingBodyResponse.status, 400);
  assert.equal(JSON.parse(missingBodyResponse.body ?? '{}').error, 'Request body is required.');

  const nonObjectLoginResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/login'),
    requestId: 'req-auth-login-non-object',
    headers: {},
    body: JSON.stringify(['user@example.com', 'secret-password', 'example-workspace']),
  });
  assert.equal(nonObjectLoginResponse.status, 400);
  assert.equal(JSON.parse(nonObjectLoginResponse.body ?? '{}').error, 'Request body must be a JSON object.');

  const missingRegisterFieldResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/register'),
    requestId: 'req-auth-register-missing-field',
    headers: {},
    body: JSON.stringify({
      email: 'missing-fields@example.com',
      password: 'secret-password',
      displayName: 'Missing Workspace Name',
      workspaceSlug: 'missing-workspace-name',
    }),
  });
  assert.equal(missingRegisterFieldResponse.status, 400);
  assert.equal(JSON.parse(missingRegisterFieldResponse.body ?? '{}').error, 'workspaceName is required.');

  const firstRegisterResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/register'),
    requestId: 'req-auth-register-first',
    headers: {},
    body: JSON.stringify({
      email: 'user@example.com',
      password: 'secret-password',
      displayName: 'Test User',
      workspaceName: 'Example Workspace',
      workspaceSlug: 'example-workspace',
    }),
  });
  assert.equal(firstRegisterResponse.status, 201);

  const duplicateRegisterResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/register'),
    requestId: 'req-auth-register-duplicate',
    headers: {},
    body: JSON.stringify({
      email: 'user@example.com',
      password: 'another-password',
      displayName: 'Test User',
      workspaceName: 'Another Workspace',
      workspaceSlug: 'another-workspace',
    }),
  });
  assert.equal(duplicateRegisterResponse.status, 409);
  assert.equal(JSON.parse(duplicateRegisterResponse.body ?? '{}').error, 'User already exists for email');

  const invalidCredentialsResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/login'),
    requestId: 'req-auth-invalid-credentials',
    headers: {},
    body: JSON.stringify({
      email: 'user@example.com',
      password: 'wrong-password',
      workspaceSlug: 'example-workspace',
    }),
  });
  assert.equal(invalidCredentialsResponse.status, 401);
  assert.equal(JSON.parse(invalidCredentialsResponse.body ?? '{}').error, 'Invalid credentials');

  const missingAuthorizationResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/auth/session'),
    requestId: 'req-auth-missing-authz',
    headers: {},
  });
  assert.equal(missingAuthorizationResponse.status, 400);
  assert.equal(JSON.parse(missingAuthorizationResponse.body ?? '{}').error, 'Authorization header is required.');

  const malformedAuthorizationResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/auth/session'),
    requestId: 'req-auth-malformed-authz',
    headers: { authorization: 'Token nope' },
  });
  assert.equal(malformedAuthorizationResponse.status, 400);
  assert.equal(JSON.parse(malformedAuthorizationResponse.body ?? '{}').error, 'Authorization header must be a Bearer token.');

  const forbiddenAccessResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/workspace-access'),
    requestId: 'req-auth-forbidden-access',
    headers: { authorization: 'Bearer missing-session' },
    body: JSON.stringify({
      workspaceId: 'workspace-missing',
      minimumRole: 'member',
    }),
  });
  assert.equal(forbiddenAccessResponse.status, 403);
  assert.equal(JSON.parse(forbiddenAccessResponse.body ?? '{}').error, 'Workspace access denied');

  const logoutMissingAuthorizationResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/logout'),
    requestId: 'req-auth-logout-missing-authz',
    headers: {},
  });
  assert.equal(logoutMissingAuthorizationResponse.status, 400);
  assert.equal(JSON.parse(logoutMissingAuthorizationResponse.body ?? '{}').error, 'Request body is required.');

  const logoutMalformedAuthorizationResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/logout'),
    requestId: 'req-auth-logout-malformed-authz',
    headers: { authorization: 'Token nope' },
  });
  assert.equal(logoutMalformedAuthorizationResponse.status, 400);
  assert.equal(JSON.parse(logoutMalformedAuthorizationResponse.body ?? '{}').error, 'Authorization header must be a Bearer token.');

  const refreshMissingTokenResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/session/refresh'),
    requestId: 'req-auth-refresh-missing-token',
    headers: {},
    body: JSON.stringify({}),
  });
  assert.equal(refreshMissingTokenResponse.status, 400);
  assert.equal(JSON.parse(refreshMissingTokenResponse.body ?? '{}').error, 'sessionToken is required.');

  const invalidWorkspaceAccessRoleResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/workspace-access'),
    requestId: 'req-auth-access-invalid-role',
    headers: { authorization: 'Bearer missing-session' },
    body: JSON.stringify({
      workspaceId: 'workspace-missing',
      minimumRole: 'super-admin',
    }),
  });
  assert.equal(invalidWorkspaceAccessRoleResponse.status, 400);
  assert.equal(
    JSON.parse(invalidWorkspaceAccessRoleResponse.body ?? '{}').error,
    'minimumRole must be a valid workspace membership role.',
  );

  const refreshMissingSessionResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/auth/session/refresh'),
    requestId: 'req-auth-refresh-missing-session',
    headers: {},
    body: JSON.stringify({ sessionToken: 'missing-session' }),
  });
  assert.equal(refreshMissingSessionResponse.status, 401);
  assert.equal(JSON.parse(refreshMissingSessionResponse.body ?? '{}').error, 'Session not found');
});
