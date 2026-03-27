import {
  issueStateTransitions,
  issueTerminalStatuses,
} from '@ship/shared';
import type {
  ActivityEntry,
  ApprovalCapable,
  AuditEntry,
  Comment,
  CommentParentEntityType,
  EntityId,
  Issue,
  IssueDetailResponse,
  IssueListQuery,
  IssueStatus,
  MyWeekResponse,
  MyWeekSprintSummary,
  Person,
  Program,
  Project,
  Sprint,
  SprintDetailResponse,
  SprintStatus,
  Standup,
  TeamDirectoryResponse,
  UserAccount,
  WeeklyArtifactDetailResponse,
  WeeklyPlan,
  WeeklyRetro,
  WeeklyReview,
  Workspace,
  WorkspaceMembership,
} from '@ship/shared';

import type {
  ApprovalActionInput,
  CollaborationActivityFilter,
  CreateIssueInput,
  DirectoryAccountLinkStatus,
  PersistenceAdapter,
  PersistenceSeedModules,
  SeedPlanningSnapshotInput,
  SessionRecord,
  StandupCreateInput,
  WeeklyArtifactFilter,
} from './types.js';

interface StoredUser {
  account: UserAccount;
  passwordHash: string;
}

const createId = (prefix: string): string => `${prefix}_${crypto.randomUUID()}`;

const now = (): string => new Date().toISOString();

const memoryPersistenceMetadata = {
  kind: 'memory',
  description: 'In-memory auth/session/workspace/planning persistence for app integration.',
} as const;

const statusOrder: Record<SprintStatus, number> = {
  planning: 0,
  active: 1,
  completed: 2,
};

const assertValidSprintWindow = (startsAt: string, endsAt: string): void => {
  if (Date.parse(startsAt) >= Date.parse(endsAt)) {
    throw new Error('Sprint start must be before sprint end.');
  }
};

const assertStatusTransition = (current: SprintStatus, next: SprintStatus): void => {
  if (statusOrder[next] < statusOrder[current]) {
    throw new Error(`Cannot move sprint from ${current} back to ${next}.`);
  }

  if (current === 'completed' && next !== 'completed') {
    throw new Error('Completed sprints cannot transition to another status.');
  }
};

const compareByDateThenNumber = (left: Sprint, right: Sprint): number => {
  const startDiff = Date.parse(left.startsAt) - Date.parse(right.startsAt);
  if (startDiff !== 0) {
    return startDiff;
  }

  return left.sprintNumber - right.sprintNumber;
};

const allowedIssueTransitions = new Map<IssueStatus, Set<IssueStatus>>();
for (const transition of issueStateTransitions) {
  const existing = allowedIssueTransitions.get(transition.from);
  if (existing === undefined) {
    allowedIssueTransitions.set(transition.from, new Set([transition.to]));
  } else {
    existing.add(transition.to);
  }
}

const assertIssueStatusTransition = (current: IssueStatus, next: IssueStatus): void => {
  if (current === next) {
    return;
  }

  const allowedNextStatuses = allowedIssueTransitions.get(current);
  if (allowedNextStatuses?.has(next) !== true) {
    throw new Error(`Cannot move issue from ${current} to ${next}.`);
  }
};

const isStandupInSprintWindow = (standup: Standup, sprint: Sprint): boolean => {
  const standupDate = Date.parse(standup.standupForDate);
  return standupDate >= Date.parse(sprint.startsAt) && standupDate <= Date.parse(sprint.endsAt);
};

const isIssueBacklogItem = (issue: Issue): boolean => issue.sprintId === null && !issueTerminalStatuses.includes(issue.status);

const matchesIssueScope = (issue: Issue, query: IssueListQuery): boolean => {
  if (query.backlogOnly && !isIssueBacklogItem(issue)) {
    return false;
  }

  switch (query.scope) {
    case null:
    case 'all':
      return true;
    case 'backlog':
      return isIssueBacklogItem(issue);
    case 'triage':
      return issue.status === 'triage';
    case 'completed':
      return issueTerminalStatuses.includes(issue.status);
    case 'my-work':
      return query.currentPersonId !== null && issue.assigneePersonId === query.currentPersonId && !issueTerminalStatuses.includes(issue.status);
    default: {
      const exhaustiveCheck: never = query.scope;
      return exhaustiveCheck;
    }
  }
};

const matchesIssueQuery = (issue: Issue, query: IssueListQuery): boolean => {
  if (!query.includeDeleted && issue.deletedAt !== null) {
    return false;
  }
  if (!matchesIssueScope(issue, query)) {
    return false;
  }
  if (query.programId !== null && issue.programId !== query.programId) {
    return false;
  }
  if (query.projectId !== null && issue.projectId !== query.projectId) {
    return false;
  }
  if (query.sprintId !== null && issue.sprintId !== query.sprintId) {
    return false;
  }
  if (query.assigneePersonId !== null && issue.assigneePersonId !== query.assigneePersonId) {
    return false;
  }
  if (query.status !== null && issue.status !== query.status) {
    return false;
  }
  if (query.priority !== null && issue.priority !== query.priority) {
    return false;
  }
  if (query.search !== null) {
    const search = query.search.toLowerCase();
    if (!issue.title.toLowerCase().includes(search) && !issue.description.toLowerCase().includes(search)) {
      return false;
    }
  }

  return true;
};

const applyPage = <TItem>(items: readonly TItem[], cursor: string | null, limit: number): TItem[] => {
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.trunc(limit)) : 0;
  const offset = cursor === null ? 0 : Number.parseInt(cursor, 10);
  const safeOffset = Number.isNaN(offset) || offset < 0 ? 0 : offset;
  return items.slice(safeOffset, safeOffset + safeLimit);
};

const matchesWeeklyArtifactFilter = <TArtifact extends { sprintId: EntityId; personId: EntityId }>(
  artifact: TArtifact,
  filter: WeeklyArtifactFilter,
): boolean => (filter.sprintId === null || artifact.sprintId === filter.sprintId)
  && (filter.personId === null || artifact.personId === filter.personId);

const getNextCursor = (totalCount: number, cursor: string | null, pageSize: number): string | null => {
  const offset = cursor === null ? 0 : Number.parseInt(cursor, 10);
  const safeOffset = Number.isNaN(offset) || offset < 0 ? 0 : offset;
  const nextOffset = safeOffset + pageSize;
  return nextOffset < totalCount ? String(nextOffset) : null;
};

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const normalizeSearch = (value: string): string => value.trim().toLowerCase();

