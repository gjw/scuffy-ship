import test from 'node:test';
import assert from 'node:assert/strict';

import type {
  HealthResponse,
  Issue,
  IssueDetailResponse,
  Person,
  Program,
  Sprint,
  Standup,
  StandupDetailResponse,
  WeeklyPlan,
  WeeklyPlanDetailResponse,
  WeeklyRetro,
  WeeklyRetroDetailResponse,
  WeeklyReview,
  WeeklyReviewDetailResponse,
} from '@ship/shared';

import { createApiApp } from './createApiApp.js';
import type { ApiAppDependencies } from './types.js';
import { createMemoryPersistence } from '../persistence/createMemoryPersistence.js';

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
  createdAt: '2026-03-11T00:00:00.000Z',
  updatedAt: '2026-03-11T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createWeeklyPlan = (id: string, sprintId: string): WeeklyPlan => ({
  id,
  workspaceId,
  personId,
  sprintId,
  plan: `Plan for ${sprintId}`,
  successCriteria: 'Ship it',
  confidencePercent: 80,
  approval: {
    state: 'pending',
    currentVersion: 1,
    lastApproved: null,
    changesRequestedByPersonId: null,
    changesRequestedAt: null,
    changeRequestReason: null,
  },
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-11T00:00:00.000Z',
  updatedAt: '2026-03-11T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createStandup = (id: string, sprintId: string | null, standupForDate: string): Standup => ({
  id,
  workspaceId,
  personId,
  sprintId,
  yesterday: 'Did work',
  today: 'Doing work',
  blockers: 'None',
  standupForDate,
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-12T00:00:00.000Z',
  updatedAt: '2026-03-12T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createPersonRecord = (
  id: string,
  fullName: string,
  email: string,
  overrides: Partial<Person> = {},
): Person => ({
  id,
  workspaceId,
  userId: null,
  email,
  fullName,
  title: null,
  roleLabel: null,
  isDirectoryVisible: true,
  capacityHoursPerWeek: 40,
  reportsToPersonId: null,
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-09T00:00:00.000Z',
  updatedAt: '2026-03-09T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
  ...overrides,
});

