import type {
  EntityId,
  Issue,
  IssueListQuery,
  MyWeekResponse,
  MyWeekSprintSummary,
  Person,
  PersonListQuery,
  Program,
  Sprint,
  SprintDetailResponse,
  SprintListQuery,
  SprintStatus,
  SprintUpdateInput,
  SprintWriteInput,
  Standup,
  TeamDirectoryResponse,
  UserAccount,
  WeeklyPlan,
  Workspace,
  WorkspaceMembership,
  WorkspaceMembershipRole,
} from '@ship/shared';

import type {
  CreateUserInput,
  CreateWorkspaceInput,
  PersistenceAdapter,
  SeedPlanningSnapshotInput,
  SessionRecord,
} from './types.js';

interface StoredUser {
  account: UserAccount;
  passwordHash: string;
}

const createId = (prefix: string): string => `${prefix}_${crypto.randomUUID()}`;

const now = (): string => new Date().toISOString();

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

const isStandupInSprintWindow = (standup: Standup, sprint: Sprint): boolean => {
  const standupDate = Date.parse(standup.standupForDate);
  return standupDate >= Date.parse(sprint.startsAt) && standupDate <= Date.parse(sprint.endsAt);
};

const matchesPersonQuery = (person: Person, query: PersonListQuery): boolean => {
  if (query.managerPersonId !== null && person.reportsToPersonId !== query.managerPersonId) {
    return false;
  }

  if (query.search !== null) {
    const search = query.search.toLowerCase();
    const haystack = [person.fullName, person.email, person.title ?? '', person.roleLabel ?? '']
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(search)) {
      return false;
    }
  }

  return person.deletedAt === null;
};

