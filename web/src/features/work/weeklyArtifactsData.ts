import type { ApprovalMetadata, Issue, Person, Program, Project, WeeklyPlan, WeeklyReview, WeeklyRetro } from '@ship/shared';

import { currentPersonId, getPerson, getProgram, getProject, getTeamMemberIssues, people, programs, projects } from './workData.js';

export interface WeeklySprint {
  id: string;
  name: string;
  sprintNumber: number;
  status: 'planning' | 'active' | 'completed';
  startsAt: string;
  endsAt: string;
  programId: string;
}

export interface WeeklyArtifactDraft {
  label: string;
  prompt: string;
  summaryLabel: string;
  updatedAt: string;
  updatedByPersonId: string;
  version: number;
  visibility: 'private' | 'workspace';
  approval: ApprovalMetadata;
}

export interface WeeklyArtifactRecord {
  person: Person;
  manager: Person | null;
  sprint: WeeklySprint;
  program: Program;
  plan: WeeklyPlan & WeeklyArtifactDraft;
  retro: WeeklyRetro & WeeklyArtifactDraft;
  review: WeeklyReview & WeeklyArtifactDraft;
  focusProject: Project | null;
  assignedIssues: Issue[];
}

const weeklySprints: readonly WeeklySprint[] = [
  {
    id: 'sprint-18',
    name: 'Sprint 18',
    sprintNumber: 18,
    status: 'active',
    startsAt: '2026-03-23',
    endsAt: '2026-03-29',
    programId: 'program-aurora',
  },
  {
    id: 'sprint-17',
    name: 'Sprint 17',
    sprintNumber: 17,
    status: 'completed',
    startsAt: '2026-03-16',
    endsAt: '2026-03-22',
    programId: 'program-atlas',
  },
] satisfies readonly WeeklySprint[];

