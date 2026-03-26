import test from 'node:test';
import assert from 'node:assert/strict';

import type { Issue, Person, Program, Project, Sprint, Standup } from '@ship/shared';

import { createMemoryPersistence } from './createMemoryPersistence.js';

const workspaceId = 'workspace-1';
const personId = 'person-1';
const approverPersonId = 'person-2';
const sprintId = 'sprint-1';
const programId = 'program-1';

const createProgram = (): Program => ({
  id: programId,
  workspaceId,
  name: 'Engineering',
  description: 'Platform work',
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

const projectId = 'project-1';
const otherProgramId = 'program-2';
const otherProjectId = 'project-2';
const otherSprintId = 'sprint-2';

const createSprint = (): Sprint => ({
  id: sprintId,
  workspaceId,
  programId,
  name: 'Sprint 1',
  sprintNumber: 1,
  status: 'planning',
  startsAt: '2026-03-10T00:00:00.000Z',
  endsAt: '2026-03-17T00:00:00.000Z',
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-02T00:00:00.000Z',
  updatedAt: '2026-03-02T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createOtherProgram = (): Program => ({
  ...createProgram(),
  id: otherProgramId,
  name: 'Operations',
});

const createProject = (): Project => ({
  id: projectId,
  workspaceId,
  programId,
  ownerPersonId: personId,
  name: 'Project Atlas',
  description: 'Atlas rollout',
  visibility: 'workspace',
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
  deletedAt: null,
  createdAt: '2026-03-02T00:00:00.000Z',
  updatedAt: '2026-03-02T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
  responsiblePersonId: null,
  accountablePersonId: null,
  consultedPersonIds: [],
  informedPersonIds: [],
});

const createOtherProject = (): Project => ({
  ...createProject(),
  id: otherProjectId,
  programId: otherProgramId,
  name: 'Project Beacon',
});

const createOtherSprint = (): Sprint => ({
  ...createSprint(),
  id: otherSprintId,
  programId: otherProgramId,
  name: 'Sprint 2',
});

const createPerson = (id: string, email: string, fullName: string): Person => ({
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
  createdAt: '2026-03-02T00:00:00.000Z',
  updatedAt: '2026-03-02T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const createIssue = (overrides: Partial<Issue> = {}): Issue => ({
  id: overrides.id ?? 'issue-1',
  workspaceId,
  programId: overrides.programId ?? programId,
  projectId: overrides.projectId ?? projectId,
  sprintId: overrides.sprintId ?? sprintId,
  assigneePersonId: overrides.assigneePersonId ?? personId,
  parentIssueId: overrides.parentIssueId ?? null,
  title: overrides.title ?? 'Ship dashboard refresh',
  description: overrides.description ?? 'Implement and verify the dashboard refresh.',
  status: overrides.status ?? 'backlog',
  priority: overrides.priority ?? 'medium',
  estimatePoints: overrides.estimatePoints ?? 3,
  dueDate: overrides.dueDate ?? null,
  rejectionReason: overrides.rejectionReason ?? null,
  visibility: overrides.visibility ?? 'workspace',
  deletedAt: overrides.deletedAt ?? null,
  createdAt: overrides.createdAt ?? '2026-03-02T00:00:00.000Z',
  updatedAt: overrides.updatedAt ?? '2026-03-02T00:00:00.000Z',
  createdByPersonId: overrides.createdByPersonId ?? null,
  updatedByPersonId: overrides.updatedByPersonId ?? null,
});

const createStandup = (id: string, sprintRef: string | null, standupForDate: string): Standup => ({
  id,
  workspaceId,
  personId,
  sprintId: sprintRef,
  yesterday: 'Yesterday',
  today: 'Today',
  blockers: 'None',
  standupForDate,
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-02T00:00:00.000Z',
  updatedAt: '2026-03-02T00:00:00.000Z',
  createdByPersonId: null,
  updatedByPersonId: null,
});

const seedPlanningContext = async () => {
  const persistence = createMemoryPersistence();
  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      people: [
        createPerson(personId, 'person@example.com', 'Person One'),
        createPerson(approverPersonId, 'approver@example.com', 'Approver Two'),
      ],
      programs: [createProgram()],
      sprints: [createSprint()],
    },
    weeklyArtifacts: {
      standups: [
        createStandup('standup-in-range-late', sprintId, '2026-03-12T00:00:00.000Z'),
        createStandup('standup-in-range-early', null, '2026-03-12T00:00:00.000Z'),
        createStandup('standup-explicit-outside-window', sprintId, '2026-03-20T00:00:00.000Z'),
        createStandup('standup-outside-window', null, '2026-03-25T00:00:00.000Z'),
      ],
    },
  });
  return persistence;
};