const createDependencies = async (isHealthy: boolean): Promise<ApiAppDependencies> => {
  const persistence = createMemoryPersistence();
  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      people: [
        createPersonRecord(personId, 'Alex Captain', 'alex@example.com'),
        createPersonRecord('person-2', 'Bailey Mate', 'bailey@example.com', {
          userId: 'user-2',
          title: 'Engineer',
          roleLabel: 'IC',
          reportsToPersonId: personId,
        }),
        createPersonRecord('person-3', 'Casey Anchor', 'casey@example.com', {
          title: 'Manager',
          roleLabel: 'Lead',
        }),
        createPersonRecord('person-deleted', 'Former Sailor', 'former@example.com', {
          deletedAt: '2026-03-20T00:00:00.000Z',
        }),
        {
          ...createPersonRecord('person-other-workspace', 'Other Workspace', 'other@example.com'),
          workspaceId: 'workspace-2',
        },
      ],
      programs: [
        createBaseProgram(programEngineeringId, 'Engineering'),
        createBaseProgram(programOperationsId, 'Operations'),
      ],
      projects: [
        {
          id: 'project-eng',
          workspaceId,
          programId: programEngineeringId,
          ownerPersonId: personId,
          responsiblePersonId: null,
          accountablePersonId: null,
          consultedPersonIds: [],
          informedPersonIds: [],
          name: 'Engineering Roadmap',
          description: 'Roadmap initiatives',
          visibility: 'workspace',
          deletedAt: null,
          createdAt: '2026-03-08T00:00:00.000Z',
          updatedAt: '2026-03-08T00:00:00.000Z',
          createdByPersonId: null,
          updatedByPersonId: null,
          iceScore: { impact: 4, confidence: 4, ease: 3 },
          planDocument: 'Plan',
          retroDocument: 'Retro',
          approvals: {
            plan: {
              state: 'pending',
              currentVersion: 1,
              lastApproved: null,
              changesRequestedByPersonId: null,
              changesRequestedAt: null,
              changeRequestReason: null,
            },
            retro: {
              state: 'pending',
              currentVersion: 1,
              lastApproved: null,
              changesRequestedByPersonId: null,
              changesRequestedAt: null,
              changeRequestReason: null,
            },
          },
        },
        {
          id: 'project-ops',
          workspaceId,
          programId: programOperationsId,
          ownerPersonId: personId,
          responsiblePersonId: null,
          accountablePersonId: null,
          consultedPersonIds: [],
          informedPersonIds: [],
          name: 'Operations Runbook',
          description: 'Operational work',
          visibility: 'workspace',
          deletedAt: null,
          createdAt: '2026-03-08T00:00:00.000Z',
          updatedAt: '2026-03-08T00:00:00.000Z',
          createdByPersonId: null,
          updatedByPersonId: null,
          iceScore: { impact: 3, confidence: 5, ease: 4 },
          planDocument: 'Plan',
          retroDocument: 'Retro',
          approvals: {
            plan: {
              state: 'pending',
              currentVersion: 1,
              lastApproved: null,
              changesRequestedByPersonId: null,
              changesRequestedAt: null,
              changeRequestReason: null,
            },
            retro: {
              state: 'pending',
              currentVersion: 1,
              lastApproved: null,
              changesRequestedByPersonId: null,
              changesRequestedAt: null,
              changeRequestReason: null,
            },
          },
        },
      ],
      sprints: [
        createBaseSprint({
          id: sprintPlanningId,
          programId: programEngineeringId,
          name: 'Engineering Week 14',
          sprintNumber: 14,
          status: 'planning',
          startsAt: '2026-04-07T00:00:00.000Z',
          endsAt: '2026-04-13T23:59:59.000Z',
        }),
        createBaseSprint({
          id: sprintActiveId,
          programId: programEngineeringId,
          name: 'Engineering Week 13',
          sprintNumber: 13,
          status: 'active',
          startsAt: '2026-03-30T00:00:00.000Z',
          endsAt: '2026-04-05T23:59:59.000Z',
        }),
        createBaseSprint({
          id: sprintOpsId,
          programId: programOperationsId,
          name: 'Operations Week 8',
          sprintNumber: 8,
          status: 'active',
          startsAt: '2026-03-30T00:00:00.000Z',
          endsAt: '2026-04-05T23:59:59.000Z',
        }),
      ],
      issues: [
        createIssue('issue-1', sprintActiveId, personId, 'Ship sprint API'),
        createIssue('issue-2', sprintActiveId, 'person-2', 'Someone else issue'),
        createIssue('issue-3', sprintOpsId, personId, 'Prepare operations brief'),
      ],
    },
    weeklyArtifacts: {
      weeklyPlans: [
        createWeeklyPlan('plan-1', sprintPlanningId),
        createWeeklyPlan('plan-2', sprintActiveId),
      ],
      weeklyRetros: [
        {
          ...createWeeklyPlan('retro-seed', sprintActiveId),
          id: 'retro-seed',
          retro: 'Retro seed',
        } as unknown as WeeklyRetro,
      ],
      weeklyReviews: [
        {
          ...createWeeklyPlan('review-seed', sprintActiveId),
          id: 'review-seed',
          review: 'Review seed',
          planValidated: true,
          rating: 4,
        } as unknown as WeeklyReview,
      ],
      standups: [
        createStandup('standup-1', sprintActiveId, '2026-03-31T00:00:00.000Z'),
        createStandup('standup-2b', sprintActiveId, '2026-04-03T00:00:00.000Z'),
        createStandup('standup-2a', sprintActiveId, '2026-04-03T00:00:00.000Z'),
        createStandup('standup-3', sprintActiveId, '2026-04-09T00:00:00.000Z'),
        createStandup('standup-4', sprintOpsId, '2026-04-01T00:00:00.000Z'),
        createStandup('standup-5', null, '2026-04-02T00:00:00.000Z'),
        createStandup('standup-6', null, '2026-04-07T00:00:00.000Z'),
        {
          ...createStandup('standup-deleted', sprintActiveId, '2026-04-01T00:00:00.000Z'),
          deletedAt: '2026-04-02T00:00:00.000Z',
        },
        {
          ...createStandup('standup-other-workspace', sprintActiveId, '2026-04-01T00:00:00.000Z'),
          workspaceId: 'workspace-2',
        },
      ],
    },
  });

  return {
    config: {
      host: '127.0.0.1',
      port: 3000,
      environment: 'test',
    },
    persistence: {
      ...persistence,
      async isHealthy() {
        return isHealthy;
      },
    },
    auth: {
      kind: 'memory',
      description: 'Memory auth boundary for bootstrap tests.',
      async getSessionActor() {
        return null;
      },
      async register() {
        throw new Error('not implemented in bootstrap tests');
      },
      async login() {
        throw new Error('not implemented in bootstrap tests');
      },
      async refreshSession() {
        throw new Error('not implemented in bootstrap tests');
      },
      async logout() {
        return undefined;
      },
      async requireWorkspaceAccess() {
        throw new Error('not implemented in bootstrap tests');
      },
      async getSessionStatus() {
        throw new Error('not implemented in bootstrap tests');
      },
    },
    realtime: {
      kind: 'placeholder',
      description: 'Placeholder realtime boundary for bootstrap tests.',
      async publish() {
        return undefined;
      },
    },
  };
};

