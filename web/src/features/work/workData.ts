import type {
  Issue,
  IssueListQuery,
  IssueStatus,
  Person,
  PersonListQuery,
  Program,
  ProgramListQuery,
  Project,
  ProjectListQuery,
  TeamDirectoryEntry,
  TeamDirectoryResponse,
} from '@ship/shared';
import { issueTerminalStatuses } from '@ship/shared';

const workspaceId = 'workspace-atlas';
const baseTimestamp = '2026-03-20T09:00:00.000Z';

function matchesSearch(value: string, search: string | null): boolean {
  if (search === null || search.trim() === '') {
    return true;
  }

  return value.toLowerCase().includes(search.trim().toLowerCase());
}

function createPageRequest() {
  return {
    cursor: null,
    limit: 50,
  };
}

function isTerminalIssue(issue: Pick<Issue, 'status'>): boolean {
  return issueTerminalStatuses.includes(issue.status);
}

function isBacklogIssue(issue: Pick<Issue, 'sprintId' | 'status'>): boolean {
  return issue.sprintId === null && !isTerminalIssue(issue);
}

export function createProgramListQuery(overrides: Partial<ProgramListQuery> = {}): ProgramListQuery {
  return {
    ...createPageRequest(),
    search: null,
    visibility: null,
    includeDeleted: false,
    ...overrides,
  };
}

export function createProjectListQuery(overrides: Partial<ProjectListQuery> = {}): ProjectListQuery {
  return {
    ...createPageRequest(),
    programId: null,
    ownerPersonId: null,
    search: null,
    includeDeleted: false,
    ...overrides,
  };
}

function createIssueListQuery(overrides: Partial<IssueListQuery> = {}): IssueListQuery {
  return {
    ...createPageRequest(),
    programId: null,
    projectId: null,
    sprintId: null,
    assigneePersonId: null,
    status: null,
    priority: null,
    includeDeleted: false,
    backlogOnly: false,
    scope: null,
    currentPersonId,
    search: null,
    ...overrides,
  };
}

function compareByUpdatedAtDescending<T extends { updatedAt: string }>(left: T, right: T): number {
  return right.updatedAt.localeCompare(left.updatedAt);
}

function compareByName<T extends { name?: string; fullName?: string }>(left: T, right: T): number {
  const leftValue = left.name ?? left.fullName ?? '';
  const rightValue = right.name ?? right.fullName ?? '';
  return leftValue.localeCompare(rightValue);
}

export const people: readonly Person[] = [
  {
    id: 'person-ava',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T10:30:00.000Z',
    createdByPersonId: 'person-ava',
    updatedByPersonId: 'person-ava',
    visibility: 'workspace',
    deletedAt: null,
    userId: 'user-ava',
    userAccount: { userId: 'user-ava' },
    email: 'ava@ship.test',
    fullName: 'Ava Patel',
    title: 'Director of Programs',
    roleLabel: 'Program lead',
    isDirectoryVisible: true,
    capacityHoursPerWeek: 36,
    reportsToPersonId: null,
  },
  {
    id: 'person-zoe',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T09:15:00.000Z',
    createdByPersonId: 'person-ava',
    updatedByPersonId: 'person-ava',
    visibility: 'workspace',
    deletedAt: null,
    userId: 'user-zoe',
    userAccount: { userId: 'user-zoe' },
    email: 'zoe@ship.test',
    fullName: 'Zoe Kim',
    title: 'Engineering Manager',
    roleLabel: 'Backend lead',
    isDirectoryVisible: true,
    capacityHoursPerWeek: 34,
    reportsToPersonId: 'person-ava',
  },
  {
    id: 'person-omar',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-24T15:20:00.000Z',
    createdByPersonId: 'person-ava',
    updatedByPersonId: 'person-zoe',
    visibility: 'workspace',
    deletedAt: null,
    userId: 'user-omar',
    userAccount: { userId: 'user-omar' },
    email: 'omar@ship.test',
    fullName: 'Omar Reyes',
    title: 'Staff Engineer',
    roleLabel: 'Frontend owner',
    isDirectoryVisible: true,
    capacityHoursPerWeek: 32,
    reportsToPersonId: 'person-zoe',
  },
  {
    id: 'person-mina',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-24T13:05:00.000Z',
    createdByPersonId: 'person-ava',
    updatedByPersonId: 'person-zoe',
    visibility: 'workspace',
    deletedAt: null,
    userId: 'user-mina',
    userAccount: { userId: 'user-mina' },
    email: 'mina@ship.test',
    fullName: 'Mina Hassan',
    title: 'Product Manager',
    roleLabel: 'Planning owner',
    isDirectoryVisible: true,
    capacityHoursPerWeek: 30,
    reportsToPersonId: 'person-ava',
  },
] satisfies readonly Person[];

