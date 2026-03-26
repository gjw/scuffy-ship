import type {
  AuthSession,
  EntityId,
  Issue,
  IssueListQuery,
  MyWeekResponse,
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
  WeeklyApprovalActionRequest,
  WeeklyArtifactQuery,
  WeeklyPlan,
  WeeklyPlanWriteInput,
  WeeklyRetro,
  WeeklyRetroWriteInput,
  WeeklyReview,
  WeeklyReviewWriteInput,
  Workspace,
  WorkspaceMembership,
  WorkspaceMembershipRole,
} from '@ship/shared';

export interface CreateUserInput {
  email: string;
  displayName: string;
  passwordHash: string;
}

export interface CreateWorkspaceInput {
  name: string;
  slug: string;
  ownerUserId: EntityId;
}

export interface SessionRecord extends AuthSession {
  revokedAt: string | null;
}

export interface PersistenceAdapter {
  readonly kind: 'memory';
  readonly description: string;
  isHealthy(): Promise<boolean>;
  findUserByEmail(email: string): Promise<UserAccount | null>;
  findUserById(userId: EntityId): Promise<UserAccount | null>;
  getPasswordHash(userId: EntityId): Promise<string | null>;
  createUser(input: CreateUserInput): Promise<UserAccount>;
  findWorkspaceBySlug(slug: string): Promise<Workspace | null>;
  findWorkspaceById(workspaceId: EntityId): Promise<Workspace | null>;
  createWorkspace(input: CreateWorkspaceInput): Promise<Workspace>;
  createMembership(userId: EntityId, workspaceId: EntityId, role: WorkspaceMembershipRole): Promise<WorkspaceMembership>;
  findMembership(userId: EntityId, workspaceId: EntityId): Promise<WorkspaceMembership | null>;
  listMembershipsForUser(userId: EntityId): Promise<readonly WorkspaceMembership[]>;
  createSession(session: SessionRecord): Promise<SessionRecord>;
  findSessionByToken(sessionToken: string): Promise<SessionRecord | null>;
  updateSession(session: SessionRecord): Promise<SessionRecord>;
  revokeSession(sessionId: EntityId, revokedAt: string): Promise<void>;
  countPeopleInWorkspace(workspaceId: EntityId): Promise<number>;
  countProgramsInWorkspace(workspaceId: EntityId): Promise<number>;
  listPeople(workspaceId: EntityId, query: PersonListQuery): Promise<TeamDirectoryResponse>;
  getPerson(workspaceId: EntityId, personId: EntityId): Promise<Person | null>;
  createPerson(workspaceId: EntityId, input: CreatePersonInput): Promise<Person>;
  listPrograms(workspaceId: EntityId): Promise<readonly Program[]>;
  listSprints(workspaceId: EntityId, query: SprintListQuery): Promise<readonly Sprint[]>;
  getSprint(workspaceId: EntityId, sprintId: EntityId): Promise<Sprint | null>;
  createSprint(workspaceId: EntityId, input: SprintWriteInput): Promise<Sprint>;
  updateSprint(workspaceId: EntityId, sprintId: EntityId, input: SprintUpdateInput): Promise<Sprint | null>;
  updateSprintStatus(workspaceId: EntityId, sprintId: EntityId, status: SprintStatus): Promise<Sprint | null>;
  listIssues(workspaceId: EntityId, query: IssueListQuery): Promise<readonly Issue[]>;
  listIssuesForSprint(workspaceId: EntityId, sprintId: EntityId): Promise<readonly Issue[]>;
  listWeeklyPlans(workspaceId: EntityId, query: WeeklyArtifactQuery): Promise<readonly WeeklyPlan[]>;
  getWeeklyPlan(workspaceId: EntityId, weeklyPlanId: EntityId): Promise<WeeklyPlan | null>;
  upsertWeeklyPlan(workspaceId: EntityId, input: WeeklyPlanWriteInput): Promise<WeeklyPlan>;
  updateWeeklyPlanApproval(workspaceId: EntityId, weeklyPlanId: EntityId, input: WeeklyApprovalActionRequest): Promise<WeeklyPlan | null>;
  listWeeklyRetros(workspaceId: EntityId, query: WeeklyArtifactQuery): Promise<readonly WeeklyRetro[]>;
  getWeeklyRetro(workspaceId: EntityId, weeklyRetroId: EntityId): Promise<WeeklyRetro | null>;
  upsertWeeklyRetro(workspaceId: EntityId, input: WeeklyRetroWriteInput): Promise<WeeklyRetro>;
  listWeeklyReviews(workspaceId: EntityId, query: WeeklyArtifactQuery): Promise<readonly WeeklyReview[]>;
  getWeeklyReview(workspaceId: EntityId, weeklyReviewId: EntityId): Promise<WeeklyReview | null>;
  upsertWeeklyReview(workspaceId: EntityId, input: WeeklyReviewWriteInput): Promise<WeeklyReview>;
  updateWeeklyReviewApproval(workspaceId: EntityId, weeklyReviewId: EntityId, input: WeeklyApprovalActionRequest): Promise<WeeklyReview | null>;
  listStandupsForSprint(workspaceId: EntityId, sprintId: EntityId): Promise<readonly Standup[]>;
  getSprintDetail(workspaceId: EntityId, sprintId: EntityId): Promise<SprintDetailResponse | null>;
  getMyWeek(workspaceId: EntityId, personId: EntityId): Promise<MyWeekResponse>;
  seedPlanningSnapshot(input: SeedPlanningSnapshotInput): Promise<void>;
}

export interface CreatePersonInput {
  userId: EntityId | null;
  email: string;
  fullName: string;
  title: string | null;
  roleLabel: string | null;
  isDirectoryVisible?: boolean;
  capacityHoursPerWeek: number;
  reportsToPersonId: EntityId | null;
  createdByPersonId: EntityId | null;
}

export interface SeedPlanningSnapshotInput {
  workspaceId: EntityId;
  people?: readonly Person[];
  programs?: readonly Program[];
  sprints?: readonly Sprint[];
  issues?: readonly Issue[];
  weeklyPlans?: readonly WeeklyPlan[];
  weeklyRetros?: readonly WeeklyRetro[];
  weeklyReviews?: readonly WeeklyReview[];
  standups?: readonly Standup[];
}