test('createApiApp exposes the registered route list', async () => {
  const app = createApiApp(await createDependencies(true));

  assert.deepEqual(app.routeRegistry, [
    { module: 'health', method: 'GET', path: '/health', normalizedPath: '/health' },
    { module: 'issues', method: 'GET', path: '/issues', normalizedPath: '/issues' },
    { module: 'issues', method: 'POST', path: '/issues', normalizedPath: '/issues' },
    { module: 'issues', method: 'GET', path: '/issues/:issueId', normalizedPath: '/issues/:issueId' },
    { module: 'issues', method: 'PUT', path: '/issues/:issueId', normalizedPath: '/issues/:issueId' },
    { module: 'programs', method: 'GET', path: '/programs', normalizedPath: '/programs' },
    { module: 'sprints', method: 'GET', path: '/sprints', normalizedPath: '/sprints' },
    { module: 'sprints', method: 'POST', path: '/sprints', normalizedPath: '/sprints' },
    { module: 'sprints', method: 'GET', path: '/sprints/:sprintId', normalizedPath: '/sprints/:sprintId' },
    { module: 'sprints', method: 'PUT', path: '/sprints/:sprintId', normalizedPath: '/sprints/:sprintId' },
    { module: 'sprints', method: 'POST', path: '/sprints/:sprintId/status', normalizedPath: '/sprints/:sprintId/status' },
    { module: 'sprints', method: 'GET', path: '/sprints/:sprintId/issues', normalizedPath: '/sprints/:sprintId/issues' },
    { module: 'sprints', method: 'GET', path: '/sprints/:sprintId/standups', normalizedPath: '/sprints/:sprintId/standups' },
    { module: 'weekly-artifacts', method: 'GET', path: '/weekly-plans', normalizedPath: '/weekly-plans' },
    { module: 'weekly-artifacts', method: 'POST', path: '/weekly-plans', normalizedPath: '/weekly-plans' },
    { module: 'weekly-artifacts', method: 'GET', path: '/weekly-plans/:weeklyPlanId', normalizedPath: '/weekly-plans/:weeklyPlanId' },
    { module: 'weekly-artifacts', method: 'POST', path: '/weekly-plans/:weeklyPlanId/approval', normalizedPath: '/weekly-plans/:weeklyPlanId/approval' },
    { module: 'weekly-artifacts', method: 'GET', path: '/weekly-retros', normalizedPath: '/weekly-retros' },
    { module: 'weekly-artifacts', method: 'POST', path: '/weekly-retros', normalizedPath: '/weekly-retros' },
    { module: 'weekly-artifacts', method: 'GET', path: '/weekly-retros/:weeklyRetroId', normalizedPath: '/weekly-retros/:weeklyRetroId' },
    { module: 'weekly-artifacts', method: 'GET', path: '/weekly-reviews', normalizedPath: '/weekly-reviews' },
    { module: 'weekly-artifacts', method: 'POST', path: '/weekly-reviews', normalizedPath: '/weekly-reviews' },
    { module: 'weekly-artifacts', method: 'GET', path: '/weekly-reviews/:weeklyReviewId', normalizedPath: '/weekly-reviews/:weeklyReviewId' },
    { module: 'weekly-artifacts', method: 'GET', path: '/sprints/:sprintId/standups/:standupId', normalizedPath: '/sprints/:sprintId/standups/:standupId' },
    { module: 'people', method: 'GET', path: '/team', normalizedPath: '/team' },
    { module: 'people', method: 'GET', path: '/people/:personId', normalizedPath: '/people/:personId' },
    { module: 'people', method: 'GET', path: '/people/:personId/issues', normalizedPath: '/people/:personId/issues' },
    { module: 'my-week', method: 'GET', path: '/my-week', normalizedPath: '/my-week' },
    { module: 'notifications', method: 'GET', path: '/notifications', normalizedPath: '/notifications' },
  ]);
  assert.equal(app.modules.length, 7);
  assert.equal(app.routes.length, 29);
});

test('createApiApp exposes modules and normalizes route matching consistently', async () => {
  const app = createApiApp(await createDependencies(true));

  assert.deepEqual(
    app.modules.map((moduleRegistration) => moduleRegistration.name),
    ['issues', 'programs', 'sprints', 'weekly-artifacts', 'people', 'my-week', 'notifications'],
  );

  const healthWithTrailingSlashResponse = await app.handleRequest({
    method: 'get',
    url: new URL('http://localhost//health/'),
    requestId: 'req-health-normalized',
    headers: {},
  });

  assert.equal(healthWithTrailingSlashResponse.status, 200);

  const issueDetailWithTrailingSlashResponse = await app.handleRequest({
    method: 'get',
    url: new URL('http://localhost/issues/issue-1/'),
    requestId: 'req-issue-detail-normalized',
    headers: {
      'x-workspace-id': workspaceId,
    },
  });

  assert.equal(issueDetailWithTrailingSlashResponse.status, 200);

  const body = JSON.parse(issueDetailWithTrailingSlashResponse.body ?? '{}') as IssueDetailResponse;
  assert.equal(body.issue.id, 'issue-1');
});

test('health route reports dependency presence and ok status when persistence is healthy', async () => {
  const app = createApiApp(await createDependencies(true));

  assert.equal(app.routeRegistry[0]?.module, 'health');
  assert.equal(app.routeRegistry[0]?.method, 'GET');
  assert.equal(app.routeRegistry[0]?.normalizedPath, '/health');
  assert.equal(app.routes[0]?.path, '/health');
  assert.deepEqual(app.dependencyStatus, {
    config: {
      kind: 'static-config',
      description: 'API config loaded for 127.0.0.1:3000 (test).',
      present: true,
    },
    persistence: {
      kind: 'memory',
      description: 'In-memory persistence adapter for deterministic API and domain tests.',
      present: true,
    },
    auth: {
      kind: 'placeholder',
      description: 'Placeholder auth boundary for bootstrap tests.',
      present: true,
    },
    realtime: {
      kind: 'placeholder',
      description: 'Placeholder realtime boundary for bootstrap tests.',
      present: true,
    },
  });

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health-ok',
    headers: {},
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers?.['content-type'], 'application/json; charset=utf-8');

  const body = JSON.parse(response.body ?? '{}') as HealthResponse;

  assert.equal(body.status, 'ok');
  assert.equal(body.environment, 'test');
  assert.deepEqual(Object.keys(body.services).sort(), ['auth', 'config', 'persistence', 'realtime']);
  assert.equal(body.services.config.kind, app.dependencyStatus.config.kind);
  assert.equal(body.services.config.present, app.dependencyStatus.config.present);
  assert.equal(body.services.config.status, 'ok');
  assert.equal(body.services.config.description, app.dependencyStatus.config.description);
  assert.equal(body.services.persistence.kind, app.dependencyStatus.persistence.kind);
  assert.equal(body.services.persistence.present, app.dependencyStatus.persistence.present);
  assert.equal(body.services.persistence.status, 'ok');
  assert.equal(body.services.persistence.description, app.dependencyStatus.persistence.description);
  assert.equal(body.services.auth.kind, app.dependencyStatus.auth.kind);
  assert.equal(body.services.auth.present, app.dependencyStatus.auth.present);
  assert.equal(body.services.auth.status, 'ok');
  assert.equal(body.services.auth.description, app.dependencyStatus.auth.description);
  assert.equal(body.services.realtime.kind, app.dependencyStatus.realtime.kind);
  assert.equal(body.services.realtime.present, app.dependencyStatus.realtime.present);
  assert.equal(body.services.realtime.status, 'ok');
  assert.equal(body.services.realtime.description, app.dependencyStatus.realtime.description);
});

