import test from 'node:test';
import assert from 'node:assert/strict';

import type { ActivityEntry, AuditEntry, Comment, Issue, Person, Program, Project, Sprint, Standup } from '@ship/shared';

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
  name: 'Project Borealis',
});

const createOtherSprint = (): Sprint => ({
  ...createSprint(),
  id: otherSprintId,
  programId: otherProgramId,
  name: 'Sprint 2',
  sprintNumber: 2,
});

const createPerson = (id: string, email: string, fullName: string, overrides: Partial<Person> = {}): Person => {
  const person: Person = {
    id,
    workspaceId,
    userAccount: null,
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
    ...overrides,
  };

  if (person.userId !== null && person.userAccount === null) {
    return {
      ...person,
      userAccount: { userId: person.userId },
    };
  }

  return person;
};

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

const createCommentBody = (text: string): Comment['body'] => text;

const createActivityEntry = (overrides: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: `activity-${Math.random().toString(36).slice(2)}`,
  workspaceId,
  actorPersonId: personId,
  entityType: 'issue',
  entityId: 'issue-activity-1',
  action: 'created',
  summary: 'Issue activity',
  metadata: { source: 'test' },
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-05T00:00:00.000Z',
  updatedAt: '2026-03-05T00:00:00.000Z',
  ...overrides,
});

const createAuditEntry = (overrides: Partial<AuditEntry> = {}): AuditEntry => ({
  id: `audit-${Math.random().toString(36).slice(2)}`,
  workspaceId,
  actorPersonId: personId,
  entityType: 'issue',
  entityId: 'issue-activity-1',
  changeType: 'updated',
  fieldChanges: { status: 'done' },
  visibility: 'workspace',
  deletedAt: null,
  createdAt: '2026-03-05T00:00:00.000Z',
  updatedAt: '2026-03-05T00:00:00.000Z',
  ...overrides,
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
      sprints: [createSprint(), { ...createSprint(), id: otherSprintId, name: 'Sprint 2', sprintNumber: 2 }],
    },
    weeklyArtifacts: {
      standups: [
        createStandup('standup-in-range-late', sprintId, '2026-03-12T00:00:00.000Z'),
        createStandup('standup-in-range-early', null, '2026-03-12T00:00:00.000Z'),
        {
          ...createStandup('standup-in-other-workspace', sprintId, '2026-03-11T00:00:00.000Z'),
          workspaceId: 'workspace-2',
        },
        {
          ...createStandup('standup-deleted', sprintId, '2026-03-11T00:00:00.000Z'),
          deletedAt: '2026-03-13T00:00:00.000Z',
        },
        createStandup('standup-explicit-outside-window', sprintId, '2026-03-20T00:00:00.000Z'),
        createStandup('standup-outside-window', null, '2026-03-25T00:00:00.000Z'),
      ],
    },
  });
  return persistence;
};

test('memory persistence exposes stable health metadata', async () => {
  const persistence = createMemoryPersistence();

  assert.equal(persistence.kind, 'memory');
  assert.match(persistence.description, /in-memory/i);
  assert.equal(await persistence.isHealthy(), true);
  await assert.doesNotReject(() => persistence.getHealthStatus());

  const health = await persistence.getHealthStatus();

  assert.equal(health.ok, true);
  assert.equal(health.adapter.kind, persistence.kind);
  assert.equal(health.adapter.description, persistence.description);
  assert.deepEqual(health.adapter, {
    kind: 'memory',
    description: 'In-memory auth/session/workspace/planning persistence for app integration.',
  });
});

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
          successCriteria: 'Ship the reporting UI and alerting',
          approval: {
            ...approved.approval,
            state: 'approved',
            currentVersion: approved.approval.currentVersion,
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
  assert.equal(stored.plan, 'Ship the reporting UI and alerting');
  assert.equal(stored.approval.state, 'changed_since_approved');
  assert.equal(stored.approval.currentVersion, 2);
  assert.equal(stored.approval.lastApproved?.approvedVersion, 1);
});

test('weekly plan creation and approval enforce lifecycle invariants', async () => {
  const persistence = await seedPlanningContext();

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: '   ',
      successCriteria: 'Stakeholders can export reports',
      confidencePercent: 80,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /plan is required/i,
  );

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: 'Ship the reporting UI',
      successCriteria: '   ',
      confidencePercent: 80,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /successCriteria is required/i,
  );

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: 'Ship the reporting UI',
      successCriteria: 'Stakeholders can export reports',
      confidencePercent: -1,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /confidencePercent must be an integer between 0 and 100/i,
  );

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: 'Ship the reporting UI',
      successCriteria: 'Stakeholders can export reports',
      confidencePercent: 50.5,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /confidencePercent must be an integer between 0 and 100/i,
  );

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: 'Ship the reporting UI',
      successCriteria: 'Stakeholders can export reports',
      confidencePercent: 101,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /confidencePercent must be an integer between 0 and 100/i,
  );

  const created = await persistence.createWeeklyPlan(workspaceId, {
    sprintId,
    personId,
    plan: 'Ship the reporting UI',
    successCriteria: 'Stakeholders can export reports',
    confidencePercent: 80,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const listed = await persistence.listWeeklyPlans(workspaceId, { sprintId, personId });
  assert.deepEqual(listed.map((plan) => plan.id), [created.id]);

  const fetched = await persistence.getWeeklyPlan(workspaceId, created.id);
  assert.ok(fetched);
  assert.equal(fetched.id, created.id);
  assert.equal(fetched.approval.state, 'pending');
  assert.equal(fetched.approval.currentVersion, 1);
  assert.equal(fetched.approval.lastApproved, null);
  assert.equal(fetched.approval.changesRequestedByPersonId, null);

  const otherPersonPlan = await persistence.createWeeklyPlan(workspaceId, {
    sprintId,
    personId: approverPersonId,
    plan: 'Own the stakeholder review',
    successCriteria: 'Stakeholders sign off on launch readiness',
    confidencePercent: 65,
    visibility: 'private',
    actorPersonId: approverPersonId,
  });

  const listedForSprint = await persistence.listWeeklyPlans(workspaceId, { sprintId, personId: null });
  assert.deepEqual(listedForSprint.map((plan) => plan.id), [created.id, otherPersonPlan.id]);

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: 'Duplicate plan',
      successCriteria: 'Duplicate success criteria',
      confidencePercent: 75,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /only one weekly plan is allowed per person per sprint/i,
  );

  const approved = await persistence.approveWeeklyPlan(workspaceId, created.id, {
    approverPersonId,
    action: 'approve',
    comment: null,
  });

  assert.ok(approved);
  assert.equal(approved.approval.state, 'approved');
  assert.equal(approved.approval.currentVersion, 1);
  assert.equal(approved.approval.lastApproved?.approvedVersion, 1);
  assert.equal(approved.approval.lastApproved?.approverPersonId, approverPersonId);
  assert.equal(approved.approval.changesRequestedByPersonId, null);
  assert.equal(approved.approval.changeRequestReason, null);

  const listedAfterApproval = await persistence.listWeeklyPlans(workspaceId, { sprintId, personId });
  assert.equal(listedAfterApproval.length, 1);
  assert.equal(listedAfterApproval[0]?.approval.state, 'approved');
  assert.equal(listedAfterApproval[0]?.approval.lastApproved?.approvedVersion, 1);

  const fetchedAfterApproval = await persistence.getWeeklyPlan(workspaceId, created.id);
  assert.ok(fetchedAfterApproval);
  assert.equal(fetchedAfterApproval.approval.state, 'approved');
  assert.equal(fetchedAfterApproval.approval.lastApproved?.approvedVersion, 1);

  await assert.rejects(
    persistence.approveWeeklyPlan(workspaceId, created.id, {
      approverPersonId,
      action: 'request_changes',
      comment: null,
    }),
    /comment is required/i,
  );

  const requested = await persistence.approveWeeklyPlan(workspaceId, created.id, {
    approverPersonId,
    action: 'request_changes',
    comment: 'Please add rollback steps.',
  });

  assert.ok(requested);
  assert.equal(requested.approval.state, 'changes_requested');
  assert.equal(requested.approval.currentVersion, 1);
  assert.equal(requested.approval.lastApproved?.approvedVersion, 1);
  assert.equal(requested.approval.lastApproved?.approverPersonId, approverPersonId);
  assert.equal(requested.approval.changesRequestedByPersonId, approverPersonId);
  assert.equal(requested.approval.changeRequestReason, 'Please add rollback steps.');

  const listedAfterRequestChanges = await persistence.listWeeklyPlans(workspaceId, { sprintId, personId });
  assert.equal(listedAfterRequestChanges.length, 1);
  assert.equal(listedAfterRequestChanges[0]?.approval.state, 'changes_requested');
  assert.equal(listedAfterRequestChanges[0]?.approval.lastApproved?.approvedVersion, 1);
  assert.equal(listedAfterRequestChanges[0]?.approval.changeRequestReason, 'Please add rollback steps.');

  const fetchedAfterRequestChanges = await persistence.getWeeklyPlan(workspaceId, created.id);
  assert.ok(fetchedAfterRequestChanges);
  assert.equal(fetchedAfterRequestChanges.approval.state, 'changes_requested');
  assert.equal(fetchedAfterRequestChanges.approval.currentVersion, 1);
  assert.equal(fetchedAfterRequestChanges.approval.lastApproved?.approvedVersion, 1);
  assert.equal(fetchedAfterRequestChanges.approval.changeRequestReason, 'Please add rollback steps.');

  const missingPlan = await persistence.getWeeklyPlan(workspaceId, 'weekly_plan_missing');
  assert.equal(missingPlan, null);

  const missingApproval = await persistence.approveWeeklyPlan(workspaceId, 'weekly_plan_missing', {
    approverPersonId,
    action: 'approve',
    comment: null,
  });
  assert.equal(missingApproval, null);
});