export const createMemoryPersistence = (): PersistenceAdapter => {
  const usersById = new Map<string, StoredUser>();
  const userIdsByEmail = new Map<string, string>();
  const workspacesById = new Map<string, Workspace>();
  const workspaceIdsBySlug = new Map<string, string>();
  const membershipsByKey = new Map<string, WorkspaceMembership>();
  const sessionsById = new Map<string, SessionRecord>();
  const sessionIdsByToken = new Map<string, string>();
  const peopleById = new Map<string, Person>();
  const programsById = new Map<string, Program>();
  const personIdByWorkspaceAndEmail = new Map<string, string>();
  const projectsById = new Map<string, Project>();
  const sprintsById = new Map<string, Sprint>();
  const issuesById = new Map<string, Issue>();
  const weeklyPlansById = new Map<string, WeeklyPlan>();
  const weeklyRetrosById = new Map<string, WeeklyRetro>();
  const weeklyReviewsById = new Map<string, WeeklyReview>();
  const standupsById = new Map<string, Standup>();
  const commentsById = new Map<string, Comment>();
  const activityEntriesById = new Map<string, ActivityEntry>();
  const auditEntriesById = new Map<string, AuditEntry>();

  const membershipKey = (userId: string, workspaceId: string): string => `${userId}:${workspaceId}`;
  const personEmailKey = (workspaceId: EntityId, email: string): string => `${workspaceId}:${normalizeEmail(email)}`;

  const storePerson = (person: Person): void => {
    const existingPerson = peopleById.get(person.id);
    if (existingPerson !== undefined) {
      personIdByWorkspaceAndEmail.delete(personEmailKey(existingPerson.workspaceId, existingPerson.email));
    }

    peopleById.set(person.id, person);
    if (person.deletedAt === null) {
      personIdByWorkspaceAndEmail.set(personEmailKey(person.workspaceId, person.email), person.id);
    }
  };

  const listWorkspacePeople = (workspaceId: EntityId): Person[] => Array.from(peopleById.values())
    .filter((person) => person.workspaceId === workspaceId && person.deletedAt === null)
    .sort((left, right) => left.fullName.localeCompare(right.fullName));

  const assertPersonExists = (workspaceId: EntityId, personId: EntityId): Person => {
    const person = peopleById.get(personId);
    if (person === undefined || person.workspaceId !== workspaceId || person.deletedAt !== null) {
      throw new Error('Person not found for workspace.');
    }

    return person;
  };

  const assertProgramExists = (workspaceId: EntityId, programId: EntityId): Program => {
    const program = programsById.get(programId);
    if (program === undefined || program.workspaceId !== workspaceId || program.deletedAt !== null) {
      throw new Error('Program not found for workspace.');
    }

    return program;
  };

  const getProjectOrThrow = (workspaceId: EntityId, projectId: EntityId): Project => {
    const project = projectsById.get(projectId);
    if (project === undefined || project.workspaceId !== workspaceId || project.deletedAt !== null) {
      throw new Error('Project not found for workspace.');
    }

    return project;
  };

  const getSprintOrThrow = (workspaceId: EntityId, sprintId: EntityId): Sprint => {
    const sprint = sprintsById.get(sprintId);
    if (sprint === undefined || sprint.workspaceId !== workspaceId || sprint.deletedAt !== null) {
      throw new Error('Sprint not found for workspace.');
    }

    return sprint;
  };

  const getIssueOrThrow = (workspaceId: EntityId, issueId: EntityId): Issue => {
    const issue = issuesById.get(issueId);
    if (issue === undefined || issue.workspaceId !== workspaceId || issue.deletedAt !== null) {
      throw new Error('Issue not found for workspace.');
    }

    return issue;
  };

  const assertCommentParentEntityExists = (
    workspaceId: EntityId,
    parentEntityType: CommentParentEntityType,
    parentEntityId: EntityId,
  ): void => {
    switch (parentEntityType) {
      case 'program':
        assertProgramExists(workspaceId, parentEntityId);
        return;
      case 'project':
        getProjectOrThrow(workspaceId, parentEntityId);
        return;
      case 'issue':
        getIssueOrThrow(workspaceId, parentEntityId);
        return;
      case 'sprint':
        getSprintOrThrow(workspaceId, parentEntityId);
        return;
      case 'weekly_plan': {
        const weeklyPlan = weeklyPlansById.get(parentEntityId);
        if (weeklyPlan === undefined || weeklyPlan.workspaceId !== workspaceId || weeklyPlan.deletedAt !== null) {
          throw new Error('Weekly plan not found for workspace.');
        }
        return;
      }
      case 'weekly_retro': {
        const weeklyRetro = weeklyRetrosById.get(parentEntityId);
        if (weeklyRetro === undefined || weeklyRetro.workspaceId !== workspaceId || weeklyRetro.deletedAt !== null) {
          throw new Error('Weekly retro not found for workspace.');
        }
        return;
      }
      case 'weekly_review': {
        const weeklyReview = weeklyReviewsById.get(parentEntityId);
        if (weeklyReview === undefined || weeklyReview.workspaceId !== workspaceId || weeklyReview.deletedAt !== null) {
          throw new Error('Weekly review not found for workspace.');
        }
        return;
      }
      case 'standup': {
        const standup = standupsById.get(parentEntityId);
        if (standup === undefined || standup.workspaceId !== workspaceId || standup.deletedAt !== null) {
          throw new Error('Standup not found for workspace.');
        }
        return;
      }
      case 'wiki_page':
        throw new Error('Comments for wiki pages are not supported by memory persistence.');
      default: {
        const exhaustiveCheck: never = parentEntityType;
        throw new Error(`Unsupported comment parent entity type: ${exhaustiveCheck}`);
      }
    }
  };

  const assertCommentParentRelationship = (
    workspaceId: EntityId,
    input: Pick<Comment, 'parentEntityType' | 'parentEntityId'> & { parentCommentId: EntityId | null },
  ): void => {
    assertCommentParentEntityExists(workspaceId, input.parentEntityType, input.parentEntityId);

    if (input.parentCommentId === null) {
      return;
    }

    const parentComment = commentsById.get(input.parentCommentId);
    if (parentComment === undefined || parentComment.workspaceId !== workspaceId || parentComment.deletedAt !== null) {
      throw new Error('Parent comment not found for workspace.');
    }
    if (parentComment.parentEntityType !== input.parentEntityType || parentComment.parentEntityId !== input.parentEntityId) {
      throw new Error('Parent comment must belong to the same parent entity.');
    }
  };

  const assertIssueRelationships = (
    workspaceId: EntityId,
    input: Pick<CreateIssueInput, 'programId' | 'projectId' | 'sprintId' | 'assigneePersonId' | 'parentIssueId'>,
    existingIssueId: EntityId | null = null,
  ): void => {
    assertProgramExists(workspaceId, input.programId);

    if (input.projectId !== null) {
      const project = getProjectOrThrow(workspaceId, input.projectId);
      if (project.programId !== input.programId) {
        throw new Error('Issue project must belong to the same program as the issue.');
      }
    }

    if (input.sprintId !== null) {
      const sprint = getSprintOrThrow(workspaceId, input.sprintId);
      if (sprint.programId !== input.programId) {
        throw new Error('Issue sprint must belong to the same program as the issue.');
      }
    }

    if (input.assigneePersonId !== null) {
      assertPersonExists(workspaceId, input.assigneePersonId);
    }

    if (input.parentIssueId !== null) {
      const parentIssue = getIssueOrThrow(workspaceId, input.parentIssueId);
      if (parentIssue.id === existingIssueId) {
        throw new Error('Issue cannot be its own parent.');
      }
      if (parentIssue.programId !== input.programId) {
        throw new Error('Parent issue must belong to the same program as the issue.');
      }
      if (input.projectId !== null && parentIssue.projectId !== null && parentIssue.projectId !== input.projectId) {
        throw new Error('Parent issue must belong to the same project as the issue when both are assigned to projects.');
      }
    }
  };

  const assertIssueFields = (
    currentStatus: IssueStatus | null,
    input: Pick<CreateIssueInput, 'title' | 'description' | 'status' | 'estimatePoints' | 'dueDate' | 'rejectionReason'>,
  ): string | null => {
    if (input.title.trim().length === 0) {
      throw new Error('Issue title is required.');
    }

    if (input.description.trim().length === 0) {
      throw new Error('Issue description is required.');
    }

    if (input.estimatePoints !== null && (!Number.isInteger(input.estimatePoints) || input.estimatePoints < 0)) {
      throw new Error('estimatePoints must be null or a non-negative integer.');
    }

    if (input.dueDate !== null && Number.isNaN(Date.parse(input.dueDate))) {
      throw new Error('dueDate must be null or a valid ISO timestamp.');
    }

    const rejectionReason = input.rejectionReason?.trim() ?? '';
    if (input.status === 'cancelled' && rejectionReason.length === 0) {
      throw new Error('A rejectionReason is required when cancelling an issue.');
    }
    if (input.status !== 'cancelled' && rejectionReason.length > 0) {
      throw new Error('rejectionReason is only allowed for cancelled issues.');
    }

    if (currentStatus !== null) {
      assertIssueStatusTransition(currentStatus, input.status);
    }

    if (currentStatus === 'cancelled' && input.status === 'cancelled') {
      throw new Error('Cancelled issues cannot be updated.');
    }

    return rejectionReason.length > 0 ? rejectionReason : null;
  };

  const assertWeeklyArtifactRelationships = (workspaceId: EntityId, sprintId: EntityId, personId: EntityId): void => {
    const sprint = getSprintOrThrow(workspaceId, sprintId);
    assertProgramExists(workspaceId, sprint.programId);
    assertPersonExists(workspaceId, personId);
  };

  const assertWeeklyArtifactDocument = (value: string, fieldName: string): void => {
    if (value.trim().length === 0) {
      throw new Error(`${fieldName} is required.`);
    }
  };

  const assertConfidencePercent = (confidencePercent: number): void => {
    if (!Number.isInteger(confidencePercent) || confidencePercent < 0 || confidencePercent > 100) {
      throw new Error('confidencePercent must be an integer between 0 and 100.');
    }
  };

  const assertReviewRating = (rating: WeeklyReview['rating']): void => {
    if (rating === null) {
      return;
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error('rating must be null or an integer between 1 and 5.');
    }
  };

  const assertPlanValidated = (planValidated: WeeklyReview['planValidated']): void => {
    if (planValidated !== null && typeof planValidated !== 'boolean') {
      throw new Error('planValidated must be null or a boolean.');
    }
  };

  const createPendingApproval = (): ApprovalCapable['approval'] => ({
    state: 'pending',
    currentVersion: 1,
    lastApproved: null,
    changesRequestedByPersonId: null,
    changesRequestedAt: null,
    changeRequestReason: null,
  });

  const weeklyPlanContentMatches = (left: WeeklyPlan, right: WeeklyPlan): boolean => (
    left.plan === right.plan
    && left.successCriteria === right.successCriteria
    && left.confidencePercent === right.confidencePercent
    && left.visibility === right.visibility
    && left.deletedAt === right.deletedAt
  );

  const normalizeWeeklyPlanApproval = (
    weeklyPlan: WeeklyPlan,
    previousWeeklyPlan: WeeklyPlan | null = null,
  ): WeeklyPlan['approval'] => {
    const { approval } = weeklyPlan;
    const lastApproved = approval.lastApproved;

    if (lastApproved === null) {
      return {
        ...approval,
        currentVersion: 1,
      };
    }

    const approvedVersion = lastApproved.approvedVersion;
    const importedApprovedPlan = approval.state === 'approved';
    const planChangedSinceApproval = importedApprovedPlan
      && approval.currentVersion <= approvedVersion
      && (
        weeklyPlan.updatedAt > lastApproved.approvedAt
        || weeklyPlan.updatedByPersonId !== lastApproved.approverPersonId
      );
    const reseededApprovedPlanChanged = importedApprovedPlan
      && previousWeeklyPlan !== null
      && !weeklyPlanContentMatches(previousWeeklyPlan, weeklyPlan);
    const importedApprovedSnapshot = importedApprovedPlan
      && approval.currentVersion <= approvedVersion
      && previousWeeklyPlan === null
      && weeklyPlan.updatedAt <= lastApproved.approvedAt
      && weeklyPlan.updatedByPersonId === lastApproved.approverPersonId;

    if (planChangedSinceApproval || reseededApprovedPlanChanged) {
      return {
        ...approval,
        state: 'changed_since_approved',
        currentVersion: Math.max(approval.currentVersion, approvedVersion + 1),
      };
    }

    if (importedApprovedSnapshot) {
      return {
        ...approval,
        state: 'approved',
        currentVersion: approvedVersion,
      };
    }

    return {
      ...approval,
      state: approval.state === 'approved' ? 'changed_since_approved' : approval.state,
      currentVersion: Math.max(approval.currentVersion, approvedVersion + 1),
    };
  };

  const applyApprovalAction = <TArtifact extends ApprovalCapable & { updatedAt: string; updatedByPersonId: EntityId | null }>(
    artifact: TArtifact,
    input: ApprovalActionInput,
  ): TArtifact => {
    const timestamp = now();

    if (input.action === 'approve') {
      return {
        ...artifact,
        approval: {
          state: 'approved',
          currentVersion: artifact.approval.currentVersion,
          lastApproved: {
            approverPersonId: input.approverPersonId,
            approvedAt: timestamp,
            approvedVersion: artifact.approval.currentVersion,
          },
          changesRequestedByPersonId: null,
          changesRequestedAt: null,
          changeRequestReason: null,
        },
        updatedAt: timestamp,
        updatedByPersonId: input.approverPersonId,
      };
    }

    const comment = input.comment?.trim() ?? '';
    if (comment.length === 0) {
      throw new Error('A comment is required when requesting changes.');
    }

    return {
      ...artifact,
      approval: {
        state: 'changes_requested',
        currentVersion: artifact.approval.currentVersion,
        lastApproved: artifact.approval.lastApproved,
        changesRequestedByPersonId: input.approverPersonId,
        changesRequestedAt: timestamp,
        changeRequestReason: comment,
      },
      updatedAt: timestamp,
      updatedByPersonId: input.approverPersonId,
    };
  };

  const assertUniqueWeeklyArtifact = <TArtifact extends { workspaceId: EntityId; sprintId: EntityId; personId: EntityId; deletedAt: string | null }>(
    items: readonly TArtifact[],
    workspaceId: EntityId,
    sprintId: EntityId,
    personId: EntityId,
    label: string,
  ): void => {
    const existing = items.find(
      (artifact) => artifact.workspaceId === workspaceId && artifact.sprintId === sprintId && artifact.personId === personId && artifact.deletedAt === null,
    );
    if (existing !== undefined) {
      throw new Error(`Only one ${label} is allowed per person per sprint.`);
    }
  };

  const listWorkspaceSprints = (workspaceId: EntityId): Sprint[] => Array.from(sprintsById.values())
    .filter((sprint) => sprint.workspaceId === workspaceId && sprint.deletedAt === null)
    .sort(compareByDateThenNumber);

  const listWeeklyPlansForSprint = (workspaceId: EntityId, sprintId: EntityId): WeeklyPlan[] => Array.from(weeklyPlansById.values())
    .filter((plan) => plan.workspaceId === workspaceId && plan.sprintId === sprintId && plan.deletedAt === null)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  const listWeeklyRetrosForSprint = (workspaceId: EntityId, sprintId: EntityId): WeeklyRetro[] => Array.from(weeklyRetrosById.values())
    .filter((retro) => retro.workspaceId === workspaceId && retro.sprintId === sprintId && retro.deletedAt === null)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  const listWeeklyReviewsForSprint = (workspaceId: EntityId, sprintId: EntityId): WeeklyReview[] => Array.from(weeklyReviewsById.values())
    .filter((review) => review.workspaceId === workspaceId && review.sprintId === sprintId && review.deletedAt === null)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  const listWeeklyArtifacts = <TArtifact extends { workspaceId: EntityId; sprintId: EntityId; personId: EntityId; deletedAt: string | null; createdAt: string }>(
    items: ReadonlyMap<string, TArtifact>,
    workspaceId: EntityId,
    filter: WeeklyArtifactFilter,
  ): TArtifact[] => Array.from(items.values())
    .filter((artifact) => artifact.workspaceId === workspaceId && artifact.deletedAt === null)
    .filter((artifact) => matchesWeeklyArtifactFilter(artifact, filter))
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  const buildMyWeekSummary = (personId: EntityId, sprint: Sprint): MyWeekSprintSummary => {
    const program = programsById.get(sprint.programId);
    if (program === undefined) {
      throw new Error('Sprint program missing from in-memory persistence.');
    }

    const weeklyPlan = listWeeklyPlansForSprint(sprint.workspaceId, sprint.id)
      .find((plan) => plan.personId === personId) ?? null;
    const weeklyRetro = listWeeklyRetrosForSprint(sprint.workspaceId, sprint.id)
      .find((retro) => retro.personId === personId) ?? null;
    const weeklyReview = listWeeklyReviewsForSprint(sprint.workspaceId, sprint.id)
      .find((review) => review.personId === personId) ?? null;

    const assignedIssues = Array.from(issuesById.values())
      .filter(
        (issue) => issue.workspaceId === sprint.workspaceId
          && issue.sprintId === sprint.id
          && issue.assigneePersonId === personId
          && issue.deletedAt === null,
      )
      .sort((left, right) => left.title.localeCompare(right.title));

    const standups = Array.from(standupsById.values())
      .filter(
        (standup) => standup.workspaceId === sprint.workspaceId
          && standup.personId === personId
          && standup.deletedAt === null
          && isStandupInSprintWindow(standup, sprint),
      )
      .sort((left, right) => {
        const dateComparison = left.standupForDate.localeCompare(right.standupForDate);
        if (dateComparison !== 0) {
          return dateComparison;
        }

        return left.id.localeCompare(right.id);
      });

    void weeklyRetro;
    void weeklyReview;

    return {
      sprint,
      program,
      weeklyPlan,
      assignedIssues,
      standups,
    };
  };

  const listWorkspaceComments = (workspaceId: EntityId): Comment[] => Array.from(commentsById.values())
    .filter((comment) => comment.workspaceId === workspaceId && comment.deletedAt === null)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));

  const listWorkspaceActivityEntries = (workspaceId: EntityId): ActivityEntry[] => Array.from(activityEntriesById.values())
    .filter((entry) => entry.workspaceId === workspaceId && entry.deletedAt === null)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));

  const listWorkspaceAuditEntries = (workspaceId: EntityId): AuditEntry[] => Array.from(auditEntriesById.values())
    .filter((entry) => entry.workspaceId === workspaceId && entry.deletedAt === null)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));

  const matchesCollaborationFilter = (
    entry: Pick<ActivityEntry, 'entityType' | 'entityId' | 'actorPersonId'>,
    filter: CollaborationActivityFilter,
  ): boolean => {
    if (filter.entityType !== undefined && entry.entityType !== filter.entityType) {
      return false;
    }
    if (filter.entityId !== undefined && entry.entityId !== filter.entityId) {
      return false;
    }
    if (filter.actorPersonId !== undefined && entry.actorPersonId !== filter.actorPersonId) {
      return false;
    }

    return true;
  };

  const buildWeeklyArtifactDetail = <TArtifact extends ApprovalCapable>(
    artifact: TArtifact,
    comments: Comment[],
  ): WeeklyArtifactDetailResponse<TArtifact> => ({
    artifact,
    approval: artifact.approval,
    comments,
  });

  const getHealthStatus = async () => ({
    ok: true,
    adapter: memoryPersistenceMetadata,
  });

  const createPlanningCoreModule = (
    data: SeedPlanningSnapshotInput['core'],
  ): PersistenceSeedModules['core'] => ({
    kind: 'planning-core',
    data: data ?? {},
  });

  const createWeeklyArtifactsModule = (
    data: SeedPlanningSnapshotInput['weeklyArtifacts'],
  ): PersistenceSeedModules['weeklyArtifacts'] => ({
    kind: 'weekly-artifacts',
    data: data ?? {},
  });

  const mergeSeedField = (
    moduleValue: unknown,
    legacyValue: unknown,
  ): unknown => {
    if (moduleValue !== undefined && legacyValue !== undefined && Array.isArray(moduleValue) && Array.isArray(legacyValue)) {
      return [...legacyValue, ...moduleValue];
    }

    return moduleValue ?? legacyValue;
  };

  const mergeSeedModuleData = <TData extends Record<string, unknown>>(
    moduleData: TData | undefined,
    legacyData: TData,
  ): TData => {
    const mergedData = { ...legacyData } as Record<string, unknown>;

    if (moduleData === undefined) {
      return mergedData as TData;
    }

    for (const [key, value] of Object.entries(moduleData)) {
      mergedData[key] = mergeSeedField(value, mergedData[key]);
    }

    return mergedData as TData;
  };

  const resolveSeedModule = <TModule extends { readonly data: TData }, TData extends Record<string, unknown>>(
    moduleInput: TModule | undefined,
    legacyInput: TModule,
  ): TModule => {
    if (moduleInput === undefined) {
      return legacyInput;
    }

    return {
      ...legacyInput,
      ...moduleInput,
      data: mergeSeedModuleData(moduleInput.data, legacyInput.data),
    };
  };

  const getSeedModules = (input: SeedPlanningSnapshotInput): PersistenceSeedModules => {
    const legacyCoreModule = createPlanningCoreModule(input.core);
    const legacyWeeklyArtifactsModule = createWeeklyArtifactsModule(input.weeklyArtifacts);

    return {
      core: resolveSeedModule(input.modules?.core, legacyCoreModule),
      weeklyArtifacts: resolveSeedModule(input.modules?.weeklyArtifacts, legacyWeeklyArtifactsModule),
    };
  };

  return {
    ...memoryPersistenceMetadata,
    async isHealthy() {
      return (await getHealthStatus()).ok;
    },
    getHealthStatus,
    async findUserByEmail(email) {
      const userId = userIdsByEmail.get(email.toLowerCase());
      if (userId === undefined) {
        return null;
      }

      return usersById.get(userId)?.account ?? null;
    },
    async findUserById(userId) {
      return usersById.get(userId)?.account ?? null;
    },
    async getPasswordHash(userId) {
      return usersById.get(userId)?.passwordHash ?? null;
    },
    async createUser(input) {
      const normalizedEmail = normalizeEmail(input.email);
      const existingId = userIdsByEmail.get(normalizedEmail);
      if (existingId !== undefined) {
        throw new Error('User email must be unique.');
      }

      const id = createId('user');
      const account: UserAccount = {
        id,
        email: normalizedEmail,
        displayName: input.displayName,
        lastActiveAt: null,
        createdByPersonId: null,
        updatedByPersonId: null,
      };
      usersById.set(id, { account, passwordHash: input.passwordHash });
      userIdsByEmail.set(normalizedEmail, id);
      return account;
    },
    async findWorkspaceBySlug(slug) {
      const workspaceId = workspaceIdsBySlug.get(slug);
      if (workspaceId === undefined) {
        return null;
      }
      return workspacesById.get(workspaceId) ?? null;
    },
    async findWorkspaceById(workspaceId) {
      return workspacesById.get(workspaceId) ?? null;
    },
    async createWorkspace(input) {
      const existingId = workspaceIdsBySlug.get(input.slug);
      if (existingId !== undefined) {
        throw new Error('Workspace slug must be unique.');
      }

      const timestamp = now();
      const workspaceId = createId('workspace');
      const workspace: Workspace = {
        id: workspaceId,
        workspaceId,
        name: input.name,
        slug: input.slug,
        defaultTimezone: 'UTC',
        visibility: 'workspace',
        createdAt: timestamp,
        updatedAt: timestamp,
        deletedAt: null,
        createdByPersonId: null,
        updatedByPersonId: null,
      };
      workspacesById.set(workspace.id, workspace);
      workspaceIdsBySlug.set(workspace.slug, workspace.id);
      return workspace;
    },
    async createMembership(userId, workspaceId, role) {
      const key = membershipKey(userId, workspaceId);
      const existing = membershipsByKey.get(key);
      if (existing !== undefined) {
        return existing;
      }

      const timestamp = now();
      const membership: WorkspaceMembership = {
        id: createId('membership'),
        userId,
        workspaceId,
        role,
        status: 'active',
        invitedByPersonId: null,
        joinedAt: timestamp,
        visibility: 'workspace',
        createdAt: timestamp,
        updatedAt: timestamp,
        deletedAt: null,
        createdByPersonId: null,
        updatedByPersonId: null,
      };
      membershipsByKey.set(key, membership);
      return membership;
    },
    async findMembership(userId, workspaceId) {
      return membershipsByKey.get(membershipKey(userId, workspaceId)) ?? null;
    },
    async updateMembership(membership) {
      membershipsByKey.set(membershipKey(membership.userId, membership.workspaceId), membership);
      return membership;
    },
    async listMembershipsForUser(userId) {
      return Array.from(membershipsByKey.values()).filter((membership) => membership.userId === userId && membership.deletedAt === null);
    },
    async createSession(session) {
      sessionsById.set(session.sessionId, session);
      sessionIdsByToken.set(session.sessionToken, session.sessionId);
      return session;
    },
    async findSessionByToken(sessionToken) {
      const sessionId = sessionIdsByToken.get(sessionToken);
      if (sessionId === undefined) {
        return null;
      }
      return sessionsById.get(sessionId) ?? null;
    },
    async updateSession(session) {
      sessionsById.set(session.sessionId, session);
      sessionIdsByToken.set(session.sessionToken, session.sessionId);
      return session;
    },
    async revokeSession(sessionId, revokedAt) {
      const session = sessionsById.get(sessionId);
      if (session === undefined) {
        return;
      }
      sessionsById.set(sessionId, { ...session, revokedAt });
    },
    async countPeopleInWorkspace(workspaceId) {
      return listWorkspacePeople(workspaceId).length;
    },
    async countProgramsInWorkspace(workspaceId) {
      return Array.from(programsById.values()).filter((program) => program.workspaceId === workspaceId && program.deletedAt === null).length;
    },
    async listPeople(workspaceId, query) {
      const directory = await this.listPeopleDirectory(workspaceId, query);
      return directory.items.map((entry) => entry.person);
    },
    async listPeopleDirectory(workspaceId, query) {
      const normalizedSearch = query.search === null ? null : normalizeSearch(query.search);
      const filteredPeople = listWorkspacePeople(workspaceId).filter((person) => {
        if (!query.includeHidden && !person.isDirectoryVisible) {
          return false;
        }
        if (query.managerPersonId !== null && person.reportsToPersonId !== query.managerPersonId) {
          return false;
        }
        const requestedUserAccountId = person.userAccount?.userId ?? null;
        const userAccount = requestedUserAccountId === null ? null : usersById.get(requestedUserAccountId)?.account ?? null;
        const accountLinkStatus: DirectoryAccountLinkStatus = requestedUserAccountId === null ? 'unlinked' : userAccount === null ? 'unresolved' : 'linked';
        if (query.userAccountId !== null && requestedUserAccountId !== query.userAccountId) {
          return false;
        }
        if (query.accountLinkStatus !== null && accountLinkStatus !== query.accountLinkStatus) {
          return false;
        }
        if (normalizedSearch !== null && normalizedSearch.length > 0) {
          return person.fullName.toLowerCase().includes(normalizedSearch) || person.email.toLowerCase().includes(normalizedSearch);
        }
        return true;
      });

      const pagedPeople = applyPage(filteredPeople, query.cursor, query.limit);
      const items = pagedPeople.map((person) => {
        const requestedUserAccountId = person.userAccount?.userId ?? null;
        const userAccount = requestedUserAccountId === null ? null : usersById.get(requestedUserAccountId)?.account ?? null;
        const linkStatus: DirectoryAccountLinkStatus = requestedUserAccountId === null ? 'unlinked' : userAccount === null ? 'unresolved' : 'linked';
        const manager = person.reportsToPersonId === null ? null : peopleById.get(person.reportsToPersonId) ?? null;
        return {
          person,
          manager: manager?.deletedAt === null ? manager : null,
          userAccount,
          account: {
            requestedUserAccountRef: person.userAccount,
            resolvedUserAccountId: userAccount?.id ?? null,
            linkStatus,
          },
        };
      });

      const linkedUserAccountIds = Array.from(new Set(
        filteredPeople.flatMap((person) => {
          const resolvedUserAccountId = person.userAccount?.userId ?? null;
          if (resolvedUserAccountId === null || usersById.get(resolvedUserAccountId) === undefined) {
            return [];
          }
          return [resolvedUserAccountId];
        }),
      ));
      const unresolvedUserAccountRefs = filteredPeople.flatMap((person) => {
        const requestedUserAccountRef = person.userAccount;
        if (requestedUserAccountRef === null || usersById.get(requestedUserAccountRef.userId) !== undefined) {
          return [];
        }
        return [requestedUserAccountRef];
      });
      return {
        items,
        nextCursor: getNextCursor(filteredPeople.length, query.cursor, items.length),
        totalCount: filteredPeople.length,
        appliedQuery: {
          ...query,
          search: normalizedSearch,
        },
        includedHidden: query.includeHidden,
        accountSummary: {
          linkedUserAccountIds,
          unresolvedUserAccountRefs,
          unlinkedPeopleCount: filteredPeople.filter((person) => person.userAccount === null).length,
        },
      } satisfies TeamDirectoryResponse;
    },
    async getPerson(workspaceId, personId) {
      const person = peopleById.get(personId);
      if (person === undefined || person.workspaceId !== workspaceId || person.deletedAt !== null) {
        return null;
      }
      return person;
    },
    async createPerson(workspaceId, input) {
      const requestedUserAccountId = input.userAccount?.userId ?? null;
      if (requestedUserAccountId !== null) {
        const requestedUser = usersById.get(requestedUserAccountId);
        if (requestedUser === undefined) {
          throw new Error('User account not found.');
        }
        if (!membershipsByKey.has(membershipKey(requestedUserAccountId, workspaceId))) {
          throw new Error('User account must belong to workspace.');
        }
      }
      if (input.reportsToPersonId !== null) {
        assertPersonExists(workspaceId, input.reportsToPersonId);
      }
      if (input.createdByPersonId !== null) {
        assertPersonExists(workspaceId, input.createdByPersonId);
      }
      if (!Number.isFinite(input.capacityHoursPerWeek)) {
        throw new Error('Person capacity must be a finite number.');
      }
      if (!Number.isInteger(input.capacityHoursPerWeek)) {
        throw new Error('Person capacity must be an integer.');
      }
      if (input.capacityHoursPerWeek < 0) {
        throw new Error('Person capacity must be non-negative.');
      }

      const normalizedEmail = normalizeEmail(input.email);
      if (normalizedEmail.length === 0) {
        throw new Error('Person email is required.');
      }
      const fullName = input.fullName.trim();
      if (fullName.length === 0) {
        throw new Error('Person full name is required.');
      }
      if (personIdByWorkspaceAndEmail.has(personEmailKey(workspaceId, normalizedEmail))) {
        throw new Error('Person email must be unique within workspace.');
      }

      const timestamp = now();
      const person: Person = {
        id: createId('person'),
        workspaceId,
        userAccount: input.userAccount,
        userId: requestedUserAccountId,
        email: normalizedEmail,
        fullName,
        title: input.title,
        roleLabel: input.roleLabel,
        isDirectoryVisible: input.isDirectoryVisible ?? true,
        capacityHoursPerWeek: Math.trunc(input.capacityHoursPerWeek),
        reportsToPersonId: input.reportsToPersonId,
        visibility: 'workspace',
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: input.createdByPersonId,
        updatedByPersonId: input.createdByPersonId,
      };
      storePerson(person);
      return person;
    },
    async listPrograms(workspaceId) {
      return Array.from(programsById.values())
        .filter((program) => program.workspaceId === workspaceId && program.deletedAt === null)
        .sort((left, right) => left.name.localeCompare(right.name));
    },
    async listSprints(workspaceId, query) {
      const filtered = listWorkspaceSprints(workspaceId).filter((sprint) => {
        if (query.programId !== null && sprint.programId !== query.programId) {
          return false;
        }
        if (query.status !== null && sprint.status !== query.status) {
          return false;
        }
        return true;
      });
      return applyPage(filtered, query.cursor, query.limit);
    },
    async getSprint(workspaceId, sprintId) {
      const sprint = sprintsById.get(sprintId);
      if (sprint === undefined || sprint.workspaceId !== workspaceId || sprint.deletedAt !== null) {
        return null;
      }
      return sprint;
    },
    async createSprint(workspaceId, input) {
      assertProgramExists(workspaceId, input.programId);
      assertValidSprintWindow(input.startsAt, input.endsAt);
      const duplicate = Array.from(sprintsById.values()).find(
        (sprint) => sprint.workspaceId === workspaceId
          && sprint.programId === input.programId
          && sprint.sprintNumber === input.sprintNumber
          && sprint.deletedAt === null,
      );
      if (duplicate !== undefined) {
        throw new Error('Sprint number must be unique within a program.');
      }

      const timestamp = now();
      const sprint: Sprint = {
        id: createId('sprint'),
        workspaceId,
        programId: input.programId,
        name: input.name,
        sprintNumber: input.sprintNumber,
        status: 'planning',
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        visibility: input.visibility,
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: null,
        updatedByPersonId: null,
      };
      sprintsById.set(sprint.id, sprint);
      return sprint;
    },
    async updateSprint(workspaceId, sprintId, input) {
      const existing = await this.getSprint(workspaceId, sprintId);
      if (existing === null) {
        return null;
      }

      assertValidSprintWindow(input.startsAt, input.endsAt);
      const duplicate = Array.from(sprintsById.values()).find(
        (sprint) => sprint.id !== existing.id
          && sprint.workspaceId === workspaceId
          && sprint.programId === existing.programId
          && sprint.sprintNumber === input.sprintNumber
          && sprint.deletedAt === null,
      );
      if (duplicate !== undefined) {
        throw new Error('Sprint number must be unique within a program.');
      }

      const updated: Sprint = {
        ...existing,
        name: input.name,
        sprintNumber: input.sprintNumber,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        visibility: input.visibility,
        updatedAt: now(),
      };
      sprintsById.set(updated.id, updated);
      return updated;
    },
    async updateSprintStatus(workspaceId, sprintId, status) {
      const existing = await this.getSprint(workspaceId, sprintId);
      if (existing === null) {
        return null;
      }
      assertStatusTransition(existing.status, status);

      if (existing.status === status) {
        return existing;
      }

      if (status === 'active') {
        const activeInProgram = Array.from(sprintsById.values()).find(
          (sprint) => sprint.id !== existing.id
            && sprint.workspaceId === workspaceId
            && sprint.programId === existing.programId
            && sprint.status === 'active'
            && sprint.deletedAt === null,
        );
        if (activeInProgram !== undefined) {
          throw new Error('Program already has an active sprint. Complete it before activating another sprint.');
        }
      }

      const updated: Sprint = {
        ...existing,
        status,
        updatedAt: now(),
      };
      sprintsById.set(updated.id, updated);
      return updated;
    },
    async listIssues(workspaceId, query: IssueListQuery) {
      const items = Array.from(issuesById.values()).filter(
        (issue) => issue.workspaceId === workspaceId && matchesIssueQuery(issue, query),
      );
      return applyPage(items, query.cursor, query.limit);
    },
    async getIssue(workspaceId, issueId) {
      const issue = issuesById.get(issueId);
      if (issue === undefined || issue.workspaceId !== workspaceId || issue.deletedAt !== null) {
        return null;
      }
      return issue;
    },
    async getIssueDetail(workspaceId, issueId) {
      const issue = await this.getIssue(workspaceId, issueId);
      if (issue === null) {
        return null;
      }

      return {
        issue,
        comments: listWorkspaceComments(workspaceId)
          .filter((comment) => comment.parentEntityType === 'issue' && comment.parentEntityId === issueId),
        auditTrail: listWorkspaceAuditEntries(workspaceId)
          .filter((entry) => entry.entityType === 'issue' && entry.entityId === issueId),
      } satisfies IssueDetailResponse;
    },
    async createIssue(workspaceId, input) {
      assertIssueRelationships(workspaceId, input);
      const normalizedRejectionReason = assertIssueFields(null, input);

      const timestamp = now();
      const issue: Issue = {
        id: createId('issue'),
        workspaceId,
        programId: input.programId,
        projectId: input.projectId,
        sprintId: input.sprintId,
        assigneePersonId: input.assigneePersonId,
        parentIssueId: input.parentIssueId,
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        priority: input.priority,
        estimatePoints: input.estimatePoints,
        dueDate: input.dueDate,
        rejectionReason: normalizedRejectionReason,
        visibility: input.visibility,
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: input.actorPersonId,
        updatedByPersonId: input.actorPersonId,
      };
      issuesById.set(issue.id, issue);
      return issue;
    },
    async updateIssue(workspaceId, issueId, input) {
      const existing = await this.getIssue(workspaceId, issueId);
      if (existing === null) {
        return null;
      }

      assertIssueRelationships(workspaceId, input, issueId);
      const normalizedRejectionReason = assertIssueFields(existing.status, input);

      const updated: Issue = {
        ...existing,
        programId: input.programId,
        projectId: input.projectId,
        sprintId: input.sprintId,
        assigneePersonId: input.assigneePersonId,
        parentIssueId: input.parentIssueId,
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        priority: input.priority,
        estimatePoints: input.estimatePoints,
        dueDate: input.dueDate,
        rejectionReason: normalizedRejectionReason,
        visibility: input.visibility,
        updatedAt: now(),
        updatedByPersonId: input.actorPersonId,
      };
      issuesById.set(updated.id, updated);
      return updated;
    },
    async listIssuesForSprint(workspaceId, sprintId) {
      return Array.from(issuesById.values()).filter(
        (issue) => issue.workspaceId === workspaceId && issue.sprintId === sprintId && issue.deletedAt === null,
      );
    },
    async listComments(workspaceId, query) {
      assertCommentParentEntityExists(workspaceId, query.entityType, query.entityId);
      return listWorkspaceComments(workspaceId)
        .filter((comment) => comment.parentEntityType === query.entityType && comment.parentEntityId === query.entityId);
    },
    async createComment(workspaceId, input) {
      assertPersonExists(workspaceId, input.authorPersonId);
      assertCommentParentRelationship(workspaceId, input);

      const timestamp = now();
      const comment: Comment = {
        id: createId('comment'),
        workspaceId,
        visibility: input.visibility,
        parentEntityType: input.parentEntityType,
        parentEntityId: input.parentEntityId,
        authorPersonId: input.authorPersonId,
        parentCommentId: input.parentCommentId,
        body: input.body,
        createdAt: timestamp,
        updatedAt: timestamp,
        deletedAt: null,
        createdByPersonId: input.authorPersonId,
        updatedByPersonId: input.authorPersonId,
      };
      commentsById.set(comment.id, comment);
      return comment;
    },
    async updateComment(workspaceId, commentId, input) {
      const existing = commentsById.get(commentId);
      if (existing === undefined || existing.workspaceId !== workspaceId || existing.deletedAt !== null) {
        return null;
      }

      assertPersonExists(workspaceId, input.actorPersonId);
      const timestamp = now();
      const updated: Comment = {
        ...existing,
        body: input.body,
        updatedAt: timestamp,
        updatedByPersonId: input.actorPersonId,
      };
      commentsById.set(updated.id, updated);
      return updated;
    },
    async deleteComment(workspaceId, commentId, actorPersonId) {
      const existing = commentsById.get(commentId);
      if (existing === undefined || existing.workspaceId !== workspaceId || existing.deletedAt !== null) {
        return null;
      }

      assertPersonExists(workspaceId, actorPersonId);
      const timestamp = now();
      const deleted: Comment = {
        ...existing,
        deletedAt: timestamp,
        updatedAt: timestamp,
        updatedByPersonId: actorPersonId,
      };
      commentsById.set(deleted.id, deleted);
      return deleted;
    },
    async listActivityEntries(workspaceId, filter) {
      return listWorkspaceActivityEntries(workspaceId)
        .filter((entry) => matchesCollaborationFilter(entry, filter));
    },
    async listAuditEntries(workspaceId, filter) {
      return listWorkspaceAuditEntries(workspaceId)
        .filter((entry) => matchesCollaborationFilter(entry, filter));
    },
    async listStandupsForSprint(workspaceId, sprintId) {
      const sprint = await this.getSprint(workspaceId, sprintId);
      if (sprint === null) {
        return [];
      }

      return Array.from(standupsById.values())
        .filter(
          (standup) => standup.workspaceId === workspaceId
            && standup.deletedAt === null
            && isStandupInSprintWindow(standup, sprint),
        )
        .sort((left, right) => {
          const dateComparison = left.standupForDate.localeCompare(right.standupForDate);
          if (dateComparison !== 0) {
            return dateComparison;
          }

          return left.id.localeCompare(right.id);
        });
    },
    async listWeeklyPlans(workspaceId, filter) {
      return listWeeklyArtifacts(weeklyPlansById, workspaceId, filter);
    },
    async listWeeklyRetros(workspaceId, filter) {
      return listWeeklyArtifacts(weeklyRetrosById, workspaceId, filter);
    },
    async listWeeklyReviews(workspaceId, filter) {
      return listWeeklyArtifacts(weeklyReviewsById, workspaceId, filter);
    },
    async getWeeklyPlan(workspaceId, weeklyPlanId) {
      const weeklyPlan = weeklyPlansById.get(weeklyPlanId);
      if (weeklyPlan === undefined || weeklyPlan.workspaceId !== workspaceId || weeklyPlan.deletedAt !== null) {
        return null;
      }
      return weeklyPlan;
    },
    async getWeeklyPlanDetail(workspaceId, weeklyPlanId) {
      const weeklyPlan = await this.getWeeklyPlan(workspaceId, weeklyPlanId);
      if (weeklyPlan === null) {
        return null;
      }

      return buildWeeklyArtifactDetail(
        weeklyPlan,
        listWorkspaceComments(workspaceId)
          .filter((comment) => comment.parentEntityType === 'weekly_plan' && comment.parentEntityId === weeklyPlanId),
      );
    },
    async getWeeklyRetro(workspaceId, weeklyRetroId) {
      const weeklyRetro = weeklyRetrosById.get(weeklyRetroId);
      if (weeklyRetro === undefined || weeklyRetro.workspaceId !== workspaceId || weeklyRetro.deletedAt !== null) {
        return null;
      }
      return weeklyRetro;
    },
    async getWeeklyRetroDetail(workspaceId, weeklyRetroId) {
      const weeklyRetro = await this.getWeeklyRetro(workspaceId, weeklyRetroId);
      if (weeklyRetro === null) {
        return null;
      }

      return buildWeeklyArtifactDetail(
        weeklyRetro,
        listWorkspaceComments(workspaceId)
          .filter((comment) => comment.parentEntityType === 'weekly_retro' && comment.parentEntityId === weeklyRetroId),
      );
    },
    async getWeeklyReview(workspaceId, weeklyReviewId) {
      const weeklyReview = weeklyReviewsById.get(weeklyReviewId);
      if (weeklyReview === undefined || weeklyReview.workspaceId !== workspaceId || weeklyReview.deletedAt !== null) {
        return null;
      }
      return weeklyReview;
    },
    async getWeeklyReviewDetail(workspaceId, weeklyReviewId) {
      const weeklyReview = await this.getWeeklyReview(workspaceId, weeklyReviewId);
      if (weeklyReview === null) {
        return null;
      }

      return buildWeeklyArtifactDetail(
        weeklyReview,
        listWorkspaceComments(workspaceId)
          .filter((comment) => comment.parentEntityType === 'weekly_review' && comment.parentEntityId === weeklyReviewId),
      );
    },
    async createWeeklyPlan(workspaceId, input) {
      assertWeeklyArtifactRelationships(workspaceId, input.sprintId, input.personId);
      if (input.actorPersonId !== null) {
        assertPersonExists(workspaceId, input.actorPersonId);
      }
      assertWeeklyArtifactDocument(input.plan, 'plan');
      assertWeeklyArtifactDocument(input.successCriteria, 'successCriteria');
      assertConfidencePercent(input.confidencePercent);
      assertUniqueWeeklyArtifact(Array.from(weeklyPlansById.values()), workspaceId, input.sprintId, input.personId, 'weekly plan');

      const timestamp = now();
      const weeklyPlan: WeeklyPlan = {
        id: createId('weekly_plan'),
        workspaceId,
        personId: input.personId,
        sprintId: input.sprintId,
        plan: input.plan,
        successCriteria: input.successCriteria,
        confidencePercent: input.confidencePercent,
        approval: createPendingApproval(),
        visibility: input.visibility,
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: input.actorPersonId,
        updatedByPersonId: input.actorPersonId,
      };
      weeklyPlansById.set(weeklyPlan.id, weeklyPlan);
      return weeklyPlan;
    },
    async createWeeklyRetro(workspaceId, input) {
      assertWeeklyArtifactRelationships(workspaceId, input.sprintId, input.personId);
      assertWeeklyArtifactDocument(input.retro, 'retro');
      assertUniqueWeeklyArtifact(Array.from(weeklyRetrosById.values()), workspaceId, input.sprintId, input.personId, 'weekly retro');

      const timestamp = now();
      const weeklyRetro: WeeklyRetro = {
        id: createId('weekly_retro'),
        workspaceId,
        personId: input.personId,
        sprintId: input.sprintId,
        retro: input.retro,
        visibility: input.visibility,
        approval: createPendingApproval(),
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: input.actorPersonId,
        updatedByPersonId: input.actorPersonId,
      };
      weeklyRetrosById.set(weeklyRetro.id, weeklyRetro);
      return weeklyRetro;
    },
    async createWeeklyReview(workspaceId, input) {
      assertWeeklyArtifactRelationships(workspaceId, input.sprintId, input.personId);
      assertWeeklyArtifactDocument(input.review, 'review');
      assertPlanValidated(input.planValidated);
      assertReviewRating(input.rating);
      assertUniqueWeeklyArtifact(Array.from(weeklyReviewsById.values()), workspaceId, input.sprintId, input.personId, 'weekly review');

      const timestamp = now();
      const weeklyReview: WeeklyReview = {
        id: createId('weekly_review'),
        workspaceId,
        personId: input.personId,
        sprintId: input.sprintId,
        review: input.review,
        planValidated: input.planValidated,
        rating: input.rating,
        visibility: input.visibility,
        approval: createPendingApproval(),
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: input.actorPersonId,
        updatedByPersonId: input.actorPersonId,
      };
      weeklyReviewsById.set(weeklyReview.id, weeklyReview);
      return weeklyReview;
    },
    async createStandup(workspaceId, input: StandupCreateInput) {
      assertPersonExists(workspaceId, input.personId);
      if (input.sprintId !== null) {
        getSprintOrThrow(workspaceId, input.sprintId);
      }
      assertWeeklyArtifactDocument(input.yesterday, 'yesterday');
      assertWeeklyArtifactDocument(input.today, 'today');
      assertWeeklyArtifactDocument(input.blockers, 'blockers');
      standupsById.set(input.id, input);
      return input;
    },
    async approveWeeklyPlan(workspaceId, weeklyPlanId, input: ApprovalActionInput) {
      const existing = await this.getWeeklyPlan(workspaceId, weeklyPlanId);
      if (existing === null) {
        return null;
      }

      assertPersonExists(workspaceId, input.approverPersonId);
      const updated = applyApprovalAction(existing, input);
      weeklyPlansById.set(updated.id, updated);
      return updated;
    },
    async approveWeeklyRetro(workspaceId, weeklyRetroId, input: ApprovalActionInput) {
      const existing = await this.getWeeklyRetro(workspaceId, weeklyRetroId);
      if (existing === null) {
        return null;
      }

      assertPersonExists(workspaceId, input.approverPersonId);
      const updated = applyApprovalAction(existing, input);
      weeklyRetrosById.set(updated.id, updated);
      return updated;
    },
    async approveWeeklyReview(workspaceId, weeklyReviewId, input: ApprovalActionInput) {
      const existing = await this.getWeeklyReview(workspaceId, weeklyReviewId);
      if (existing === null) {
        return null;
      }

      assertPersonExists(workspaceId, input.approverPersonId);
      const updated = applyApprovalAction(existing, input);
      weeklyReviewsById.set(updated.id, updated);
      return updated;
    },
    async getSprintDetail(workspaceId, sprintId) {
      const sprint = await this.getSprint(workspaceId, sprintId);
      if (sprint === null) {
        return null;
      }

      return {
        sprint,
        issues: [...await this.listIssuesForSprint(workspaceId, sprintId)],
        standups: [...await this.listStandupsForSprint(workspaceId, sprintId)],
      } satisfies SprintDetailResponse;
    },
    async getMyWeek(workspaceId, personId) {
      const relevantSprints = listWorkspaceSprints(workspaceId).filter((sprint) => sprint.status === 'active' || sprint.status === 'planning');

      return {
        personId,
        active: relevantSprints.filter((sprint) => sprint.status === 'active').map((sprint) => buildMyWeekSummary(personId, sprint)),
        planning: relevantSprints.filter((sprint) => sprint.status === 'planning').map((sprint) => buildMyWeekSummary(personId, sprint)),
      } satisfies MyWeekResponse;
    },
    async seedPlanningSnapshot(input: SeedPlanningSnapshotInput) {
      const modules = getSeedModules(input);

      for (const person of modules.core.data.people ?? []) {
        storePerson(person);
      }
      for (const program of modules.core.data.programs ?? []) {
        programsById.set(program.id, program);
      }
      for (const project of modules.core.data.projects ?? []) {
        projectsById.set(project.id, project);
      }
      for (const sprint of modules.core.data.sprints ?? []) {
        sprintsById.set(sprint.id, sprint);
      }
      for (const issue of modules.core.data.issues ?? []) {
        issuesById.set(issue.id, issue);
      }
      for (const activityEntry of modules.core.data.activityEntries ?? []) {
        activityEntriesById.set(activityEntry.id, activityEntry);
      }
      for (const auditEntry of modules.core.data.auditEntries ?? []) {
        auditEntriesById.set(auditEntry.id, auditEntry);
      }
      for (const weeklyPlan of modules.weeklyArtifacts.data.weeklyPlans ?? []) {
        const previousWeeklyPlan = weeklyPlansById.get(weeklyPlan.id) ?? null;
        const normalizedWeeklyPlan: WeeklyPlan = {
          ...weeklyPlan,
          approval: normalizeWeeklyPlanApproval(weeklyPlan, previousWeeklyPlan),
        };
        weeklyPlansById.set(normalizedWeeklyPlan.id, normalizedWeeklyPlan);
      }
      for (const weeklyRetro of modules.weeklyArtifacts.data.weeklyRetros ?? []) {
        weeklyRetrosById.set(weeklyRetro.id, weeklyRetro);
      }
      for (const weeklyReview of modules.weeklyArtifacts.data.weeklyReviews ?? []) {
        weeklyReviewsById.set(weeklyReview.id, weeklyReview);
      }
      for (const standup of modules.weeklyArtifacts.data.standups ?? []) {
        standupsById.set(standup.id, standup);
      }
    },
  };
};