test('health route degrades when persistence is unhealthy', async () => {
  const app = createApiApp(await createDependencies(false));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health-degraded',
    headers: {},
  });

  assert.equal(response.status, 503);
  assert.equal(response.headers?.['content-type'], 'application/json; charset=utf-8');

  const body = JSON.parse(response.body ?? '{}') as HealthResponse;

  assert.equal(body.status, 'degraded');
  assert.equal(body.environment, 'test');
  assert.equal(body.services.config.status, 'ok');
  assert.equal(body.services.config.present, app.dependencyStatus.config.present);
  assert.equal(body.services.config.description, app.dependencyStatus.config.description);
  assert.equal(body.services.persistence.status, 'degraded');
  assert.equal(body.services.persistence.present, app.dependencyStatus.persistence.present);
  assert.equal(body.services.persistence.kind, app.dependencyStatus.persistence.kind);
  assert.equal(body.services.persistence.description, app.dependencyStatus.persistence.description);
  assert.equal(body.services.auth.status, 'ok');
  assert.equal(body.services.auth.description, app.dependencyStatus.auth.description);
  assert.equal(body.services.realtime.status, 'ok');
  assert.equal(body.services.realtime.description, app.dependencyStatus.realtime.description);
});

test('issue routes expose filters, workflow validation, and project-program consistency', async () => {
  const app = createApiApp(await createDependencies(true));

  const listResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/issues?scope=my-work&currentPersonId=${personId}`),
    requestId: 'req-issue-list-my-work',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(listResponse.status, 200);
  const listBody = JSON.parse(listResponse.body ?? '{}') as { items: Issue[]; nextCursor: string | null };
  assert.deepEqual(listBody.items.map((issue) => issue.id), ['issue-1', 'issue-3']);
  assert.equal(listBody.nextCursor, null);

  const backlogResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/issues?scope=backlog&programId=${programEngineeringId}`),
    requestId: 'req-issue-list-backlog',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(backlogResponse.status, 200);
  const backlogBody = JSON.parse(backlogResponse.body ?? '{}') as { items: Issue[] };
  assert.deepEqual(backlogBody.items.map((issue) => issue.id), ['issue-backlog']);

  const createResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/issues'),
    requestId: 'req-issue-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      programId: programEngineeringId,
      projectId: 'project-eng',
      sprintId: sprintPlanningId,
      assigneePersonId: personId,
      parentIssueId: null,
      title: 'Review workflow rules',
      description: 'Confirm transitions and filters',
      status: 'triage',
      priority: 'urgent',
      estimatePoints: 2,
      dueDate: '2026-03-20T00:00:00.000Z',
      rejectionReason: null,
      visibility: 'workspace',
    }),
  });
  assert.equal(createResponse.status, 201);
  const createdIssue = JSON.parse(createResponse.body ?? '{}') as Issue;
  assert.equal(createdIssue.projectId, 'project-eng');
  assert.equal(createdIssue.sprintId, sprintPlanningId);
  assert.equal(createdIssue.priority, 'urgent');

  const invalidCreateResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/issues'),
    requestId: 'req-issue-create-invalid-project',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      programId: programEngineeringId,
      projectId: 'project-ops',
      sprintId: null,
      assigneePersonId: null,
      parentIssueId: null,
      title: 'Bad issue',
      description: 'Project from another program',
      status: 'backlog',
      priority: 'medium',
      estimatePoints: 1,
      dueDate: null,
      rejectionReason: null,
      visibility: 'workspace',
    }),
  });
  assert.equal(invalidCreateResponse.status, 400);
  assert.match(invalidCreateResponse.body ?? '', /same program as the issue/i);

  const invalidTransitionResponse = await app.handleRequest({
    method: 'PUT',
    url: new URL('http://localhost/issues/issue-backlog'),
    requestId: 'req-issue-update-invalid-transition',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      programId: programEngineeringId,
      projectId: null,
      sprintId: null,
      assigneePersonId: null,
      parentIssueId: null,
      title: 'Schedule future discovery',
      description: 'Trying to skip state transitions',
      status: 'done',
      priority: 'high',
      estimatePoints: 1,
      dueDate: null,
      rejectionReason: null,
      visibility: 'workspace',
    }),
  });
  assert.equal(invalidTransitionResponse.status, 400);
  assert.match(invalidTransitionResponse.body ?? '', /cannot move issue from backlog to done/i);

  const cancelWithoutReasonResponse = await app.handleRequest({
    method: 'PUT',
    url: new URL(`http://localhost/issues/${createdIssue.id}`),
    requestId: 'req-issue-update-cancel-no-reason',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      programId: createdIssue.programId,
      projectId: createdIssue.projectId,
      sprintId: createdIssue.sprintId,
      assigneePersonId: createdIssue.assigneePersonId,
      parentIssueId: createdIssue.parentIssueId,
      title: createdIssue.title,
      description: createdIssue.description,
      status: 'cancelled',
      priority: createdIssue.priority,
      estimatePoints: createdIssue.estimatePoints,
      dueDate: createdIssue.dueDate,
      rejectionReason: null,
      visibility: createdIssue.visibility,
    }),
  });
  assert.equal(cancelWithoutReasonResponse.status, 400);
  assert.match(cancelWithoutReasonResponse.body ?? '', /rejectionreason is required/i);

  const moveToBacklogResponse = await app.handleRequest({
    method: 'PUT',
    url: new URL(`http://localhost/issues/${createdIssue.id}`),
    requestId: 'req-issue-update-to-backlog',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      programId: createdIssue.programId,
      projectId: createdIssue.projectId,
      sprintId: createdIssue.sprintId,
      assigneePersonId: createdIssue.assigneePersonId,
      parentIssueId: createdIssue.parentIssueId,
      title: createdIssue.title,
      description: createdIssue.description,
      status: 'backlog',
      priority: createdIssue.priority,
      estimatePoints: createdIssue.estimatePoints,
      dueDate: createdIssue.dueDate,
      rejectionReason: null,
      visibility: createdIssue.visibility,
    }),
  });
  assert.equal(moveToBacklogResponse.status, 200);
  const movedIssue = JSON.parse(moveToBacklogResponse.body ?? '{}') as Issue;
  assert.equal(movedIssue.status, 'backlog');

  const getDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/issues/${createdIssue.id}`),
    requestId: 'req-issue-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(getDetailResponse.status, 200);
  const detailBody = JSON.parse(getDetailResponse.body ?? '{}') as { issue: Issue };
  assert.equal(detailBody.issue.id, createdIssue.id);
  assert.equal(detailBody.issue.status, 'backlog');
});

test('sprint routes enforce lifecycle transitions and expose sprint detail resources', async () => {
  const app = createApiApp(await createDependencies(true));

  const listResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/sprints?programId=${programEngineeringId}&status=active`),
    requestId: 'req-sprint-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(listResponse.status, 200);
  const listBody = JSON.parse(listResponse.body ?? '{}') as { items: Sprint[]; nextCursor: string | null };
  assert.deepEqual(listBody.items.map((sprint) => sprint.id), [sprintActiveId]);
  assert.equal(listBody.nextCursor, null);

  const createResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/sprints'),
    requestId: 'req-sprint-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      programId: programEngineeringId,
      name: 'Engineering Week 15',
      sprintNumber: 15,
      startsAt: '2026-04-13T00:00:00.000Z',
      endsAt: '2026-04-19T23:59:59.000Z',
      visibility: 'workspace',
    }),
  });

  assert.equal(createResponse.status, 201);
  const createdSprint = JSON.parse(createResponse.body ?? '{}') as Sprint;
  assert.equal(createdSprint.status, 'planning');

  const duplicateCreateResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/sprints'),
    requestId: 'req-sprint-create-duplicate',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      programId: programEngineeringId,
      name: 'Engineering Week 15 duplicate',
      sprintNumber: 15,
      startsAt: '2026-04-20T00:00:00.000Z',
      endsAt: '2026-04-26T23:59:59.000Z',
      visibility: 'workspace',
    }),
  });
  assert.equal(duplicateCreateResponse.status, 400);
  assert.match(duplicateCreateResponse.body ?? '', /unique within a program/i);

  const updateResponse = await app.handleRequest({
    method: 'PUT',
    url: new URL(`http://localhost/sprints/${createdSprint.id}`),
    requestId: 'req-sprint-update',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      name: 'Engineering Week 15 revised',
      sprintNumber: 12,
      startsAt: '2026-04-14T00:00:00.000Z',
      endsAt: '2026-04-20T23:59:59.000Z',
      visibility: 'private',
    }),
  });
  assert.equal(updateResponse.status, 200);
  const updatedSprint = JSON.parse(updateResponse.body ?? '{}') as Sprint;
  assert.equal(updatedSprint.name, 'Engineering Week 15 revised');
  assert.equal(updatedSprint.sprintNumber, 12);
  assert.equal(updatedSprint.visibility, 'private');

  const duplicateUpdateResponse = await app.handleRequest({
    method: 'PUT',
    url: new URL(`http://localhost/sprints/${createdSprint.id}`),
    requestId: 'req-sprint-update-duplicate',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      name: 'Engineering Week 13 duplicate',
      sprintNumber: 13,
      startsAt: '2026-04-14T00:00:00.000Z',
      endsAt: '2026-04-20T23:59:59.000Z',
      visibility: 'workspace',
    }),
  });
  assert.equal(duplicateUpdateResponse.status, 400);
  assert.match(duplicateUpdateResponse.body ?? '', /unique within a program/i);

  const activateResponse = await app.handleRequest({
    method: 'POST',
    url: new URL(`http://localhost/sprints/${createdSprint.id}/status`),
    requestId: 'req-sprint-activate',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ status: 'active' }),
  });

  assert.equal(activateResponse.status, 400);
  assert.match(activateResponse.body ?? '', /already has an active sprint/i);

  const completeExistingResponse = await app.handleRequest({
    method: 'POST',
    url: new URL(`http://localhost/sprints/${sprintPlanningId}/status`),
    requestId: 'req-planning-complete',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ status: 'completed' }),
  });
  assert.equal(completeExistingResponse.status, 200);

  const regressResponse = await app.handleRequest({
    method: 'POST',
    url: new URL(`http://localhost/sprints/${sprintPlanningId}/status`),
    requestId: 'req-planning-regress',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({ status: 'active' }),
  });
  assert.equal(regressResponse.status, 400);
  assert.match(regressResponse.body ?? '', /completed sprints cannot transition/i);

  const sprintDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/sprints/${sprintActiveId}`),
    requestId: 'req-sprint-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(sprintDetailResponse.status, 200);

  const sprintDetail = JSON.parse(sprintDetailResponse.body ?? '{}') as { sprint: Sprint; issues: Issue[]; standups: Standup[] };
  assert.equal(sprintDetail.sprint.id, sprintActiveId);
  assert.deepEqual(sprintDetail.issues.map((issue) => issue.id), ['issue-1', 'issue-2']);
  assert.deepEqual(sprintDetail.standups.map((standup) => standup.id), ['standup-1', 'standup-5', 'standup-2a', 'standup-2b']);
  assert.ok(sprintDetail.standups.every((standup) => standup.workspaceId === workspaceId));
  assert.ok(sprintDetail.standups.every((standup) => standup.deletedAt === null));
  assert.ok(sprintDetail.standups.every((standup) => standup.standupForDate >= sprintDetail.sprint.startsAt));
  assert.ok(sprintDetail.standups.every((standup) => standup.standupForDate <= sprintDetail.sprint.endsAt));

  const sprintIssuesResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/sprints/${sprintActiveId}/issues`),
    requestId: 'req-sprint-issues',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(sprintIssuesResponse.status, 200);
  const sprintIssuesBody = JSON.parse(sprintIssuesResponse.body ?? '{}') as { items: Issue[]; nextCursor: string | null };
  assert.deepEqual(sprintIssuesBody.items.map((issue) => issue.id), ['issue-1', 'issue-2']);
  assert.equal(sprintIssuesBody.nextCursor, null);

  const standupsResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/sprints/${sprintActiveId}/standups`),
    requestId: 'req-sprint-standups',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(standupsResponse.status, 200);
  const standupsBody = JSON.parse(standupsResponse.body ?? '{}') as { items: Standup[]; nextCursor: string | null };
  assert.deepEqual(standupsBody.items.map((standup) => standup.id), ['standup-1', 'standup-5', 'standup-2a', 'standup-2b']);
  assert.ok(standupsBody.items.every((standup) => standup.workspaceId === workspaceId));
  assert.ok(standupsBody.items.every((standup) => standup.deletedAt === null));
  assert.ok(standupsBody.items.every((standup) => standup.id !== 'standup-deleted'));
  assert.ok(standupsBody.items.every((standup) => standup.id !== 'standup-other-workspace'));
  assert.ok(standupsBody.items.every((standup) => standup.standupForDate >= '2026-03-30T00:00:00.000Z'));
  assert.ok(standupsBody.items.every((standup) => standup.standupForDate <= '2026-04-05T23:59:59.000Z'));
  assert.equal(standupsBody.nextCursor, null);
});

test('weekly artifact routes expose filtered lists, detail responses, writes, and approvals', async () => {
  const app = createApiApp(await createDependencies(true));

  const planListResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/weekly-plans?sprintId=${sprintActiveId}&personId=${personId}`),
    requestId: 'req-weekly-plan-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(planListResponse.status, 200);
  const planListBody = JSON.parse(planListResponse.body ?? '{}') as { items: WeeklyPlan[]; nextCursor: string | null };
  assert.deepEqual(planListBody.items.map((plan) => plan.id), ['plan-2']);
  assert.equal(planListBody.nextCursor, null);

  const planDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-plans/plan-1'),
    requestId: 'req-weekly-plan-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(planDetailResponse.status, 200);
  const planDetailBody = JSON.parse(planDetailResponse.body ?? '{}') as WeeklyPlanDetailResponse;
  assert.equal(planDetailBody.weeklyPlan.id, 'plan-1');
  assert.equal(planDetailBody.approval.state, 'pending');
  assert.deepEqual(planDetailBody.comments, []);

  const createPlanResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans'),
    requestId: 'req-weekly-plan-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      sprintId: sprintOpsId,
      personId: personId,
      plan: 'Coordinate operations planning',
      successCriteria: 'Ops work aligned',
      confidencePercent: 72,
      visibility: 'workspace',
    }),
  });
  assert.equal(createPlanResponse.status, 201);
  const createdPlan = JSON.parse(createPlanResponse.body ?? '{}') as WeeklyPlan;
  assert.equal(createdPlan.sprintId, sprintOpsId);
  assert.equal(createdPlan.personId, personId);

  const approvalResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans/plan-1/approval'),
    requestId: 'req-weekly-plan-approval',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      targetEntityId: 'person-2',
      targetEntityType: 'weekly_plan',
      action: 'approve',
      comment: 'Looks ready',
    }),
  });
  assert.equal(approvalResponse.status, 200);
  const approvalBody = JSON.parse(approvalResponse.body ?? '{}') as {
    weeklyPlan: WeeklyPlan;
    approval: WeeklyPlan['approval'];
  };
  assert.equal(approvalBody.weeklyPlan.id, 'plan-1');
  assert.equal(approvalBody.approval.state, 'approved');
  assert.equal(approvalBody.approval.lastApproved?.approverPersonId, 'person-2');

  const invalidApprovalTargetResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans/plan-1/approval'),
    requestId: 'req-weekly-plan-approval-invalid-target',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      targetEntityId: 'person-2',
      targetEntityType: 'project',
      action: 'approve',
      comment: 'Wrong target type',
    }),
  });
  assert.equal(invalidApprovalTargetResponse.status, 400);
  assert.equal(JSON.parse(invalidApprovalTargetResponse.body ?? '{}').error, 'Approval target entity type must be weekly_plan.');

  const missingApprovalTargetResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-plans/missing-plan/approval'),
    requestId: 'req-weekly-plan-approval-missing',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      targetEntityId: 'person-2',
      targetEntityType: 'weekly_plan',
      action: 'approve',
      comment: 'Missing plan',
    }),
  });
  assert.equal(missingApprovalTargetResponse.status, 404);
  assert.equal(JSON.parse(missingApprovalTargetResponse.body ?? '{}').error, 'Weekly plan not found.');

  const retroListResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/weekly-retros?sprintId=${sprintActiveId}&personId=${personId}`),
    requestId: 'req-weekly-retro-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(retroListResponse.status, 200);
  const retroListBody = JSON.parse(retroListResponse.body ?? '{}') as { items: WeeklyRetro[] };
  assert.deepEqual(retroListBody.items.map((retro) => retro.id), ['retro-seed']);

  const createRetroResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-retros'),
    requestId: 'req-weekly-retro-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      sprintId: sprintPlanningId,
      personId: personId,
      retro: 'Planning retro notes',
      visibility: 'workspace',
    }),
  });
  assert.equal(createRetroResponse.status, 201);
  const createdRetro = JSON.parse(createRetroResponse.body ?? '{}') as WeeklyRetro;
  assert.equal(createdRetro.sprintId, sprintPlanningId);

  const retroDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-retros/retro-seed'),
    requestId: 'req-weekly-retro-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(retroDetailResponse.status, 200);
  const retroDetailBody = JSON.parse(retroDetailResponse.body ?? '{}') as WeeklyRetroDetailResponse;
  assert.equal(retroDetailBody.artifact.id, 'retro-seed');
  assert.deepEqual(retroDetailBody.comments, []);

  const reviewListResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/weekly-reviews?sprintId=${sprintActiveId}&personId=${personId}`),
    requestId: 'req-weekly-review-list',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(reviewListResponse.status, 200);
  const reviewListBody = JSON.parse(reviewListResponse.body ?? '{}') as { items: WeeklyReview[] };
  assert.deepEqual(reviewListBody.items.map((review) => review.id), ['review-seed']);

  const createReviewResponse = await app.handleRequest({
    method: 'POST',
    url: new URL('http://localhost/weekly-reviews'),
    requestId: 'req-weekly-review-create',
    headers: { 'x-workspace-id': workspaceId },
    body: JSON.stringify({
      sprintId: sprintPlanningId,
      personId: personId,
      review: 'Planning review notes',
      planValidated: null,
      rating: 3,
      visibility: 'private',
    }),
  });
  assert.equal(createReviewResponse.status, 201);
  const createdReview = JSON.parse(createReviewResponse.body ?? '{}') as WeeklyReview;
  assert.equal(createdReview.rating, 3);
  assert.equal(createdReview.visibility, 'private');

  const reviewDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-reviews/review-seed'),
    requestId: 'req-weekly-review-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(reviewDetailResponse.status, 200);
  const reviewDetailBody = JSON.parse(reviewDetailResponse.body ?? '{}') as WeeklyReviewDetailResponse;
  assert.equal(reviewDetailBody.artifact.id, 'review-seed');
  assert.equal(reviewDetailBody.approval.state, 'pending');

  const standupDetailResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/sprints/${sprintActiveId}/standups/standup-2`),
    requestId: 'req-standup-detail',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(standupDetailResponse.status, 200);
  const standupDetailBody = JSON.parse(standupDetailResponse.body ?? '{}') as StandupDetailResponse;
  assert.equal(standupDetailBody.standup.id, 'standup-2');
  assert.equal(standupDetailBody.standup.sprintId, sprintActiveId);

  const missingPlanResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-plans/missing-plan'),
    requestId: 'req-weekly-plan-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingPlanResponse.status, 404);

  const missingRetroResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-retros/missing-retro'),
    requestId: 'req-weekly-retro-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingRetroResponse.status, 404);

  const missingReviewResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/weekly-reviews/missing-review'),
    requestId: 'req-weekly-review-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingReviewResponse.status, 404);

  const missingStandupResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/sprints/${sprintActiveId}/standups/missing-standup`),
    requestId: 'req-standup-missing',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(missingStandupResponse.status, 404);
});