const seedIssueContext = async () => {
  const persistence = createMemoryPersistence();
  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      people: [
        createPerson(personId, 'person@example.com', 'Person One'),
        createPerson(approverPersonId, 'approver@example.com', 'Approver Two'),
      ],
      programs: [createProgram(), createOtherProgram()],
      projects: [createProject(), createOtherProject()],
      sprints: [createSprint(), createOtherSprint()],
      issues: [
        createIssue({ id: 'issue-backlog', sprintId: null, status: 'backlog', assigneePersonId: personId }),
        createIssue({ id: 'issue-triage', sprintId: null, status: 'triage', assigneePersonId: null }),
        createIssue({ id: 'issue-todo', sprintId, status: 'todo', assigneePersonId: personId }),
        createIssue({ id: 'issue-review', sprintId, status: 'in_review', assigneePersonId: approverPersonId }),
        createIssue({ id: 'issue-done', sprintId: null, status: 'done', assigneePersonId: personId }),
        createIssue({
          id: 'issue-cancelled',
          sprintId: null,
          status: 'cancelled',
          assigneePersonId: personId,
          rejectionReason: 'No longer needed',
        }),
      ],
    },
  });
  return persistence;
};

test('weekly plan approval moves to changed_since_approved after recreation and reseeding', async () => {
  const persistence = await seedPlanningContext();

  const created = await persistence.createWeeklyPlan(workspaceId, {
    sprintId,
    personId,
    plan: 'Ship the reporting UI',
    successCriteria: 'Stakeholders can export reports',
    confidencePercent: 80,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const approved = await persistence.approveWeeklyPlan(workspaceId, created.id, {
    approverPersonId,
    action: 'approve',
    comment: null,
  });

  assert.ok(approved);
  assert.equal(approved.approval.state, 'approved');
  assert.ok(approved.approval.lastApproved);

  await persistence.seedPlanningSnapshot({
    workspaceId,
    weeklyArtifacts: {
      weeklyPlans: [
        {
          ...approved,
          plan: 'Ship the reporting UI and alerting',
          approval: {
            ...approved.approval,
            state: 'changed_since_approved',
            currentVersion: approved.approval.currentVersion + 1,
            changesRequestedByPersonId: null,
            changesRequestedAt: null,
            changeRequestReason: null,
          },
        },
      ],
    },
  });

  const stored = await persistence.getWeeklyPlan(workspaceId, created.id);
  assert.ok(stored);
  assert.equal(stored.approval.state, 'changed_since_approved');
  assert.equal(stored.approval.currentVersion, approved.approval.currentVersion + 1);
  assert.equal(stored.approval.lastApproved?.approvedVersion, approved.approval.currentVersion);
});

test('weekly plan approval request requires comment and preserves current version', async () => {
  const persistence = await seedPlanningContext();

  const created = await persistence.createWeeklyPlan(workspaceId, {
    sprintId,
    personId,
    plan: 'Document follow-up actions',
    successCriteria: 'Action log is published',
    confidencePercent: 60,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  await assert.rejects(
    persistence.approveWeeklyPlan(workspaceId, created.id, {
      approverPersonId,
      action: 'request_changes',
      comment: null,
    }),
    /Comment is required when requesting changes\./,
  );

  const requested = await persistence.approveWeeklyPlan(workspaceId, created.id, {
    approverPersonId,
    action: 'request_changes',
    comment: 'Need clearer owner handoff.',
  });

  assert.ok(requested);
  assert.equal(requested.approval.state, 'changes_requested');
  assert.equal(requested.approval.currentVersion, 1);
  assert.equal(requested.approval.changeRequestReason, 'Need clearer owner handoff.');
});

test('weekly review creation validates nullable booleans and ratings', async () => {
  const persistence = await seedPlanningContext();

  await assert.rejects(
    persistence.createWeeklyReview(workspaceId, {
      sprintId,
      personId,
      review: 'Review',
      planValidated: 'yes' as unknown as boolean,
      rating: 3,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /planValidated must be null or a boolean\./,
  );

  await assert.rejects(
    persistence.createWeeklyReview(workspaceId, {
      sprintId,
      personId,
      review: 'Review',
      planValidated: true,
      rating: 6 as unknown as 1,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /rating must be null or an integer between 1 and 5\./,
  );

  const review = await persistence.createWeeklyReview(workspaceId, {
    sprintId,
    personId,
    review: 'Review',
    planValidated: null,
    rating: null,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  assert.equal(review.planValidated, null);
  assert.equal(review.rating, null);
});

test('weekly artifact lists filter by sprint and person while enforcing uniqueness', async () => {
  const persistence = await seedPlanningContext();

  const created = await persistence.createWeeklyPlan(workspaceId, {
    sprintId,
    personId,
    plan: 'Run a release rehearsal',
    successCriteria: 'No blockers remain',
    confidencePercent: 75,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const plans = await persistence.listWeeklyPlans(workspaceId, {
    cursor: null,
    limit: 10,
    sprintId,
    personId,
  });

  assert.equal(plans.length, 1);
  assert.equal(plans[0]?.id, created.id);

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: 'Duplicate plan',
      successCriteria: 'Should fail',
      confidencePercent: 70,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /Only one weekly_plan is allowed per person per sprint\./,
  );
});

test('issue listing supports backlog triage completed and my-work scopes', async () => {
  const persistence = await seedIssueContext();

  const backlog = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 20,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'backlog',
    currentPersonId: null,
    search: null,
  });
  assert.deepEqual(backlog.map((issue) => issue.id), ['issue-backlog', 'issue-triage']);

  const triage = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 20,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'triage',
    currentPersonId: null,
    search: null,
  });
  assert.deepEqual(triage.map((issue) => issue.id), ['issue-triage']);

  const completed = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 20,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'completed',
    currentPersonId: null,
    search: null,
  });
  assert.deepEqual(completed.map((issue) => issue.id), ['issue-done', 'issue-cancelled']);

  const myWork = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 20,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'my-work',
    currentPersonId: personId,
    search: null,
  });
  assert.deepEqual(myWork.map((issue) => issue.id), ['issue-backlog', 'issue-todo']);

  const backlogOnly = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 20,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: true,
    scope: 'all',
    currentPersonId: null,
    search: null,
  });
  assert.deepEqual(backlogOnly.map((issue) => issue.id), ['issue-backlog', 'issue-triage']);
});

test('issue updates enforce workflow transitions and cross-program consistency rules', async () => {
  const persistence = await seedIssueContext();

  const created = await persistence.createIssue(workspaceId, {
    programId,
    projectId,
    sprintId: null,
    assigneePersonId: personId,
    parentIssueId: null,
    title: 'Triage release notes',
    description: 'Confirm the release notes are complete.',
    status: 'triage',
    priority: 'high',
    estimatePoints: 2,
    dueDate: null,
    rejectionReason: null,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  await assert.rejects(
    persistence.updateIssue(workspaceId, created.id, {
      ...created,
      status: 'in_progress',
      rejectionReason: null,
      actorPersonId: personId,
    }),
    /Cannot move issue from triage to in_progress\./,
  );

  const cancelled = await persistence.updateIssue(workspaceId, created.id, {
    ...created,
    status: 'cancelled',
    rejectionReason: 'Rejected after review',
    actorPersonId: approverPersonId,
  });

  assert.ok(cancelled);
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(cancelled.rejectionReason, 'Rejected after review');
  assert.equal(cancelled.updatedByPersonId, approverPersonId);

  await assert.rejects(
    persistence.createIssue(workspaceId, {
      programId,
      projectId: otherProjectId,
      sprintId: null,
      assigneePersonId: personId,
      parentIssueId: null,
      title: 'Mismatched project',
      description: 'Should fail.',
      status: 'triage',
      priority: 'medium',
      estimatePoints: null,
      dueDate: null,
      rejectionReason: null,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /Issue project must belong to the same program as the issue\./,
  );

  await assert.rejects(
    persistence.createIssue(workspaceId, {
      programId,
      projectId,
      sprintId: otherSprintId,
      assigneePersonId: personId,
      parentIssueId: null,
      title: 'Mismatched sprint',
      description: 'Should fail.',
      status: 'triage',
      priority: 'medium',
      estimatePoints: null,
      dueDate: null,
      rejectionReason: null,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /Issue sprint must belong to the same program as the issue\./,
  );

  await assert.rejects(
    persistence.createIssue(workspaceId, {
      programId,
      projectId,
      sprintId: null,
      assigneePersonId: personId,
      parentIssueId: 'issue-review',
      title: 'Parent mismatch',
      description: 'Should fail.',
      status: 'triage',
      priority: 'medium',
      estimatePoints: null,
      dueDate: null,
      rejectionReason: null,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /Parent issue must belong to the same project as the issue when both are assigned to projects\./,
  );
});

test('standup reads stay within the sprint window and sort deterministically', async () => {
  const persistence = await seedPlanningContext();

  const standups = await persistence.listStandupsForSprint(workspaceId, sprintId);

  assert.deepEqual(
    standups.map((standup) => standup.id),
    ['standup-explicit-outside-window', 'standup-in-range-early', 'standup-in-range-late'],
  );
});