const matchesIssueQuery = (issue: Issue, query: IssueListQuery): boolean => {
  if (!query.includeDeleted && issue.deletedAt !== null) {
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
  if (query.backlogOnly && (issue.sprintId !== null || issue.status === 'done' || issue.status === 'cancelled')) {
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

const applyPage = <TItem>(items: readonly TItem[], limit: number): readonly TItem[] => items.slice(0, limit);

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
  const sprintsById = new Map<string, Sprint>();
  const issuesById = new Map<string, Issue>();
  const weeklyPlansById = new Map<string, WeeklyPlan>();
  const standupsById = new Map<string, Standup>();

  const membershipKey = (userId: string, workspaceId: string): string => `${userId}:${workspaceId}`;

  const assertProgramExists = (workspaceId: EntityId, programId: EntityId): Program => {
    const program = programsById.get(programId);
    if (program === undefined || program.workspaceId !== workspaceId || program.deletedAt !== null) {
      throw new Error('Program not found for workspace.');
    }

    return program;
  };

  const getSprintOrThrow = (workspaceId: EntityId, sprintId: EntityId): Sprint => {
    const sprint = sprintsById.get(sprintId);
    if (sprint === undefined || sprint.workspaceId !== workspaceId || sprint.deletedAt !== null) {
      throw new Error('Sprint not found for workspace.');
    }

    return sprint;
  };

  const listWorkspacePeople = (workspaceId: EntityId): Person[] => Array.from(peopleById.values())
    .filter((person) => person.workspaceId === workspaceId && person.deletedAt === null)
    .sort((left, right) => left.fullName.localeCompare(right.fullName));

  const listWorkspaceSprints = (workspaceId: EntityId): Sprint[] => Array.from(sprintsById.values())
    .filter((sprint) => sprint.workspaceId === workspaceId && sprint.deletedAt === null)
    .sort(compareByDateThenNumber);

  const buildMyWeekSummary = (personId: EntityId, sprint: Sprint): MyWeekSprintSummary => {
    const program = programsById.get(sprint.programId);
    if (program === undefined) {
      throw new Error('Sprint program missing from in-memory persistence.');
    }

    const weeklyPlan = Array.from(weeklyPlansById.values()).find(
      (plan) => plan.workspaceId === sprint.workspaceId && plan.sprintId === sprint.id && plan.personId === personId && plan.deletedAt === null,
    ) ?? null;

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
      .sort((left, right) => left.standupForDate.localeCompare(right.standupForDate));

    return {
      sprint,
      program,
      weeklyPlan,
      assignedIssues,
      standups,
    };
  };

  return {
    kind: 'memory',
    description: 'In-memory auth/session/workspace/planning persistence for app integration.',
    async isHealthy() {
      return true;
    },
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
      const normalizedEmail = input.email.toLowerCase();
      if (userIdsByEmail.has(normalizedEmail)) {
        throw new Error('User with this email already exists.');
      }

      const timestamp = now();
      const user: UserAccount = {
        id: createId('user'),
        email: normalizedEmail,
        displayName: input.displayName,
        lastActiveAt: null,
        createdByPersonId: null,
        updatedByPersonId: null,
      };
      usersById.set(user.id, { account: user, passwordHash: input.passwordHash });
      userIdsByEmail.set(normalizedEmail, user.id);
      return user;
    },
    async findWorkspaceBySlug(slug) {
      const workspaceId = workspaceIdsBySlug.get(slug.toLowerCase());
      if (workspaceId === undefined) {
        return null;
      }
      return workspacesById.get(workspaceId) ?? null;
    },
    async findWorkspaceById(workspaceId) {
      return workspacesById.get(workspaceId) ?? null;
    },
    async createWorkspace(input) {
      const normalizedSlug = input.slug.toLowerCase();
      if (workspaceIdsBySlug.has(normalizedSlug)) {
        throw new Error('Workspace with this slug already exists.');
      }

      const timestamp = now();
      const workspace: Workspace = {
        id: createId('workspace'),
        workspaceId: createId('workspace-root'),
        slug: normalizedSlug,
        name: input.name,
        defaultTimezone: 'UTC',
        visibility: 'workspace',
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: input.ownerUserId,
        updatedByPersonId: input.ownerUserId,
      };
      workspacesById.set(workspace.id, workspace);
      workspaceIdsBySlug.set(workspace.slug, workspace.id);
      return workspace;
    },
    async createMembership(userId, workspaceId, role: WorkspaceMembershipRole) {
      const timestamp = now();
      const membership: WorkspaceMembership = {
        id: createId('membership'),
        workspaceId,
        userId,
        role,
        status: 'active',
        invitedByPersonId: null,
        joinedAt: timestamp,
        visibility: 'workspace',
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: userId,
        updatedByPersonId: userId,
      };
      membershipsByKey.set(membershipKey(userId, workspaceId), membership);
      return membership;
    },
    async findMembership(userId, workspaceId) {
      return membershipsByKey.get(membershipKey(userId, workspaceId)) ?? null;
    },
    async listMembershipsForUser(userId) {
      return Array.from(membershipsByKey.values()).filter((membership) => membership.userId === userId);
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

      sessionsById.set(sessionId, {
        ...session,
        revokedAt,
      });
    },
    async createPerson(person) {
      peopleById.set(person.id, person);
      return person;
    },
    async countPeopleInWorkspace(workspaceId) {
      return listWorkspacePeople(workspaceId).length;
    },
    async listPeople(workspaceId, query) {
      const people = listWorkspacePeople(workspaceId).filter((person) => matchesPersonQuery(person, query));
      return applyPage(people, query.limit);
    },
    async getPerson(workspaceId, personId) {
      const person = peopleById.get(personId);
      if (person === undefined || person.workspaceId !== workspaceId || person.deletedAt !== null) {
        return null;
      }
      return person;
    },
    async getTeamDirectory(workspaceId, query) {
      return {
        items: [...await this.listPeople(workspaceId, query)],
        nextCursor: null,
      } satisfies TeamDirectoryResponse;
    },
    async countProgramsInWorkspace(workspaceId) {
      return Array.from(programsById.values()).filter((program) => program.workspaceId === workspaceId && program.deletedAt === null).length;
    },
    async listPrograms(workspaceId) {
      return Array.from(programsById.values()).filter((program) => program.workspaceId === workspaceId && program.deletedAt === null);
    },
    async listSprints(workspaceId, query: SprintListQuery) {
      const sprints = listWorkspaceSprints(workspaceId).filter((sprint) => {
        if (query.programId !== null && sprint.programId !== query.programId) {
          return false;
        }
        if (query.status !== null && sprint.status !== query.status) {
          return false;
        }
        return true;
      });

      return applyPage(sprints, query.limit);
    },
    async getSprint(workspaceId, sprintId) {
      const sprint = sprintsById.get(sprintId);
      if (sprint === undefined || sprint.workspaceId !== workspaceId || sprint.deletedAt !== null) {
        return null;
      }
      return sprint;
    },
    async createSprint(workspaceId, input: SprintWriteInput) {
      const program = assertProgramExists(workspaceId, input.programId);
      assertValidSprintWindow(input.startsAt, input.endsAt);

      const duplicate = Array.from(sprintsById.values()).find(
        (sprint) => sprint.workspaceId === workspaceId
          && sprint.programId === program.id
          && sprint.sprintNumber === input.sprintNumber
          && sprint.deletedAt === null,
      );
      if (duplicate !== undefined) {
        throw new Error('Sprint number already exists for this program.');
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
    async updateSprint(workspaceId, sprintId, input: SprintUpdateInput) {
      const existing = await this.getSprint(workspaceId, sprintId);
      if (existing === null) {
        return null;
      }

      assertProgramExists(workspaceId, existing.programId);
      assertValidSprintWindow(input.startsAt, input.endsAt);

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
      const existing = getSprintOrThrow(workspaceId, sprintId);
      assertStatusTransition(existing.status, status);

      if (status === 'active') {
        const activeSibling = listWorkspaceSprints(workspaceId).find(
          (sprint) => sprint.programId === existing.programId && sprint.status === 'active' && sprint.id !== existing.id,
        );
        if (activeSibling !== undefined) {
          throw new Error(`Program ${existing.programId} already has an active sprint.`);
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
      return applyPage(items, query.limit);
    },
    async listIssuesForPerson(workspaceId, personId, query) {
      const person = await this.getPerson(workspaceId, personId);
      if (person === null) {
        return [];
      }

      return this.listIssues(workspaceId, {
        ...query,
        assigneePersonId: personId,
      });
    },
    async listIssuesForSprint(workspaceId, sprintId) {
      return Array.from(issuesById.values()).filter(
        (issue) => issue.workspaceId === workspaceId && issue.sprintId === sprintId && issue.deletedAt === null,
      );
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
        .sort((left, right) => left.standupForDate.localeCompare(right.standupForDate));
    },
    async getSprintDetail(workspaceId, sprintId) {
      const sprint = await this.getSprint(workspaceId, sprintId);
      if (sprint === null) {
        return null;
      }

      return {
        sprint,
        issues: [...await this.listIssuesForSprint(workspaceId, sprintId)],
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
      for (const person of input.people ?? []) {
        peopleById.set(person.id, person);
      }
      for (const program of input.programs ?? []) {
        programsById.set(program.id, program);
      }
      for (const sprint of input.sprints ?? []) {
        sprintsById.set(sprint.id, sprint);
      }
      for (const issue of input.issues ?? []) {
        issuesById.set(issue.id, issue);
      }
      for (const weeklyPlan of input.weeklyPlans ?? []) {
        weeklyPlansById.set(weeklyPlan.id, weeklyPlan);
      }
      for (const standup of input.standups ?? []) {
        standupsById.set(standup.id, standup);
      }
    },
  };
};
