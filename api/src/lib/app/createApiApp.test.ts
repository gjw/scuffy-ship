import test from 'node:test';
import assert from 'node:assert/strict';

import type { Issue, Person, Program, Sprint, Standup, WeeklyPlan } from '@ship/shared';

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
const managerPersonId = 'person-manager';

const createPerson = (
  id: string,
  overrides: Partial<Person> & Pick<Person, 'email' | 'fullName'>,
): Person => ({
  id,
  workspaceId,
  userId: overrides.userId ?? null,
  email: overrides.email,
  fullName: overrides.fullName,
  title: overrides.title ?? null,
  roleLabel: overrides.roleLabel ?? null,
  capacityHoursPerWeek: overrides.capacityHoursPerWeek ?? 40,
  reportsToPersonId: overrides.reportsToPersonId ?? null,
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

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

const createIssue = (id: string, sprintId: string | null, assigneePersonId: string | null, title: string): Issue => ({
  id,
  workspaceId,
  programId: sprintId === sprintOpsId ? programOperationsId : programEngineeringId,
  projectId: null,
  sprintId,
  assigneePersonId,
  parentIssueId: null,
  title,
  description: `${title} details`,
  status: sprintId === null ? 'backlog' : 'todo',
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

const createDependencies = async (isHealthy: boolean): Promise<ApiAppDependencies> => {
  const persistence = createMemoryPersistence();
  await persistence.seedPlanningSnapshot({
    workspaceId,
    people: [
      createPerson(managerPersonId, {
        email: 'avery@example.com',
        fullName: 'Avery Manager',
        title: 'Director',
        roleLabel: 'Leadership',
        capacityHoursPerWeek: 35,
      }),
      createPerson(personId, {
        email: 'jules@example.com',
        fullName: 'Jules Builder',
        userId: 'user-1',
        title: 'Staff Engineer',
        roleLabel: 'Engineering',
        reportsToPersonId: managerPersonId,
      }),
      createPerson('person-2', {
        email: 'sam@example.com',
        fullName: 'Sam Ops',
        title: 'Ops Lead',
        roleLabel: 'Operations',
      }),
    ],
    programs: [
      createBaseProgram(programEngineeringId, 'Engineering'),
      createBaseProgram(programOperationsId, 'Operations'),
    ],
    sprints: [
      createBaseSprint({
        id: sprintPlanningId,
        programId: programEngineeringId,
        name: 'Engineering Week 14',
        sprintNumber: 14,
        status: 'planning',
        startsAt: '2026-04-06T00:00:00.000Z',
        endsAt: '2026-04-12T23:59:59.000Z',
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
      createIssue('issue-4', null, personId, 'Plan next iteration'),
    ],
    weeklyPlans: [
      createWeeklyPlan('plan-1', sprintPlanningId),
      createWeeklyPlan('plan-2', sprintActiveId),
    ],
    standups: [
      createStandup('standup-1', sprintActiveId, '2026-03-31T00:00:00.000Z'),
      createStandup('standup-2', sprintActiveId, '2026-04-03T00:00:00.000Z'),
      createStandup('standup-3', sprintActiveId, '2026-04-09T00:00:00.000Z'),
      createStandup('standup-4', sprintOpsId, '2026-04-01T00:00:00.000Z'),
    ],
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
    { module: 'health', method: 'GET', path: '/health' },
    { module: 'people', method: 'GET', path: '/team' },
    { module: 'people', method: 'GET', path: '/people/:personId/issues' },
    { module: 'issues', method: 'GET', path: '/issues' },
    { module: 'programs', method: 'GET', path: '/programs' },
    { module: 'sprints', method: 'GET', path: '/sprints' },
    { module: 'sprints', method: 'POST', path: '/sprints' },
    { module: 'sprints', method: 'GET', path: '/sprints/:sprintId' },
    { module: 'sprints', method: 'PUT', path: '/sprints/:sprintId' },
    { module: 'sprints', method: 'POST', path: '/sprints/:sprintId/status' },
    { module: 'sprints', method: 'GET', path: '/sprints/:sprintId/issues' },
    { module: 'sprints', method: 'GET', path: '/sprints/:sprintId/standups' },
    { module: 'my-week', method: 'GET', path: '/my-week' },
    { module: 'notifications', method: 'GET', path: '/notifications' },
  ]);
  assert.equal(app.modules.length, 6);
  assert.equal(app.routes.length, 14);
});

test('health route reports dependency presence and ok status when persistence is healthy', async () => {
  const app = createApiApp(await createDependencies(true));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health-ok',
    headers: {},
  });

  assert.equal(response.status, 200);
  const body = JSON.parse(response.body ?? '{}') as { status: string; dependencies: Array<{ kind: string; present: boolean }> };
  assert.equal(body.status, 'ok');
  assert.deepEqual(body.dependencies, [
    { kind: 'memory', present: true },
    { kind: 'memory', present: true },
    { kind: 'placeholder', present: true },
  ]);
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
  const body = JSON.parse(response.body ?? '{}') as { status: string };
  assert.equal(body.status, 'degraded');
});

test('team directory lists workspace people and supports manager filtering', async () => {
  const app = createApiApp(await createDependencies(true));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/team?managerPersonId=${managerPersonId}&search=jules`),
    requestId: 'req-team',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(response.status, 200);
  const body = JSON.parse(response.body ?? '{}') as { items: Person[]; nextCursor: string | null };
  assert.equal(body.nextCursor, null);
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0]?.id, personId);
  assert.equal(body.items[0]?.userId, 'user-1');
  assert.equal(body.items[0]?.reportsToPersonId, managerPersonId);
});

test('person issue view returns only assigned issues and supports backlog filters', async () => {
  const app = createApiApp(await createDependencies(true));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/people/${personId}/issues?backlogOnly=true`),
    requestId: 'req-person-issues',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(response.status, 200);
  const body = JSON.parse(response.body ?? '{}') as { items: Issue[] };
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0]?.id, 'issue-4');
  assert.equal(body.items[0]?.assigneePersonId, personId);
});

test('person issue view returns 404 for people outside the workspace', async () => {
  const app = createApiApp(await createDependencies(true));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/people/unknown/issues'),
    requestId: 'req-person-issues-missing',
    headers: { 'x-workspace-id': workspaceId },
  });

  assert.equal(response.status, 404);
  assert.match(response.body ?? '', /person not found/i);
});

test('sprint routes enforce lifecycle transitions and expose sprint detail resources', async () => {
  const app = createApiApp(await createDependencies(true));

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

  const sprintDetail = JSON.parse(sprintDetailResponse.body ?? '{}') as { sprint: Sprint; issues: Issue[] };
  assert.equal(sprintDetail.sprint.id, sprintActiveId);
  assert.equal(sprintDetail.issues.length, 2);

  const standupsResponse = await app.handleRequest({
    method: 'GET',
    url: new URL(`http://localhost/sprints/${sprintActiveId}/standups`),
    requestId: 'req-sprint-standups',
    headers: { 'x-workspace-id': workspaceId },
  });
  assert.equal(standupsResponse.status, 200);
  const standupsBody = JSON.parse(standupsResponse.body ?? '{}') as { items: Standup[] };
  assert.equal(standupsBody.items.length, 3);
  assert.ok(standupsBody.items.every((standup) => standup.standupForDate <= '2026-04-05T23:59:59.000Z'));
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
  assert.equal(body.active[0]?.assignedIssues.length, 1);
  assert.equal(body.active[0]?.standups.length, 2);
  assert.equal(body.planning[0]?.weeklyPlan?.id, 'plan-1');
});