test('people persistence remains workspace-scoped and keeps person records distinct from users', async () => {
  const { persistence } = await createDependencies(true);

  assert.equal(await persistence.countPeopleInWorkspace(workspaceId), 3);

  const allPeople = await persistence.listPeople(workspaceId, {
    cursor: null,
    limit: 10,
    search: null,
    managerPersonId: null,
    includeHidden: false,
    userId: null,
  });
  assert.deepEqual(
    allPeople.items.map((person) => person.id),
    [personId, 'person-2', 'person-3'],
  );
  assert.equal(allPeople.nextCursor, null);
  assert.equal(allPeople.totalCount, 3);

  const managedPeople = await persistence.listPeople(workspaceId, {
    cursor: null,
    limit: 10,
    search: null,
    managerPersonId: personId,
    includeHidden: false,
    userId: null,
  });
  assert.deepEqual(managedPeople.items.map((person) => person.id), ['person-2']);

  const searchedPeople = await persistence.listPeople(workspaceId, {
    cursor: null,
    limit: 10,
    search: 'engineer',
    managerPersonId: null,
    includeHidden: false,
    userId: null,
  });
  assert.deepEqual(searchedPeople.items.map((person) => person.id), ['person-2']);

  const pagedPeople = await persistence.listPeople(workspaceId, {
    cursor: null,
    limit: 2,
    search: null,
    managerPersonId: null,
    includeHidden: false,
    userId: null,
  });
  assert.deepEqual(pagedPeople.items.map((person) => person.id), [personId, 'person-2']);
  assert.equal(pagedPeople.nextCursor, '2');

  const hiddenPerson = await persistence.createPerson(workspaceId, {
    userId: null,
    email: 'hidden.person@example.com',
    fullName: 'Hidden Person',
    title: null,
    roleLabel: null,
    isDirectoryVisible: false,
    capacityHoursPerWeek: 20,
    reportsToPersonId: null,
    createdByPersonId: personId,
  });

  const visiblePeopleAfterHiddenCreate = await persistence.listPeople(workspaceId, {
    cursor: null,
    limit: 10,
    search: null,
    managerPersonId: null,
    includeHidden: false,
    userId: null,
  });
  assert.equal(visiblePeopleAfterHiddenCreate.totalCount, 3);

  const allDirectoryPeople = await persistence.listPeople(workspaceId, {
    cursor: null,
    limit: 10,
    search: null,
    managerPersonId: null,
    includeHidden: true,
    userId: null,
  });
  assert.equal(allDirectoryPeople.totalCount, 4);
  assert.equal(allDirectoryPeople.items.some((person) => person.id === hiddenPerson.id), true);

  const linkedByUser = await persistence.listPeople(workspaceId, {
    cursor: null,
    limit: 10,
    search: null,
    managerPersonId: null,
    includeHidden: true,
    userId: 'user-2',
  });
  assert.deepEqual(linkedByUser.items.map((person) => person.id), ['person-2']);

  const linkedPerson = await persistence.getPerson(workspaceId, 'person-2');
  assert.equal(linkedPerson?.userId, 'user-2');
  assert.equal(await persistence.getPerson('workspace-2', 'person-2'), null);
  assert.equal(await persistence.getPerson(workspaceId, 'person-deleted'), null);

  const created = await persistence.createPerson(workspaceId, {
    userId: null,
    email: 'new.person@example.com',
    fullName: 'New Person',
    title: 'Designer',
    roleLabel: 'IC',
    capacityHoursPerWeek: 32,
    reportsToPersonId: personId,
    createdByPersonId: personId,
  });
  assert.equal(created.workspaceId, workspaceId);
  assert.equal(created.userId, null);
  assert.equal(created.isDirectoryVisible, true);
  assert.equal(created.reportsToPersonId, personId);

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userId: null,
      email: 'BAILEY@example.com',
      fullName: 'Duplicate Email',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: null,
      createdByPersonId: null,
    }),
    /unique within a workspace/i,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userId: null,
      email: 'wrong-manager@example.com',
      fullName: 'Wrong Manager',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: 'person-other-workspace',
      createdByPersonId: null,
    }),
    /person not found for workspace/i,
  );
});