test('weekly review creation validates nullable booleans, integer rating bounds, and required review content', async () => {
  const persistence = await seedPlanningContext();

  const nullReview = await persistence.createWeeklyReview(workspaceId, {
    sprintId,
    personId,
    review: 'Delivered the core reporting flow.',
    planValidated: null,
    rating: null,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  assert.equal(nullReview.planValidated, null);
  assert.equal(nullReview.rating, null);

  const boundedReview = await persistence.createWeeklyReview(workspaceId, {
    sprintId,
    personId: approverPersonId,
    review: 'All milestones completed and documented.',
    planValidated: false,
    rating: 5,
    visibility: 'workspace',
    actorPersonId: approverPersonId,
  });

  assert.equal(boundedReview.planValidated, false);
  assert.equal(boundedReview.rating, 5);

  await assert.rejects(
    persistence.createWeeklyReview(workspaceId, {
      sprintId,
      personId: approverPersonId,
      review: 'Invalid rating should fail',
      planValidated: true,
      rating: 6 as unknown as 1,
      visibility: 'workspace',
      actorPersonId: approverPersonId,
    }),
    /rating must be null or an integer between 1 and 5/i,
  );

  await assert.rejects(
    persistence.createWeeklyReview(workspaceId, {
      sprintId,
      personId,
      review: 'Non-integer rating should fail',
      planValidated: true,
      rating: 3.5 as unknown as 1,
      visibility: 'workspace',
      actorPersonId: approverPersonId,
    }),
    /rating must be null or an integer between 1 and 5/i,
  );

  await assert.rejects(
    persistence.createWeeklyReview(workspaceId, {
      sprintId,
      personId,
      review: 'Invalid boolean should fail',
      planValidated: 'yes' as unknown as boolean,
      rating: 3,
      visibility: 'workspace',
      actorPersonId: approverPersonId,
    }),
    /planValidated must be null or a boolean/i,
  );

  await assert.rejects(
    persistence.createWeeklyReview(workspaceId, {
      sprintId,
      personId,
      review: '   ',
      planValidated: true,
      rating: 3,
      visibility: 'workspace',
      actorPersonId: approverPersonId,
    }),
    /review is required/i,
  );
});

test('weekly retro and review lists, detail reads, and approvals enforce lifecycle invariants', async () => {
  const persistence = await seedPlanningContext();

  const retro = await persistence.createWeeklyRetro(workspaceId, {
    sprintId,
    personId,
    retro: 'We coordinated well with design.',
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const review = await persistence.createWeeklyReview(workspaceId, {
    sprintId,
    personId,
    review: 'Delivered the core reporting flow.',
    planValidated: true,
    rating: 4,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const fetchedRetro = await persistence.getWeeklyRetro(workspaceId, retro.id);
  const fetchedReview = await persistence.getWeeklyReview(workspaceId, review.id);
  const fetchedRetroDetail = await persistence.getWeeklyRetroDetail(workspaceId, retro.id);
  const fetchedReviewDetail = await persistence.getWeeklyReviewDetail(workspaceId, review.id);

  assert.ok(fetchedRetro);
  assert.equal(fetchedRetro.id, retro.id);
  assert.equal(fetchedRetro.approval.state, 'pending');
  assert.equal(fetchedRetro.approval.currentVersion, 1);
  assert.ok(fetchedReview);
  assert.equal(fetchedReview.id, review.id);
  assert.equal(fetchedReview.approval.state, 'pending');
  assert.equal(fetchedReview.approval.currentVersion, 1);
  assert.deepEqual(fetchedRetroDetail, {
    artifact: fetchedRetro,
    approval: fetchedRetro.approval,
    comments: [],
  });
  assert.deepEqual(fetchedReviewDetail, {
    artifact: fetchedReview,
    approval: fetchedReview.approval,
    comments: [],
  });

  await assert.rejects(
    persistence.createWeeklyRetro(workspaceId, {
      sprintId,
      personId,
      retro: 'Duplicate retro',
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /only one weekly retro is allowed per person per sprint/i,
  );

  await assert.rejects(
    persistence.createWeeklyReview(workspaceId, {
      sprintId,
      personId,
      review: 'Duplicate review',
      planValidated: false,
      rating: 2,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /only one weekly review is allowed per person per sprint/i,
  );

  const otherSprintRetro = await persistence.createWeeklyRetro(workspaceId, {
    sprintId: otherSprintId,
    personId,
    retro: 'Follow-up retro for the next sprint.',
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const otherSprintReview = await persistence.createWeeklyReview(workspaceId, {
    sprintId: otherSprintId,
    personId,
    review: 'Follow-up review for the next sprint.',
    planValidated: false,
    rating: 3,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const otherPersonRetro = await persistence.createWeeklyRetro(workspaceId, {
    sprintId,
    personId: approverPersonId,
    retro: 'Approver retro entry.',
    visibility: 'workspace',
    actorPersonId: approverPersonId,
  });

  const otherPersonReview = await persistence.createWeeklyReview(workspaceId, {
    sprintId,
    personId: approverPersonId,
    review: 'Approver review entry.',
    planValidated: true,
    rating: 5,
    visibility: 'workspace',
    actorPersonId: approverPersonId,
  });

  const listedRetros = await persistence.listWeeklyRetros(workspaceId, { sprintId, personId });
  const listedReviews = await persistence.listWeeklyReviews(workspaceId, { sprintId, personId });
  const listedSprintRetros = await persistence.listWeeklyRetros(workspaceId, { sprintId, personId: null });
  const listedSprintReviews = await persistence.listWeeklyReviews(workspaceId, { sprintId, personId: null });
  const listedPersonRetros = await persistence.listWeeklyRetros(workspaceId, { sprintId: null, personId });
  const listedPersonReviews = await persistence.listWeeklyReviews(workspaceId, { sprintId: null, personId });

  assert.deepEqual(listedRetros.map((entry) => entry.id), [retro.id]);
  assert.deepEqual(listedReviews.map((entry) => entry.id), [review.id]);
  assert.deepEqual(listedSprintRetros.map((entry) => entry.id), [retro.id, otherPersonRetro.id]);
  assert.deepEqual(listedSprintReviews.map((entry) => entry.id), [review.id, otherPersonReview.id]);
  assert.deepEqual(listedPersonRetros.map((entry) => entry.id), [retro.id, otherSprintRetro.id]);
  assert.deepEqual(listedPersonReviews.map((entry) => entry.id), [review.id, otherSprintReview.id]);

  const listedAllRetros = await persistence.listWeeklyRetros(workspaceId, { sprintId: null, personId: null });
  const listedAllReviews = await persistence.listWeeklyReviews(workspaceId, { sprintId: null, personId: null });

  assert.deepEqual(listedAllRetros.map((entry) => entry.id), [retro.id, otherSprintRetro.id, otherPersonRetro.id]);
  assert.deepEqual(listedAllReviews.map((entry) => entry.id), [review.id, otherSprintReview.id, otherPersonReview.id]);

  const approvedRetro = await persistence.approveWeeklyRetro(workspaceId, retro.id, {
    approverPersonId,
    action: 'approve',
    comment: null,
  });
  const approvedReview = await persistence.approveWeeklyReview(workspaceId, review.id, {
    approverPersonId,
    action: 'approve',
    comment: null,
  });

  assert.ok(approvedRetro);
  assert.equal(approvedRetro.approval.state, 'approved');
  assert.equal(approvedRetro.approval.currentVersion, 1);
  assert.equal(approvedRetro.approval.lastApproved?.approverPersonId, approverPersonId);
  assert.equal(approvedRetro.approval.lastApproved?.approvedVersion, 1);
  assert.ok(approvedReview);
  assert.equal(approvedReview.approval.state, 'approved');
  assert.equal(approvedReview.approval.currentVersion, 1);
  assert.equal(approvedReview.approval.lastApproved?.approverPersonId, approverPersonId);
  assert.equal(approvedReview.approval.lastApproved?.approvedVersion, 1);

  const storedApprovedRetro = await persistence.getWeeklyRetro(workspaceId, retro.id);
  const storedApprovedReview = await persistence.getWeeklyReview(workspaceId, review.id);
  const storedApprovedRetroDetail = await persistence.getWeeklyRetroDetail(workspaceId, retro.id);
  const storedApprovedReviewDetail = await persistence.getWeeklyReviewDetail(workspaceId, review.id);

  assert.ok(storedApprovedRetro);
  assert.equal(storedApprovedRetro.approval.state, 'approved');
  assert.ok(storedApprovedReview);
  assert.equal(storedApprovedReview.approval.state, 'approved');
  assert.deepEqual(storedApprovedRetroDetail, {
    artifact: storedApprovedRetro,
    approval: storedApprovedRetro.approval,
    comments: [],
  });
  assert.deepEqual(storedApprovedReviewDetail, {
    artifact: storedApprovedReview,
    approval: storedApprovedReview.approval,
    comments: [],
  });

  await assert.rejects(
    persistence.approveWeeklyRetro(workspaceId, retro.id, {
      approverPersonId,
      action: 'request_changes',
      comment: '   ',
    }),
    /comment is required/i,
  );
  await assert.rejects(
    persistence.approveWeeklyReview(workspaceId, review.id, {
      approverPersonId,
      action: 'request_changes',
      comment: null,
    }),
    /comment is required/i,
  );

  const requestedRetro = await persistence.approveWeeklyRetro(workspaceId, retro.id, {
    approverPersonId,
    action: 'request_changes',
    comment: 'Please add more detail about coordination gaps.',
  });
  const requestedReview = await persistence.approveWeeklyReview(workspaceId, review.id, {
    approverPersonId,
    action: 'request_changes',
    comment: 'Please explain why one milestone slipped.',
  });

  assert.ok(requestedRetro);
  assert.equal(requestedRetro.approval.state, 'changes_requested');
  assert.equal(requestedRetro.approval.currentVersion, 1);
  assert.equal(requestedRetro.approval.lastApproved?.approvedVersion, 1);
  assert.equal(requestedRetro.approval.changesRequestedByPersonId, approverPersonId);
  assert.equal(requestedRetro.approval.changeRequestReason, 'Please add more detail about coordination gaps.');
  assert.ok(requestedReview);
  assert.equal(requestedReview.approval.state, 'changes_requested');
  assert.equal(requestedReview.approval.currentVersion, 1);
  assert.equal(requestedReview.approval.lastApproved?.approvedVersion, 1);
  assert.equal(requestedReview.approval.changesRequestedByPersonId, approverPersonId);
  assert.equal(requestedReview.approval.changeRequestReason, 'Please explain why one milestone slipped.');

  const storedRetro = await persistence.getWeeklyRetro(workspaceId, retro.id);
  const storedReview = await persistence.getWeeklyReview(workspaceId, review.id);
  const storedRetroDetail = await persistence.getWeeklyRetroDetail(workspaceId, retro.id);
  const storedReviewDetail = await persistence.getWeeklyReviewDetail(workspaceId, review.id);

  assert.ok(storedRetro);
  assert.equal(storedRetro.approval.state, 'changes_requested');
  assert.equal(storedRetro.approval.changeRequestReason, 'Please add more detail about coordination gaps.');
  assert.ok(storedReview);
  assert.equal(storedReview.approval.state, 'changes_requested');
  assert.equal(storedReview.approval.changeRequestReason, 'Please explain why one milestone slipped.');
  assert.deepEqual(storedRetroDetail, {
    artifact: storedRetro,
    approval: storedRetro.approval,
    comments: [],
  });
  assert.deepEqual(storedReviewDetail, {
    artifact: storedReview,
    approval: storedReview.approval,
    comments: [],
  });

  const missingRetro = await persistence.getWeeklyRetro(workspaceId, 'weekly_retro_missing');
  const missingReview = await persistence.getWeeklyReview(workspaceId, 'weekly_review_missing');
  const missingRetroDetail = await persistence.getWeeklyRetroDetail(workspaceId, 'weekly_retro_missing');
  const missingReviewDetail = await persistence.getWeeklyReviewDetail(workspaceId, 'weekly_review_missing');
  const missingRetroApproval = await persistence.approveWeeklyRetro(workspaceId, 'weekly_retro_missing', {
    approverPersonId,
    action: 'approve',
    comment: null,
  });
  const missingReviewApproval = await persistence.approveWeeklyReview(workspaceId, 'weekly_review_missing', {
    approverPersonId,
    action: 'approve',
    comment: null,
  });

  assert.equal(missingRetro, null);
  assert.equal(missingReview, null);
  assert.equal(missingRetroDetail, null);
  assert.equal(missingReviewDetail, null);
  assert.equal(missingRetroApproval, null);
  assert.equal(missingReviewApproval, null);
});

test('seed planning snapshot seeds planning-core independently from weekly artifacts', async () => {
  const persistence = createMemoryPersistence();
  const seededProgram = createProgram();
  const seededSprint = createSprint();
  const seededPerson = createPerson(personId, 'person@example.com', 'Person One');
  const seededIssue = {
    id: 'issue-seeded-core',
    workspaceId,
    programId,
    projectId: null,
    sprintId,
    assigneePersonId: seededPerson.id,
    parentIssueId: null,
    title: 'Seeded issue',
    description: 'Imported planning core issue',
    status: 'todo',
    priority: 'medium',
    estimatePoints: 2,
    dueDate: null,
    tags: [],
    order: 1,
    cancellationReason: null,
    rejectionReason: null,
    visibility: 'workspace',
    deletedAt: null,
    createdAt: '2026-03-03T00:00:00.000Z',
    updatedAt: '2026-03-03T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;

  await persistence.seedPlanningSnapshot({
    workspaceId,
    modules: {
      core: {
        kind: 'planning-core',
        data: {
          people: [seededPerson],
          programs: [seededProgram],
          sprints: [seededSprint],
          issues: [seededIssue],
        },
      },
    },
  });

  const listedPeople = await persistence.listPeople(workspaceId, {
    search: null,
    managerPersonId: null,
    includeHidden: true,
    userAccountId: null,
    accountLinkStatus: null,
    limit: 50,
    cursor: null,
  });
  const listedSprints = await persistence.listSprints(workspaceId, {
    programId: null,
    status: null,
    limit: 50,
    cursor: null,
  });
  const listedIssues = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 50,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'all',
    currentPersonId: null,
    search: null,
  });
  const listedStandups = await persistence.listStandupsForSprint(workspaceId, sprintId);

  assert.deepEqual(listedPeople.map((person) => person.id), [seededPerson.id]);
  assert.deepEqual(listedSprints.map((sprint) => sprint.id), [seededSprint.id]);
  assert.deepEqual(listedIssues.map((issue) => issue.id), [seededIssue.id]);
  assert.equal(listedStandups.length, 0);
});

test('seed planning snapshot seeds weekly artifacts independently from planning core', async () => {
  const persistence = createMemoryPersistence();
  const seededStandup = createStandup('standup-seeded', sprintId, '2026-03-11T00:00:00.000Z');
  const seededPlan = {
    id: 'plan-seeded',
    workspaceId,
    personId,
    sprintId,
    plan: 'Imported weekly plan',
    successCriteria: 'Imported weekly goal',
    confidencePercent: 70,
    visibility: 'workspace',
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-10T00:00:00.000Z',
    updatedAt: '2026-03-10T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;
  const seededRetro = {
    id: 'retro-seeded',
    workspaceId,
    personId,
    sprintId,
    retro: 'Imported weekly retro',
    visibility: 'workspace',
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-11T00:00:00.000Z',
    updatedAt: '2026-03-11T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;
  const seededReview = {
    id: 'review-seeded',
    workspaceId,
    personId,
    sprintId,
    review: 'Imported weekly review',
    planValidated: null,
    rating: 5,
    visibility: 'workspace',
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-12T00:00:00.000Z',
    updatedAt: '2026-03-12T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;

  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      people: [createPerson(personId, 'person@example.com', 'Person One')],
      programs: [createProgram()],
      sprints: [createSprint()],
    },
    modules: {
      weeklyArtifacts: {
        kind: 'weekly-artifacts',
        data: {
          standups: [seededStandup],
          weeklyPlans: [seededPlan],
          weeklyRetros: [seededRetro],
          weeklyReviews: [seededReview],
        },
      },
    },
  });

  const listedPeople = await persistence.listPeople(workspaceId, {
    search: null,
    managerPersonId: null,
    includeHidden: true,
    userAccountId: null,
    accountLinkStatus: null,
    limit: 50,
    cursor: null,
  });
  const listedSprints = await persistence.listSprints(workspaceId, {
    programId: null,
    status: null,
    limit: 50,
    cursor: null,
  });
  const listedIssues = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 50,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'all',
    currentPersonId: null,
    search: null,
  });
  const listedStandups = await persistence.listStandupsForSprint(workspaceId, sprintId);
  const listedPlans = await persistence.listWeeklyPlans(workspaceId, { sprintId, personId });
  const listedRetros = await persistence.listWeeklyRetros(workspaceId, { sprintId, personId });
  const listedReviews = await persistence.listWeeklyReviews(workspaceId, { sprintId, personId });

  assert.equal(listedPeople.length, 0);
  assert.equal(listedSprints.length, 0);
  assert.equal(listedIssues.length, 0);
  assert.deepEqual(listedStandups.map((standup) => standup.id), [seededStandup.id]);
  assert.deepEqual(listedPlans.map((plan) => plan.id), [seededPlan.id]);
  assert.deepEqual(listedRetros.map((retro) => retro.id), [seededRetro.id]);
  assert.deepEqual(listedReviews.map((review) => review.id), [seededReview.id]);
});

test('seed planning snapshot normalizes approved weekly plan reseeds from last approved snapshot', async () => {
  const persistence = createMemoryPersistence();
  const approvedWeeklyPlan = {
    id: 'plan-approved-seeded',
    workspaceId,
    personId,
    sprintId,
    plan: 'Approved weekly plan baseline',
    successCriteria: 'Imported weekly goal',
    confidencePercent: 85,
    visibility: 'workspace',
    approval: {
      state: 'approved',
      currentVersion: 1,
      lastApproved: {
        approvedAt: '2026-03-10T12:00:00.000Z',
        approverPersonId,
        approvedVersion: 1,
      },
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-10T00:00:00.000Z',
    updatedAt: '2026-03-10T12:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: approverPersonId,
  } as const;

  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      people: [createPerson(personId, 'person@example.com', 'Person One')],
      programs: [createProgram()],
      sprints: [createSprint()],
    },
    weeklyArtifacts: {
      weeklyPlans: [approvedWeeklyPlan],
    },
  });

  const reseededWeeklyPlan = {
    ...approvedWeeklyPlan,
    plan: 'Expanded imported weekly plan',
    updatedAt: '2026-03-10T12:00:00.000Z',
    updatedByPersonId: approverPersonId,
  } as const;

  await persistence.seedPlanningSnapshot({
    workspaceId,
    weeklyArtifacts: {
      weeklyPlans: [reseededWeeklyPlan],
    },
  });

  const stored = await persistence.getWeeklyPlan(workspaceId, approvedWeeklyPlan.id);
  assert.ok(stored);
  assert.equal(stored.plan, 'Expanded imported weekly plan');
  assert.equal(stored.approval.state, 'changed_since_approved');
  assert.equal(stored.approval.currentVersion, 2);
  assert.deepEqual(stored.approval.lastApproved, approvedWeeklyPlan.approval.lastApproved);

  await persistence.seedPlanningSnapshot({
    workspaceId,
    weeklyArtifacts: {
      weeklyPlans: [approvedWeeklyPlan],
    },
  });

  const restoredApprovedSnapshot = await persistence.getWeeklyPlan(workspaceId, approvedWeeklyPlan.id);
  assert.ok(restoredApprovedSnapshot);
  assert.equal(restoredApprovedSnapshot.approval.state, 'approved');
  assert.equal(restoredApprovedSnapshot.approval.currentVersion, 1);
  assert.deepEqual(restoredApprovedSnapshot.approval.lastApproved, approvedWeeklyPlan.approval.lastApproved);

  const listedPlans = await persistence.listWeeklyPlans(workspaceId, { sprintId, personId });
  assert.deepEqual(listedPlans.map((plan) => plan.id), [approvedWeeklyPlan.id]);

  await assert.rejects(
    persistence.createWeeklyPlan(workspaceId, {
      sprintId,
      personId,
      plan: 'Another plan',
      successCriteria: 'Another goal',
      confidencePercent: 60,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /Only one weekly plan is allowed per person per sprint/i,
  );
});

test('seed planning snapshot preserves weekly artifacts across legacy and modular additive reseeds', async () => {
  const persistence = createMemoryPersistence();
  const seededPerson = createPerson(personId, 'person@example.com', 'Person One');
  const seededStandup = createStandup('standup-seeded-additive', sprintId, '2026-03-11T00:00:00.000Z');
  const seededRetro = {
    id: 'retro-seeded-additive',
    workspaceId,
    personId,
    sprintId,
    retro: 'Seeded modular retro',
    visibility: 'workspace',
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-11T00:00:00.000Z',
    updatedAt: '2026-03-11T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;
  const seededReview = {
    id: 'review-seeded-additive',
    workspaceId,
    personId,
    sprintId,
    review: 'Seeded modular review',
    planValidated: true,
    rating: 4,
    visibility: 'workspace',
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-12T00:00:00.000Z',
    updatedAt: '2026-03-12T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;
  const legacyStandup = createStandup('standup-legacy-additive', sprintId, '2026-03-12T00:00:00.000Z');
  const legacyRetro = {
    id: 'retro-legacy-additive',
    workspaceId,
    personId,
    sprintId,
    retro: 'Legacy retro reseed',
    visibility: 'workspace',
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-13T00:00:00.000Z',
    updatedAt: '2026-03-13T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;
  const legacyReview = {
    id: 'review-legacy-additive',
    workspaceId,
    personId,
    sprintId,
    review: 'Legacy review reseed',
    planValidated: null,
    rating: 5,
    visibility: 'workspace',
    approval: {
      state: 'pending',
      currentVersion: 1,
      lastApproved: null,
      changesRequestedByPersonId: null,
      changesRequestedAt: null,
      changeRequestReason: null,
    },
    deletedAt: null,
    createdAt: '2026-03-14T00:00:00.000Z',
    updatedAt: '2026-03-14T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  } as const;

  await persistence.seedPlanningSnapshot({
    workspaceId,
    modules: {
      core: {
        kind: 'planning-core',
        data: {
          people: [seededPerson],
          programs: [createProgram()],
          sprints: [createSprint()],
        },
      },
      weeklyArtifacts: {
        kind: 'weekly-artifacts',
        data: {
          standups: [seededStandup],
          weeklyRetros: [seededRetro],
          weeklyReviews: [seededReview],
        },
      },
    },
  });

  await persistence.seedPlanningSnapshot({
    workspaceId,
    modules: {
      core: {
        kind: 'planning-core',
        data: {},
      },
      weeklyArtifacts: {
        kind: 'weekly-artifacts',
        data: {
          weeklyReviews: [seededReview],
        },
      },
    },
    weeklyArtifacts: {
      standups: [legacyStandup],
      weeklyRetros: [legacyRetro],
      weeklyReviews: [legacyReview],
    },
  });

  const listedStandups = await persistence.listStandupsForSprint(workspaceId, sprintId);
  const listedRetros = await persistence.listWeeklyRetros(workspaceId, { sprintId, personId });
  const listedReviews = await persistence.listWeeklyReviews(workspaceId, { sprintId, personId });

  assert.deepEqual(listedStandups.map((standup) => standup.id), [legacyStandup.id, seededStandup.id]);
  assert.deepEqual(listedRetros.map((retro) => retro.id), [legacyRetro.id, seededRetro.id]);
  assert.deepEqual(listedReviews.map((review) => review.id), [legacyReview.id, seededReview.id]);
});

test('issue persistence enforces workflow transitions, filters, and cancellation reasons', async () => {
  const persistence = await seedPlanningContext();

  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      programs: [createOtherProgram()],
      projects: [createProject(), createOtherProject()],
      sprints: [createOtherSprint()],
    },
  });

  const backlogIssue = await persistence.createIssue(workspaceId, {
    programId,
    projectId,
    sprintId: null,
    assigneePersonId: personId,
    parentIssueId: null,
    title: 'Backlog issue',
    description: 'Needs scheduling',
    status: 'backlog',
    priority: 'high',
    estimatePoints: 3,
    dueDate: null,
    rejectionReason: null,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const triageIssue = await persistence.createIssue(workspaceId, {
    programId,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    parentIssueId: null,
    title: 'Triage issue',
    description: 'Needs evaluation',
    status: 'triage',
    priority: 'medium',
    estimatePoints: null,
    dueDate: null,
    rejectionReason: null,
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const cancelledIssue = await persistence.createIssue(workspaceId, {
    programId,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    parentIssueId: null,
    title: 'Cancelled issue',
    description: 'No longer needed',
    status: 'cancelled',
    priority: 'low',
    estimatePoints: null,
    dueDate: null,
    rejectionReason: 'Superseded by another plan.',
    visibility: 'workspace',
    actorPersonId: personId,
  });

  const backlogItems = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 50,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'backlog',
    currentPersonId: personId,
    search: null,
  });
  assert.deepEqual(backlogItems.map((issue) => issue.id), [backlogIssue.id, triageIssue.id]);

  const myWorkItems = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 50,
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
  assert.deepEqual(myWorkItems.map((issue) => issue.id), [backlogIssue.id]);

  const completedItems = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 50,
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
  assert.deepEqual(completedItems.map((issue) => issue.id), [cancelledIssue.id]);

  await assert.rejects(
    persistence.createIssue(workspaceId, {
      programId,
      projectId: otherProjectId,
      sprintId: null,
      assigneePersonId: personId,
      parentIssueId: null,
      title: 'Bad project issue',
      description: 'Mismatched project',
      status: 'backlog',
      priority: 'medium',
      estimatePoints: 1,
      dueDate: null,
      rejectionReason: null,
      visibility: 'workspace',
      actorPersonId: personId,
    }),
    /same program as the issue/i,
  );

  await assert.rejects(
    persistence.updateIssue(workspaceId, triageIssue.id, {
      ...triageIssue,
      description: 'Try to jump straight to done',
      status: 'done',
      actorPersonId: personId,
    }),
    /cannot move issue from triage to done/i,
  );

  const movedToBacklog = await persistence.updateIssue(workspaceId, triageIssue.id, {
    ...triageIssue,
    description: 'Ready for backlog',
    status: 'backlog',
    actorPersonId: personId,
  });
  assert.ok(movedToBacklog);
  assert.equal(movedToBacklog.status, 'backlog');

  await assert.rejects(
    persistence.updateIssue(workspaceId, backlogIssue.id, {
      ...backlogIssue,
      description: 'Cancel without a reason',
      status: 'cancelled',
      rejectionReason: null,
      actorPersonId: personId,
    }),
    /rejectionreason is required/i,
  );
});

test('comment persistence validates parent entities, workspace scope, and soft-delete visibility', async () => {
  const persistence = await seedPlanningContext();

  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      projects: [createProject()],
      issues: [
        {
          id: 'issue-comment-1',
          workspaceId,
          programId,
          projectId,
          sprintId,
          assigneePersonId: personId,
          parentIssueId: null,
          title: 'Commentable issue',
          description: 'Has comments',
          status: 'in_progress',
          priority: 'high',
          estimatePoints: 5,
          dueDate: null,
          rejectionReason: null,
          visibility: 'workspace',
          deletedAt: null,
          createdAt: '2026-03-05T00:00:00.000Z',
          updatedAt: '2026-03-05T00:00:00.000Z',
          createdByPersonId: personId,
          updatedByPersonId: personId,
        },
        {
          id: 'issue-comment-deleted',
          workspaceId,
          programId,
          projectId,
          sprintId,
          assigneePersonId: personId,
          parentIssueId: null,
          title: 'Deleted issue',
          description: 'No longer visible',
          status: 'backlog',
          priority: 'low',
          estimatePoints: null,
          dueDate: null,
          rejectionReason: null,
          visibility: 'workspace',
          deletedAt: '2026-03-06T00:00:00.000Z',
          createdAt: '2026-03-05T00:00:00.000Z',
          updatedAt: '2026-03-06T00:00:00.000Z',
          createdByPersonId: personId,
          updatedByPersonId: personId,
        },
      ],
      sprints: [
        {
          ...createSprint(),
          id: 'sprint-comment-deleted',
          deletedAt: '2026-03-06T00:00:00.000Z',
        },
      ],
    },
    weeklyArtifacts: {
      weeklyPlans: [
        {
          id: 'weekly-plan-comment-1',
          workspaceId,
          sprintId,
          personId,
          plan: 'Deliver comments',
          successCriteria: 'Persistence works',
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
          createdAt: '2026-03-05T00:00:00.000Z',
          updatedAt: '2026-03-05T00:00:00.000Z',
          createdByPersonId: personId,
          updatedByPersonId: personId,
        },
      ],
    },
  });

  const rootComment = await persistence.createComment(workspaceId, {
    parentEntityType: 'issue',
    parentEntityId: 'issue-comment-1',
    authorPersonId: personId,
    parentCommentId: null,
    body: createCommentBody('Root comment'),
    visibility: 'workspace',
  });

  const replyComment = await persistence.createComment(workspaceId, {
    parentEntityType: 'issue',
    parentEntityId: 'issue-comment-1',
    authorPersonId: approverPersonId,
    parentCommentId: rootComment.id,
    body: createCommentBody('Reply comment'),
    visibility: 'workspace',
  });

  const listedBeforeDelete = await persistence.listComments(workspaceId, {
    cursor: null,
    limit: 50,
    entityType: 'issue',
    entityId: 'issue-comment-1',
  });
  assert.deepEqual(listedBeforeDelete.map((comment) => comment.id), [rootComment.id, replyComment.id]);

  await assert.rejects(
    persistence.createComment(workspaceId, {
      parentEntityType: 'issue',
      parentEntityId: 'issue-comment-deleted',
      authorPersonId: personId,
      parentCommentId: null,
      body: createCommentBody('Should fail'),
      visibility: 'workspace',
    }),
    /Issue not found for workspace\./,
  );

  await assert.rejects(
    persistence.listComments(workspaceId, {
      cursor: null,
      limit: 50,
      entityType: 'sprint',
      entityId: 'sprint-comment-deleted',
    }),
    /Sprint not found for workspace\./,
  );

  await assert.rejects(
    persistence.createComment(workspaceId, {
      parentEntityType: 'wiki_page',
      parentEntityId: 'wiki-1',
      authorPersonId: personId,
      parentCommentId: null,
      body: createCommentBody('Unsupported'),
      visibility: 'workspace',
    }),
    /Comments for wiki pages are not supported by memory persistence\./,
  );

  await assert.rejects(
    persistence.createComment(workspaceId, {
      parentEntityType: 'weekly_plan',
      parentEntityId: 'weekly-plan-comment-1',
      authorPersonId: personId,
      parentCommentId: rootComment.id,
      body: createCommentBody('Cross-parent reply'),
      visibility: 'workspace',
    }),
    /Parent comment must belong to the same parent entity\./,
  );

  const updatedComment = await persistence.updateComment(workspaceId, rootComment.id, {
    body: createCommentBody('Edited root comment'),
    actorPersonId: approverPersonId,
  });
  assert.equal(updatedComment?.updatedByPersonId, approverPersonId);
  assert.deepEqual(updatedComment?.body, createCommentBody('Edited root comment'));

  const deletedComment = await persistence.deleteComment(workspaceId, replyComment.id, approverPersonId);
  assert.equal(deletedComment?.deletedAt === null, false);

  const listedAfterDelete = await persistence.listComments(workspaceId, {
    cursor: null,
    limit: 50,
    entityType: 'issue',
    entityId: 'issue-comment-1',
  });
  assert.deepEqual(listedAfterDelete.map((comment) => comment.id), [rootComment.id]);

  await assert.rejects(
    persistence.createComment(workspaceId, {
      parentEntityType: 'issue',
      parentEntityId: 'issue-comment-1',
      authorPersonId: personId,
      parentCommentId: replyComment.id,
      body: createCommentBody('Reply to deleted comment'),
      visibility: 'workspace',
    }),
    /Parent comment not found for workspace\./,
  );
});

test('person directory and assigned issue reads stay workspace-scoped', async () => {
  const persistence = createMemoryPersistence();
  const linkedUser = await persistence.createUser({
    email: 'managed@example.com',
    displayName: 'Managed User',
    passwordHash: 'hash-managed',
  });
  const unresolvedUserRef = { userId: 'user-missing' } as const;
  const managedPerson = createPerson('person-managed', 'managed@example.com', 'Managed Person', {
    reportsToPersonId: personId,
    userId: linkedUser.id,
    userAccount: { userId: linkedUser.id },
  });
  const hiddenPerson = createPerson('person-hidden', 'hidden@example.com', 'Hidden Person', {
    isDirectoryVisible: false,
  });
  const unresolvedLinkedPerson = createPerson('person-unresolved', 'ghost@example.com', 'Ghost Person', {
    userAccount: unresolvedUserRef,
  });
  const otherWorkspacePerson = {
    ...createPerson('person-other-workspace', 'other@example.com', 'Other Workspace Person'),
    workspaceId: 'workspace-2',
  } satisfies Person;
  const visibleIssue: Issue = {
    id: 'issue-visible',
    workspaceId,
    programId,
    projectId,
    sprintId: null,
    assigneePersonId: personId,
    parentIssueId: null,
    title: 'Visible issue',
    description: 'Assigned to workspace person',
    status: 'todo',
    priority: 'medium',
    estimatePoints: 2,
    dueDate: null,
    rejectionReason: null,
    visibility: 'workspace',
    deletedAt: null,
    createdAt: '2026-03-02T00:00:00.000Z',
    updatedAt: '2026-03-02T00:00:00.000Z',
    createdByPersonId: null,
    updatedByPersonId: null,
  };
  const otherWorkspaceIssue = {
    ...visibleIssue,
    id: 'issue-other-workspace',
    workspaceId: 'workspace-2',
  };
  const otherAssigneeIssue = {
    ...visibleIssue,
    id: 'issue-other-assignee',
    assigneePersonId: managedPerson.id,
  };

  await persistence.seedPlanningSnapshot({
    workspaceId,
    core: {
      people: [
        createPerson(personId, 'person@example.com', 'Person One'),
        managedPerson,
        hiddenPerson,
        unresolvedLinkedPerson,
        otherWorkspacePerson,
      ],
      programs: [createProgram()],
      projects: [createProject()],
      issues: [visibleIssue, otherWorkspaceIssue, otherAssigneeIssue],
    },
  });

  const visibleDirectory = await persistence.listPeople(workspaceId, {
    search: null,
    managerPersonId: null,
    includeHidden: false,
    userAccountId: null,
    accountLinkStatus: null,
    limit: 50,
    cursor: null,
  });
  assert.deepEqual(visibleDirectory.map((person) => person.id), [unresolvedLinkedPerson.id, managedPerson.id, personId]);

  const managedDirectory = await persistence.listPeople(workspaceId, {
    search: null,
    managerPersonId: personId,
    includeHidden: true,
    userAccountId: null,
    accountLinkStatus: null,
    limit: 50,
    cursor: null,
  });
  assert.deepEqual(managedDirectory.map((person) => person.id), [managedPerson.id]);

  const linkedByUser = await persistence.listPeople(workspaceId, {
    search: null,
    managerPersonId: null,
    includeHidden: true,
    userAccountId: linkedUser.id,
    accountLinkStatus: null,
    limit: 50,
    cursor: null,
  });
  assert.deepEqual(linkedByUser.map((person) => person.id), [managedPerson.id]);

  const unresolvedDirectory = await persistence.listPeopleDirectory(workspaceId, {
    search: null,
    managerPersonId: null,
    includeHidden: true,
    userAccountId: null,
    accountLinkStatus: 'unresolved',
    limit: 50,
    cursor: null,
  });
  assert.deepEqual(unresolvedDirectory.items.map((entry) => entry.person.id), [unresolvedLinkedPerson.id]);
  assert.equal(unresolvedDirectory.items[0]?.account.linkStatus, 'unresolved');
  assert.equal(unresolvedDirectory.items[0]?.userAccount, null);
  assert.equal(unresolvedDirectory.items[0]?.account.resolvedUserAccountId, null);
  assert.deepEqual(unresolvedDirectory.accountSummary.linkedUserAccountIds, []);
  assert.equal(unresolvedDirectory.accountSummary.unlinkedPeopleCount, 0);
  assert.deepEqual(unresolvedDirectory.accountSummary.unresolvedUserAccountRefs, [unresolvedUserRef]);

  const pagedDirectory = await persistence.listPeopleDirectory(workspaceId, {
    search: ' managed ',
    managerPersonId: null,
    includeHidden: false,
    userAccountId: null,
    accountLinkStatus: null,
    limit: 1,
    cursor: null,
  });
  assert.deepEqual(pagedDirectory.items.map((entry) => entry.person.id), [managedPerson.id]);
  assert.equal(pagedDirectory.items[0]?.account.linkStatus, 'linked');
  assert.equal(pagedDirectory.totalCount, 1);
  assert.equal(pagedDirectory.nextCursor, '1');
  assert.equal(pagedDirectory.appliedQuery.search, 'managed');
  assert.equal(pagedDirectory.appliedQuery.accountLinkStatus, null);
  assert.equal(pagedDirectory.items[0]?.userAccount?.id, linkedUser.id);
  assert.equal(pagedDirectory.items[0]?.account.resolvedUserAccountId, linkedUser.id);
  assert.deepEqual(pagedDirectory.accountSummary.linkedUserAccountIds, [linkedUser.id]);
  assert.equal(pagedDirectory.accountSummary.unlinkedPeopleCount, 0);
  assert.deepEqual(pagedDirectory.accountSummary.unresolvedUserAccountRefs, []);

  const pagedDirectoryNext = await persistence.listPeopleDirectory(workspaceId, {
    search: 'managed',
    managerPersonId: null,
    includeHidden: false,
    userAccountId: null,
    accountLinkStatus: null,
    limit: 1,
    cursor: pagedDirectory.nextCursor,
  });
  assert.deepEqual(pagedDirectoryNext.items.map((entry) => entry.person.id), [personId]);
  assert.equal(pagedDirectoryNext.nextCursor, null);

  const assignedIssues = await persistence.listIssues(workspaceId, {
    cursor: null,
    limit: 50,
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: personId,
    status: 'todo',
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: 'all',
    currentPersonId: null,
    search: null,
  });
  assert.deepEqual(assignedIssues.map((issue) => issue.id), [visibleIssue.id]);
  assert.equal(await persistence.getPerson(workspaceId, managedPerson.id), managedPerson);
  assert.equal(await persistence.getPerson(workspaceId, otherWorkspacePerson.id), null);

  const createdPerson = await persistence.createPerson(workspaceId, {
    userAccount: { userId: 'user-created' },
    email: '  CREATED@Example.com ',
    fullName: 'Created Person',
    title: 'Engineer',
    roleLabel: 'IC',
    capacityHoursPerWeek: 32,
    reportsToPersonId: managedPerson.id,
    createdByPersonId: personId,
  });
  assert.equal(createdPerson.email, 'created@example.com');
  assert.equal(createdPerson.reportsToPersonId, managedPerson.id);
  assert.equal(createdPerson.createdByPersonId, personId);
  assert.equal(await persistence.countPeopleInWorkspace(workspaceId), 4);
  assert.equal(await persistence.countPeopleInWorkspace('workspace-2'), 1);

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: 'created@example.com',
      fullName: 'Duplicate Email',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: null,
      createdByPersonId: personId,
    }),
    /Person email must be unique within workspace\./,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: 'created@example.com',
      fullName: 'Other Workspace Duplicate Allowed',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: null,
      createdByPersonId: otherWorkspacePerson.id,
    }),
    /Person not found for workspace\./,
  );

  const otherWorkspaceCreated = await persistence.createPerson('workspace-2', {
    userAccount: null,
    email: 'created@example.com',
    fullName: 'Other Workspace Duplicate Allowed',
    title: null,
    roleLabel: null,
    capacityHoursPerWeek: 40,
    reportsToPersonId: null,
    createdByPersonId: null,
  });
  assert.equal(otherWorkspaceCreated.email, 'created@example.com');

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: 'negative@example.com',
      fullName: 'Negative Capacity',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: -1,
      reportsToPersonId: null,
      createdByPersonId: personId,
    }),
    /Person capacity must be non-negative\./,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: 'nan@example.com',
      fullName: 'Nan Capacity',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: Number.NaN,
      reportsToPersonId: null,
      createdByPersonId: personId,
    }),
    /Person capacity must be a finite number\./,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: { userId: 'user-missing' },
      email: 'missing-user@example.com',
      fullName: 'Missing User',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: null,
      createdByPersonId: personId,
    }),
    /User account not found\./,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: '   ',
      fullName: 'Blank Email',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: null,
      createdByPersonId: personId,
    }),
    /Person email is required\./,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: 'invalid-manager@example.com',
      fullName: 'Invalid Manager',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: otherWorkspacePerson.id,
      createdByPersonId: personId,
    }),
    /Person not found for workspace\./,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: 'invalid-creator@example.com',
      fullName: 'Invalid Creator',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: null,
      createdByPersonId: otherWorkspacePerson.id,
    }),
    /Person not found for workspace\./,
  );

  await assert.rejects(
    persistence.createPerson(workspaceId, {
      userAccount: null,
      email: 'blank-name@example.com',
      fullName: '   ',
      title: null,
      roleLabel: null,
      capacityHoursPerWeek: 40,
      reportsToPersonId: null,
      createdByPersonId: personId,
    }),
    /Person full name is required\./,
  );
});