const weeklyArtifactRecords: readonly WeeklyArtifactRecord[] = [
  {
    person: people.find((person) => person.id === 'person-omar')!,
    manager: getPerson('person-zoe'),
    sprint: weeklySprints[0]!,
    program: programs.find((program) => program.id === 'program-aurora')!,
    focusProject: getProject('project-work-ui'),
    assignedIssues: getTeamMemberIssues('person-omar'),
    plan: {
      id: 'weekly-plan-omar-s18',
      workspaceId: 'workspace-atlas',
      createdAt: '2026-03-24T08:00:00.000Z',
      updatedAt: '2026-03-26T09:15:00.000Z',
      createdByPersonId: 'person-omar',
      updatedByPersonId: 'person-omar',
      visibility: 'private',
      deletedAt: null,
      personId: 'person-omar',
      sprintId: 'sprint-18',
      plan: 'Finish the weekly artifacts editor and align my sprint plan with the approval queue.',
      successCriteria: 'Editing flow works end to end, approval metadata is visible, and manager handoff is explicit.',
      confidencePercent: 74,
      label: 'Plan',
      prompt: 'What are you committing to this week, and how will success be measured?',
      summaryLabel: 'Confidence',
      version: 3,
      approval: {
        state: 'changed_since_approved',
        currentVersion: 3,
        lastApproved: {
          approverPersonId: 'person-zoe',
          approvedAt: '2026-03-25T16:40:00.000Z',
          approvedVersion: 2,
        },
        changesRequestedByPersonId: null,
        changesRequestedAt: null,
        changeRequestReason: null,
      },
    },
    retro: {
      id: 'weekly-retro-omar-s18',
      workspaceId: 'workspace-atlas',
      createdAt: '2026-03-24T08:15:00.000Z',
      updatedAt: '2026-03-26T08:10:00.000Z',
      createdByPersonId: 'person-omar',
      updatedByPersonId: 'person-omar',
      visibility: 'private',
      deletedAt: null,
      personId: 'person-omar',
      sprintId: 'sprint-18',
      retro: 'Navigation and seeded data make the flow understandable, but approvals still need a clearer call to action.',
      label: 'Retro',
      prompt: 'What worked, what felt clunky, and what should change next week?',
      summaryLabel: 'Updated',
      updatedAt: '2026-03-26T08:10:00.000Z',
      updatedByPersonId: 'person-omar',
      version: 1,
      approval: {
        state: 'pending',
        currentVersion: 1,
        lastApproved: null,
        changesRequestedByPersonId: null,
        changesRequestedAt: null,
        changeRequestReason: null,
      },
    },
    review: {
      id: 'weekly-review-omar-s18',
      workspaceId: 'workspace-atlas',
      createdAt: '2026-03-24T08:20:00.000Z',
      updatedAt: '2026-03-25T17:00:00.000Z',
      createdByPersonId: 'person-omar',
      updatedByPersonId: 'person-zoe',
      visibility: 'private',
      deletedAt: null,
      personId: 'person-omar',
      sprintId: 'sprint-18',
      review: 'Primary outcomes are on track; manager feedback is to make approval status more obvious in both views.',
      planValidated: true,
      rating: 4,
      label: 'Review',
      prompt: 'How did the week land against the plan, and what should your manager know?',
      summaryLabel: 'Rating',
      updatedAt: '2026-03-25T17:00:00.000Z',
      updatedByPersonId: 'person-zoe',
      version: 2,
      approval: {
        state: 'approved',
        currentVersion: 2,
        lastApproved: {
          approverPersonId: 'person-zoe',
          approvedAt: '2026-03-25T17:00:00.000Z',
          approvedVersion: 2,
        },
        changesRequestedByPersonId: null,
        changesRequestedAt: null,
        changeRequestReason: null,
      },
    },
  },
  {
    person: people.find((person) => person.id === 'person-mina')!,
    manager: getPerson('person-ava'),
    sprint: weeklySprints[0]!,
    program: programs.find((program) => program.id === 'program-aurora')!,
    focusProject: getProject('project-approvals'),
    assignedIssues: getTeamMemberIssues('person-mina'),
    plan: {
      id: 'weekly-plan-mina-s18',
      workspaceId: 'workspace-atlas',
      createdAt: '2026-03-24T07:40:00.000Z',
      updatedAt: '2026-03-25T15:10:00.000Z',
      createdByPersonId: 'person-mina',
      updatedByPersonId: 'person-mina',
      visibility: 'workspace',
      deletedAt: null,
      personId: 'person-mina',
      sprintId: 'sprint-18',
      plan: 'Finalize approval states and document-first weekly artifact workflows for the Aurora operating cadence.',
      successCriteria: 'Managers can approve plans quickly and changes-since-approved is obvious without drilling into audit history.',
      confidencePercent: 68,
      label: 'Plan',
      prompt: 'What are you committing to this week, and how will success be measured?',
      summaryLabel: 'Confidence',
      updatedAt: '2026-03-25T15:10:00.000Z',
      updatedByPersonId: 'person-mina',
      version: 2,
      approval: {
        state: 'changes_requested',
        currentVersion: 2,
        lastApproved: null,
        changesRequestedByPersonId: 'person-ava',
        changesRequestedAt: '2026-03-25T16:00:00.000Z',
        changeRequestReason: 'Clarify which manager action happens from the queue versus the detail screen.',
      },
    },
    retro: {
      id: 'weekly-retro-mina-s18',
      workspaceId: 'workspace-atlas',
      createdAt: '2026-03-24T07:55:00.000Z',
      updatedAt: '2026-03-25T12:00:00.000Z',
      createdByPersonId: 'person-mina',
      updatedByPersonId: 'person-mina',
      visibility: 'workspace',
      deletedAt: null,
      personId: 'person-mina',
      sprintId: 'sprint-18',
      retro: 'The team understands the concept, but the manager queue needs stronger prioritization and explicit labels.',
      label: 'Retro',
      prompt: 'What worked, what felt clunky, and what should change next week?',
      summaryLabel: 'Updated',
      updatedAt: '2026-03-25T12:00:00.000Z',
      updatedByPersonId: 'person-mina',
      version: 1,
      approval: {
        state: 'pending',
        currentVersion: 1,
        lastApproved: null,
        changesRequestedByPersonId: null,
        changesRequestedAt: null,
        changeRequestReason: null,
      },
    },
    review: {
      id: 'weekly-review-mina-s18',
      workspaceId: 'workspace-atlas',
      createdAt: '2026-03-24T08:05:00.000Z',
      updatedAt: '2026-03-25T12:30:00.000Z',
      createdByPersonId: 'person-mina',
      updatedByPersonId: 'person-mina',
      visibility: 'workspace',
      deletedAt: null,
      personId: 'person-mina',
      sprintId: 'sprint-18',
      review: 'Good progress, though the queue view still needs stronger signals for approvals versus edits.',
      planValidated: false,
      rating: 3,
      label: 'Review',
      prompt: 'How did the week land against the plan, and what should your manager know?',
      summaryLabel: 'Rating',
      updatedAt: '2026-03-25T12:30:00.000Z',
      updatedByPersonId: 'person-mina',
      version: 1,
      approval: {
        state: 'pending',
        currentVersion: 1,
        lastApproved: null,
        changesRequestedByPersonId: null,
        changesRequestedAt: null,
        changeRequestReason: null,
      },
    },
  },
] satisfies readonly WeeklyArtifactRecord[];

export type WeeklyArtifactKind = 'plan' | 'retro' | 'review';

export function getCurrentWeeklyRecord(): WeeklyArtifactRecord | null {
  return weeklyArtifactRecords.find((record) => record.person.id === currentPersonId) ?? null;
}

export function getWeeklyArtifactRecords(): WeeklyArtifactRecord[] {
  return [...weeklyArtifactRecords];
}

export function getWeeklyArtifactRecord(personId: string): WeeklyArtifactRecord | null {
  return weeklyArtifactRecords.find((record) => record.person.id === personId) ?? null;
}

export function getWeeklySprint(sprintId: string): WeeklySprint | null {
  return weeklySprints.find((sprint) => sprint.id === sprintId) ?? null;
}

export function getCurrentSprint(): WeeklySprint | null {
  return weeklySprints.find((sprint) => sprint.status === 'active') ?? null;
}