test('team directory and person routes expose workspace-scoped people resources', async () => {
  const app = createApiApp(await createDependencies(true));

  const teamResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/team?search=bailey&managerPersonId=${personId}`),
    requestId: 'req-team-directory',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(teamResponse.status, 200);
  const teamBody = JSON.parse(teamResponse.body ?? '{}') as {
    items: Person[];
    nextCursor: string | null;
    totalCount: number;
  };
  assert.deepEqual(teamBody.items.map((person) => person.id), ['person-2']);
  assert.equal(teamBody.totalCount, 1);
  assert.equal(teamBody.nextCursor, null);
  assert.ok(teamBody.items.every((person) => person.workspaceId === workspaceId));
  assert.ok(teamBody.items.every((person) => person.userId !== person.id));

  const hiddenTeamResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/team?search=hidden'),
    requestId: 'req-team-hidden',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(hiddenTeamResponse.status, 200);
  const hiddenTeamBody = JSON.parse(hiddenTeamResponse.body ?? '{}') as {
    items: Person[];
    nextCursor: string | null;
    totalCount: number;
  };
  assert.deepEqual(hiddenTeamBody.items, []);
  assert.equal(hiddenTeamBody.totalCount, 0);
  assert.equal(hiddenTeamBody.nextCursor, null);

  const personResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/people/${personId}`),
    requestId: 'req-person-detail',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(personResponse.status, 200);
  const personBody = JSON.parse(personResponse.body ?? '{}') as Person;
  assert.equal(personBody.id, personId);
  assert.equal(personBody.fullName, 'Alex Captain');

  const assignedIssuesResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/people/${personId}/issues?status=todo`),
    requestId: 'req-person-issues',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(assignedIssuesResponse.status, 200);
  const assignedIssuesBody = JSON.parse(assignedIssuesResponse.body ?? '{}') as {
    items: Issue[];
    nextCursor: string | null;
  };
  assert.deepEqual(assignedIssuesBody.items.map((issue) => issue.id), ['issue-backlog-1']);
  assert.equal(assignedIssuesBody.nextCursor, null);
  assert.ok(assignedIssuesBody.items.every((issue) => issue.assigneePersonId === personId));
  assert.ok(assignedIssuesBody.items.every((issue) => issue.workspaceId === workspaceId));

  const missingAssignedIssuesResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/people/person-other-workspace/issues'),
    requestId: 'req-person-issues-missing',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(missingAssignedIssuesResponse.status, 404);
  assert.equal(JSON.parse(missingAssignedIssuesResponse.body ?? '{}').error, 'Person not found.');

  const missingPersonResponse = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/people/person-other-workspace'),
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
