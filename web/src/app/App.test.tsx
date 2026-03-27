import { describe, expect, it } from 'vitest';

import { issueTerminalStatuses } from '@ship/shared';

import {
  currentPersonId,
  filterIssues,
  getBacklogIssues,
  getIssueStatusCounts,
  getProgramIssues,
  getTeamDirectoryResponse,
  getTeamMemberIssues,
  programs,
  projects,
} from '../features/work/workData.js';
import { getCurrentWeeklyRecord, getWeeklyArtifactRecord, getWeeklyArtifactRecords } from '../features/work/weeklyArtifactsData.js';

describe('core work management data wiring', () => {
  it('derives backlog from unscheduled non-terminal issues only', () => {
    const backlog = getBacklogIssues(undefined);

    expect(backlog.length).toBeGreaterThan(0);
    expect(backlog.every((issue) => issue.sprintId === null)).toBe(true);
    expect(backlog.every((issue) => !issueTerminalStatuses.includes(issue.status))).toBe(true);
  });

  it('applies program and assignee filters consistently', () => {
    const atlasProgram = programs[0];

    expect(atlasProgram).toBeDefined();

    if (atlasProgram === undefined) {
      throw new Error('Expected seeded program data');
    }

    const filtered = filterIssues({
      cursor: null,
      limit: 50,
      programId: atlasProgram.id,
      projectId: null,
      sprintId: null,
      assigneePersonId: 'person-omar',
      status: null,
      priority: null,
      includeDeleted: false,
      backlogOnly: false,
      scope: null,
      currentPersonId,
      search: null,
    });

    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((issue) => issue.programId === atlasProgram.id)).toBe(true);
    expect(filtered.every((issue) => issue.assigneePersonId === 'person-omar')).toBe(true);
  });

  it('supports team directory search for person issue views', () => {
    const response = getTeamDirectoryResponse('frontend');

    expect(response.items.map((entry) => entry.person.fullName)).toEqual(['Omar Reyes']);
    expect(response.nextCursor).toBeNull();
  });

  it('returns non-terminal assigned work for team-member summaries', () => {
    const omarIssues = getTeamMemberIssues('person-omar');

    expect(omarIssues.length).toBeGreaterThan(0);
    expect(omarIssues.every((issue) => issue.assigneePersonId === 'person-omar')).toBe(true);
    expect(omarIssues.every((issue) => !issueTerminalStatuses.includes(issue.status))).toBe(true);
  });

  it('aggregates program issue status counts for shared summary cards', () => {
    const atlasProgram = programs[0];

    expect(atlasProgram).toBeDefined();

    if (atlasProgram === undefined) {
      throw new Error('Expected seeded program data');
    }

    const counts = getIssueStatusCounts(getProgramIssues(atlasProgram.id));

    expect(counts.done).toBe(1);
    expect(counts.in_progress).toBe(1);
    expect(counts.todo).toBe(1);
    expect(counts.backlog).toBe(1);
    expect(counts.cancelled).toBe(0);
  });

  it('keeps project summary counts derived from linked issues only', () => {
    const launchpadProject = projects.find((project) => project.id === 'project-work-ui');

    expect(launchpadProject).toBeDefined();

    if (launchpadProject === undefined) {
      throw new Error('Expected seeded project data');
    }

    const counts = getIssueStatusCounts(
      getProgramIssues(launchpadProject.programId).filter((issue) => issue.projectId === launchpadProject.id),
    );

    expect(counts.todo).toBe(1);
    expect(counts.in_progress).toBe(1);
    expect(counts.done).toBe(0);
    expect(counts.backlog).toBe(1);
  });

  it('provides a current weekly record with changed-since-approved plan state', () => {
    const currentRecord = getCurrentWeeklyRecord();

    expect(currentRecord).not.toBeNull();
    expect(currentRecord?.plan.approval.state).toBe('changed_since_approved');
    expect(currentRecord?.review.approval.state).toBe('approved');
  });

  it('builds a manager queue with multiple teammates and artifact states', () => {
    const records = getWeeklyArtifactRecords();
    const minaRecord = getWeeklyArtifactRecord('person-mina');

    expect(records).toHaveLength(2);
    expect(minaRecord?.plan.approval.state).toBe('changes_requested');
    expect(minaRecord?.manager?.id).toBe('person-ava');
  });
});