export const programs: readonly Program[] = [
  {
    id: 'program-atlas',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T16:10:00.000Z',
    createdByPersonId: 'person-ava',
    updatedByPersonId: 'person-mina',
    visibility: 'workspace',
    deletedAt: null,
    name: 'Atlas Planning',
    description: 'Rebuild the core planning and execution workspace around programs, projects, and issue flow.',
    emoji: '🧭',
    color: '#3b82f6',
    responsiblePersonId: 'person-mina',
    accountablePersonId: 'person-ava',
    consultedPersonIds: ['person-zoe'],
    informedPersonIds: ['person-omar'],
  },
  {
    id: 'program-aurora',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-24T17:40:00.000Z',
    createdByPersonId: 'person-ava',
    updatedByPersonId: 'person-ava',
    visibility: 'workspace',
    deletedAt: null,
    name: 'Aurora Operations',
    description: 'Harden approvals, weekly artifacts, and delivery visibility for the operating cadence.',
    emoji: '✨',
    color: '#8b5cf6',
    responsiblePersonId: 'person-zoe',
    accountablePersonId: 'person-ava',
    consultedPersonIds: ['person-mina'],
    informedPersonIds: ['person-omar'],
  },
] satisfies readonly Program[];

export const projects: readonly Project[] = [
  {
    id: 'project-routing',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T15:30:00.000Z',
    createdByPersonId: 'person-mina',
    updatedByPersonId: 'person-omar',
    visibility: 'workspace',
    deletedAt: null,
    name: 'Route Foundations',
    description: 'Establish route placeholders, app shell wiring, and navigation semantics.',
    programId: 'program-atlas',
    ownerPersonId: 'person-omar',
    iceScore: { impact: 4, confidence: 5, ease: 4 },
    planDocument: 'App shell and route placeholders documented.',
    retroDocument: 'Capture shell feedback after first web milestone.',
    approvals: {
      plan: {
        state: 'approved',
        currentVersion: 2,
        lastApproved: {
          approverPersonId: 'person-ava',
          approvedAt: '2026-03-22T09:00:00.000Z',
          approvedVersion: 2,
        },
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
    responsiblePersonId: 'person-omar',
    accountablePersonId: 'person-zoe',
    consultedPersonIds: ['person-mina'],
    informedPersonIds: ['person-ava'],
  },
  {
    id: 'project-work-ui',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T14:10:00.000Z',
    createdByPersonId: 'person-mina',
    updatedByPersonId: 'person-omar',
    visibility: 'workspace',
    deletedAt: null,
    name: 'Core Work UI',
    description: 'Programs, projects, backlog, and team surfaces for navigating work end-to-end.',
    programId: 'program-atlas',
    ownerPersonId: 'person-omar',
    iceScore: { impact: 5, confidence: 4, ease: 3 },
    planDocument: 'Implement list/detail split views using shared contracts.',
    retroDocument: 'Measure whether backlog and team issue slices are discoverable.',
    approvals: {
      plan: {
        state: 'changed_since_approved',
        currentVersion: 3,
        lastApproved: {
          approverPersonId: 'person-ava',
          approvedAt: '2026-03-23T13:30:00.000Z',
          approvedVersion: 2,
        },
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
    responsiblePersonId: 'person-omar',
    accountablePersonId: 'person-zoe',
    consultedPersonIds: ['person-mina'],
    informedPersonIds: ['person-ava'],
  },
  {
    id: 'project-approvals',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-24T12:30:00.000Z',
    createdByPersonId: 'person-zoe',
    updatedByPersonId: 'person-mina',
    visibility: 'workspace',
    deletedAt: null,
    name: 'Approval Signals',
    description: 'Track approvals and changes-since-approval across plans and retros.',
    programId: 'program-aurora',
    ownerPersonId: 'person-mina',
    iceScore: { impact: 4, confidence: 3, ease: 3 },
    planDocument: 'Surface approval snapshots in detail pages.',
    retroDocument: 'Follow up with richer approval history.',
    approvals: {
      plan: {
        state: 'changes_requested',
        currentVersion: 2,
        lastApproved: null,
        changesRequestedByPersonId: 'person-ava',
        changesRequestedAt: '2026-03-24T09:30:00.000Z',
        changeRequestReason: 'Need clearer approval handoff and notification copy.',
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
    responsiblePersonId: 'person-mina',
    accountablePersonId: 'person-zoe',
    consultedPersonIds: ['person-ava'],
    informedPersonIds: ['person-omar'],
  },
] satisfies readonly Project[];

export const issues: readonly Issue[] = [
  {
    id: 'issue-shell',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T11:30:00.000Z',
    createdByPersonId: 'person-mina',
    updatedByPersonId: 'person-omar',
    visibility: 'workspace',
    deletedAt: null,
    programId: 'program-atlas',
    projectId: 'project-routing',
    sprintId: 'sprint-17',
    assigneePersonId: 'person-omar',
    parentIssueId: null,
    title: 'Wire route placeholders into the app shell',
    description: 'Foundation route map exists; connect it to visible navigation and default hash routing.',
    status: 'done',
    priority: 'high',
    estimatePoints: 3,
    dueDate: '2026-03-22',
    rejectionReason: null,
  },
  {
    id: 'issue-program-ui',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T15:55:00.000Z',
    createdByPersonId: 'person-mina',
    updatedByPersonId: 'person-omar',
    visibility: 'workspace',
    deletedAt: null,
    programId: 'program-atlas',
    projectId: 'project-work-ui',
    sprintId: 'sprint-18',
    assigneePersonId: 'person-omar',
    parentIssueId: null,
    title: 'Build programs list and detail view',
    description: 'Users need program context, ownership, and project rollups before drilling into work.',
    status: 'in_progress',
    priority: 'high',
    estimatePoints: 5,
    dueDate: '2026-03-28',
    rejectionReason: null,
  },
  {
    id: 'issue-project-ui',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T14:45:00.000Z',
    createdByPersonId: 'person-mina',
    updatedByPersonId: 'person-omar',
    visibility: 'workspace',
    deletedAt: null,
    programId: 'program-atlas',
    projectId: 'project-work-ui',
    sprintId: null,
    assigneePersonId: 'person-zoe',
    parentIssueId: null,
    title: 'Add projects list and detail drawer',
    description: 'Project view should show program affinity, ICE score, and open issue summary.',
    status: 'backlog',
    priority: 'medium',
    estimatePoints: 3,
    dueDate: null,
    rejectionReason: null,
  },
  {
    id: 'issue-backlog',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T13:15:00.000Z',
    createdByPersonId: 'person-mina',
    updatedByPersonId: 'person-zoe',
    visibility: 'workspace',
    deletedAt: null,
    programId: 'program-atlas',
    projectId: 'project-work-ui',
    sprintId: null,
    assigneePersonId: 'person-mina',
    parentIssueId: null,
    title: 'Backlog should only include unscheduled non-terminal work',
    description: 'Backlog is a filtered issue view, not a persisted entity, and should be explainable from the UI.',
    status: 'todo',
    priority: 'high',
    estimatePoints: 2,
    dueDate: '2026-03-29',
    rejectionReason: null,
  },
  {
    id: 'issue-team',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T12:10:00.000Z',
    createdByPersonId: 'person-zoe',
    updatedByPersonId: 'person-zoe',
    visibility: 'workspace',
    deletedAt: null,
    programId: 'program-aurora',
    projectId: 'project-approvals',
    sprintId: 'sprint-18',
    assigneePersonId: 'person-mina',
    parentIssueId: null,
    title: 'Show team directory with owned issues',
    description: 'Team view should connect person capacity and current assignments.',
    status: 'in_review',
    priority: 'medium',
    estimatePoints: 5,
    dueDate: '2026-03-27',
    rejectionReason: null,
  },
  {
    id: 'issue-filter',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-25T09:50:00.000Z',
    createdByPersonId: 'person-zoe',
    updatedByPersonId: 'person-mina',
    visibility: 'workspace',
    deletedAt: null,
    programId: 'program-aurora',
    projectId: 'project-approvals',
    sprintId: null,
    assigneePersonId: 'person-zoe',
    parentIssueId: null,
    title: 'Mirror backend issue filter semantics on the client',
    description: 'Program, project, assignee, status, and backlog toggles should behave consistently.',
    status: 'triage',
    priority: 'medium',
    estimatePoints: 2,
    dueDate: null,
    rejectionReason: null,
  },
  {
    id: 'issue-cancelled',
    workspaceId,
    createdAt: baseTimestamp,
    updatedAt: '2026-03-24T10:00:00.000Z',
    createdByPersonId: 'person-zoe',
    updatedByPersonId: 'person-zoe',
    visibility: 'workspace',
    deletedAt: null,
    programId: 'program-aurora',
    projectId: 'project-approvals',
    sprintId: null,
    assigneePersonId: null,
    parentIssueId: null,
    title: 'Deprecated audit export spike',
    description: 'Cancelled work should never show in the backlog lens.',
    status: 'cancelled',
    priority: 'low',
    estimatePoints: 1,
    dueDate: null,
    rejectionReason: 'Superseded by approval signals plan.',
  },
] satisfies readonly Issue[];

export const currentPersonId = 'person-omar';

export function getPerson(personId: string | null): Person | null {
  if (personId === null) {
    return null;
  }

  return people.find((person) => person.id === personId) ?? null;
}

export function getProgram(programId: string): Program | null {
  return programs.find((program) => program.id === programId) ?? null;
}

export function getProject(projectId: string | null): Project | null {
  if (projectId === null) {
    return null;
  }

  return projects.find((project) => project.id === projectId) ?? null;
}

export function filterPrograms(query: ProgramListQuery): Program[] {
  return programs
    .filter((program) => matchesSearch(`${program.name} ${program.description}`, query.search))
    .filter((program) => (query.visibility === null ? true : program.visibility === query.visibility))
    .sort(compareByName);
}

export function filterProjects(query: ProjectListQuery): Project[] {
  return projects
    .filter((project) => (query.programId === null ? true : project.programId === query.programId))
    .filter((project) => (query.ownerPersonId === null ? true : project.ownerPersonId === query.ownerPersonId))
    .filter((project) => matchesSearch(`${project.name} ${project.description}`, query.search))
    .sort(compareByName);
}

export function filterIssues(query: IssueListQuery): Issue[] {
  return issues
    .filter((issue) => (query.programId === null ? true : issue.programId === query.programId))
    .filter((issue) => (query.projectId === null ? true : issue.projectId === query.projectId))
    .filter((issue) => (query.sprintId === null ? true : issue.sprintId === query.sprintId))
    .filter((issue) => (query.assigneePersonId === null ? true : issue.assigneePersonId === query.assigneePersonId))
    .filter((issue) => (query.status === null ? true : issue.status === query.status))
    .filter((issue) => (query.priority === null ? true : issue.priority === query.priority))
    .filter((issue) => (query.includeDeleted === true ? true : issue.deletedAt === null))
    .filter((issue) => (query.backlogOnly === true ? isBacklogIssue(issue) : true))
    .filter((issue) => matchesSearch(`${issue.title} ${issue.description}`, query.search))
    .sort(compareByUpdatedAtDescending);
}

export function getBacklogIssues(programId: string | undefined): Issue[] {
  return filterIssues(createIssueListQuery({ backlogOnly: true, programId: programId ?? null }));
}

export function getProgramProjects(programId: string): Project[] {
  return filterProjects(createProjectListQuery({ programId }));
}

export function getProgramIssues(programId: string): Issue[] {
  return filterIssues(createIssueListQuery({ programId }));
}

export function getProjectIssues(projectId: string): Issue[] {
  return filterIssues(createIssueListQuery({ projectId }));
}

export function getPersonIssues(personId: string): Issue[] {
  return filterIssues(createIssueListQuery({ assigneePersonId: personId }));
}

export function getTeamMemberIssues(personId: string): Issue[] {
  return filterIssues(createIssueListQuery({ assigneePersonId: personId })).filter((issue) => !isTerminalIssue(issue));
}

export function getIssueStatusCounts(scopeIssues: readonly Issue[]): Record<IssueStatus, number> {
  const counts: Record<IssueStatus, number> = {
    triage: 0,
    backlog: 0,
    todo: 0,
    in_progress: 0,
    in_review: 0,
    done: 0,
    cancelled: 0,
  };

  for (const issue of scopeIssues) {
    counts[issue.status] += 1;
  }

  return counts;
}

export function getTeamDirectoryResponse(search: string | undefined): TeamDirectoryResponse {
  const appliedQuery: PersonListQuery = {
    ...createPageRequest(),
    search: search?.trim() === '' ? null : search ?? null,
    managerPersonId: null,
    includeHidden: false,
    userAccountId: null,
    accountLinkStatus: null,
  };

  const filtered = people
    .filter((person) => matchesSearch(`${person.fullName} ${person.title ?? ''} ${person.roleLabel ?? ''}`, appliedQuery.search))
    .sort(compareByName);

  const items: TeamDirectoryEntry[] = filtered.map((person) => {
    const manager = person.reportsToPersonId === null ? null : getPerson(person.reportsToPersonId);

    const userAccount = person.userAccount === null
      ? null
      : {
          id: person.userAccount.userId,
          email: person.email,
          displayName: person.fullName,
          lastActiveAt: person.updatedAt,
          createdAt: person.createdAt,
          updatedAt: person.updatedAt,
          createdByPersonId: person.createdByPersonId,
          updatedByPersonId: person.updatedByPersonId,
        };

    return {
      person,
      manager,
      userAccount,
      account: {
        requestedUserAccountRef: person.userAccount,
        resolvedUserAccountId: userAccount?.id ?? null,
        linkStatus: userAccount === null
          ? person.userAccount === null
            ? 'unlinked'
            : 'unresolved'
          : 'linked',
      },
    };
  });

  return {
    items,
    nextCursor: null,
    totalCount: items.length,
    appliedQuery,
    includedHidden: false,
    accountSummary: {
      linkedUserAccountIds: items.flatMap((entry) => (entry.account.resolvedUserAccountId === null ? [] : [entry.account.resolvedUserAccountId])),
      unresolvedUserAccountRefs: items.flatMap((entry) => (
        entry.account.linkStatus === 'unresolved' && entry.account.requestedUserAccountRef !== null
          ? [entry.account.requestedUserAccountRef]
          : []
      )),
      unlinkedPeopleCount: items.filter((entry) => entry.account.linkStatus === 'unlinked').length,
    },
  };
}