test('standup reads stay within the sprint window and sort deterministically', async () => {
  const persistence = await seedPlanningContext();

  await persistence.seedPlanningSnapshot({
    workspaceId,
    weeklyArtifacts: {
      weeklyPlans: [
        {
          id: 'weekly-plan-seeded',
          workspaceId,
          personId,
          sprintId,
          plan: 'Seeded weekly plan',
          successCriteria: 'Keep delivery on track',
          confidencePercent: 70,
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
          createdAt: '2026-03-10T00:00:00.000Z',
          updatedAt: '2026-03-10T00:00:00.000Z',
          createdByPersonId: null,
          updatedByPersonId: null,
        },
      ],
      weeklyRetros: [
        {
          id: 'weekly-retro-seeded',
          workspaceId,
          personId,
          sprintId,
          retro: 'Seeded retro',
          visibility: 'workspace',
          approval: {
            state: 'pending',
            currentVersion: 1,
            lastApproved: null,
            changesRequestedByPersonId: null,
            changesRequestedAt: null,
            changeRequestReason: null,
          },
          deletedAt: null,
          createdAt: '2026-03-11T00:00:00.000Z',
          updatedAt: '2026-03-11T00:00:00.000Z',
          createdByPersonId: null,
          updatedByPersonId: null,
        },
      ],
      weeklyReviews: [
        {
          id: 'weekly-review-seeded',
          workspaceId,
          personId,
          sprintId,
          review: 'Seeded review',
          planValidated: true,
          rating: 4,
          visibility: 'workspace',
          approval: {
            state: 'pending',
            currentVersion: 1,
            lastApproved: null,
            changesRequestedByPersonId: null,
            changesRequestedAt: null,
            changeRequestReason: null,
          },
          deletedAt: null,
          createdAt: '2026-03-12T00:00:00.000Z',
          updatedAt: '2026-03-12T00:00:00.000Z',
          createdByPersonId: null,
          updatedByPersonId: null,
        },
      ],
    },
  });

  const listedStandups = await persistence.listStandupsForSprint(workspaceId, sprintId);
  const sprintDetail = await persistence.getSprintDetail(workspaceId, sprintId);
  const myWeek = await persistence.getMyWeek(workspaceId, personId);
  const listedRetros = await persistence.listWeeklyRetros(workspaceId, { sprintId, personId });
  const listedReviews = await persistence.listWeeklyReviews(workspaceId, { sprintId, personId });

  assert.deepEqual(listedStandups.map((standup) => standup.id), [
    'standup-in-range-early',
    'standup-in-range-late',
  ]);
  assert.ok(listedStandups.every((standup) => standup.id !== 'standup-in-other-workspace'));
  assert.ok(listedStandups.every((standup) => standup.id !== 'standup-deleted'));
  assert.ok(listedStandups.every((standup) => standup.workspaceId === workspaceId));
  assert.ok(listedStandups.every((standup) => standup.deletedAt === null));
  assert.ok(listedStandups.every((standup) => standup.standupForDate >= '2026-03-10T00:00:00.000Z'));
  assert.ok(listedStandups.every((standup) => standup.standupForDate <= '2026-03-17T00:00:00.000Z'));
  assert.ok(sprintDetail !== null);
  assert.deepEqual(sprintDetail.standups.map((standup) => standup.id), [
    'standup-in-range-early',
    'standup-in-range-late',
  ]);
  assert.deepEqual(listedRetros.map((retro) => retro.id), ['weekly-retro-seeded']);
  assert.deepEqual(listedReviews.map((review) => review.id), ['weekly-review-seeded']);
  assert.deepEqual(myWeek.active.map((summary) => summary.sprint.id), [sprintId]);
  assert.equal(myWeek.active[0]?.weeklyPlan?.id, 'weekly-plan-seeded');
  assert.deepEqual(myWeek.active[0]?.standups.map((standup) => standup.id), [
    'standup-in-range-early',
    'standup-in-range-late',
  ]);
});
