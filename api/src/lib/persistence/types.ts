import type {
  ActivityEntry,
  AuditEntry,
  AuthSession,
  Comment,
  CommentListQuery,
  CommentParentEntityType,
  EntityId,
  Issue,
  IssueDetailResponse,
  IssueListQuery,
  MyWeekResponse,
  Person,
  PersonListQuery,
  PersonUserAccountRef,
  Program,
  ProgramWriteInput,
  Project,
  Sprint,
  SprintDetailResponse,
  SprintListQuery,
  SprintStatus,
  SprintUpdateInput,
  SprintWriteInput,
  Standup,
  TeamDirectoryAccountLinkStatus,
  TeamDirectoryEntryAccountSummary,
  TeamDirectoryResponse,
  TeamDirectoryResponseAccountSummary,
  UserAccount,
  WeeklyArtifactDetailResponse,
  WeeklyArtifactQuery,
  WeeklyPlan,
  WeeklyReview,
  WeeklyRetro,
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

type SeedModuleData = Record<string, readonly unknown[] | undefined>;

export interface WeeklyPlanCreateInput {
  sprintId: EntityId;
  personId: EntityId;
  plan: string;
  successCriteria: string;
  confidencePercent: number;
  visibility: 'private' | 'workspace';
  actorPersonId: EntityId | null;
}

export type WeeklyPlanSeedInput = WeeklyPlan;

export interface WeeklyRetroCreateInput {
  sprintId: EntityId;
  personId: EntityId;
  retro: string;
  visibility: 'private' | 'workspace';
  actorPersonId: EntityId | null;
}

export type WeeklyRetroSeedInput = WeeklyRetro;

export interface WeeklyReviewCreateInput {
  sprintId: EntityId;
  personId: EntityId;
  review: string;
  planValidated: boolean | null;
  rating: 1 | 2 | 3 | 4 | 5 | null;
  visibility: 'private' | 'workspace';
  actorPersonId: EntityId | null;
}

export type WeeklyReviewSeedInput = WeeklyReview;

export type StandupCreateInput = Standup;

export interface ApprovalActionInput {
  approverPersonId: EntityId;
  action: 'approve' | 'request_changes';
  comment: string | null;
}

export interface ProgramMutationInput extends ProgramWriteInput {
  actorPersonId: EntityId | null;
}

export interface CreateIssueInput {
  programId: EntityId;
  projectId: EntityId | null;
  sprintId: EntityId | null;
  assigneePersonId: EntityId | null;
  parentIssueId: EntityId | null;
  title: string;
  description: string;
  status: Issue['status'];
  priority: Issue['priority'];
  estimatePoints: number | null;
  dueDate: string | null;
  rejectionReason: string | null;
  visibility: Issue['visibility'];
  actorPersonId: EntityId | null;
}

export interface UpdateIssueInput {
  programId: EntityId;
  projectId: EntityId | null;
  sprintId: EntityId | null;
  assigneePersonId: EntityId | null;
  parentIssueId: EntityId | null;
  title: string;
  description: string;
  status: Issue['status'];
  priority: Issue['priority'];
  estimatePoints: number | null;
  dueDate: string | null;
  rejectionReason: string | null;
  visibility: Issue['visibility'];
  actorPersonId: EntityId | null;
}

export type WeeklyArtifactFilter = Pick<WeeklyArtifactQuery, 'sprintId' | 'personId'>;

export interface CreateCommentInput {
  parentEntityType: CommentParentEntityType;
  parentEntityId: EntityId;
  authorPersonId: EntityId;
  parentCommentId: EntityId | null;
  body: Comment['body'];
  visibility: Comment['visibility'];
}

export interface UpdateCommentInput {
  body: Comment['body'];
  actorPersonId: EntityId;
}

export type CommentSeedInput = Comment;

export interface RecordActivityEntryInput {
  actorPersonId: ActivityEntry['actorPersonId'];
  entityType: ActivityEntry['entityType'];
  entityId: ActivityEntry['entityId'];
  action: ActivityEntry['action'];
  summary: ActivityEntry['summary'];
  metadata: ActivityEntry['metadata'];
  visibility: ActivityEntry['visibility'];
}

export type ActivityEntrySeedInput = ActivityEntry;

export interface RecordAuditEntryInput {
  actorPersonId: AuditEntry['actorPersonId'];
  entityType: AuditEntry['entityType'];
  entityId: AuditEntry['entityId'];
  changeType: AuditEntry['changeType'];
  fieldChanges: AuditEntry['fieldChanges'];
  visibility: AuditEntry['visibility'];
}

export type AuditEntrySeedInput = AuditEntry;

export interface CollaborationActivityFilter {
  entityType: string | null;
  entityId: EntityId | null;
  actorPersonId: EntityId | null;
}

/**
 * Planning-domain records that can be imported independently from weekly artifacts.
 *
 * This module intentionally groups planner-owned entities (people through issues)
 * so future import workflows can keep patient-style records separate from
 * practitioner/insurance-style records without changing the seed envelope.
 */
export interface SeedPlanningCoreInput extends SeedModuleData {
  people?: readonly Person[];
  programs?: readonly Program[];
  projects?: readonly Project[];
  sprints?: readonly Sprint[];
  issues?: readonly Issue[];
  activityEntries?: readonly ActivityEntrySeedInput[];
  auditEntries?: readonly AuditEntrySeedInput[];
}

/** Canonical seed module for planning-core records. */
export interface SeedPlanningCoreModule {
  readonly kind: 'planning-core';
  readonly data: SeedPlanningCoreInput;
}

/**
 * Weekly artifact records that layer on top of planning-core entities.
 *
 * Keep these records in their own module so week-by-week artifacts can be seeded
 * independently from structural planning data.
 */
export interface SeedWeeklyArtifactsInput extends SeedModuleData {
  weeklyPlans?: readonly WeeklyPlanSeedInput[];
  weeklyRetros?: readonly WeeklyRetroSeedInput[];
  weeklyReviews?: readonly WeeklyReviewSeedInput[];
  standups?: readonly StandupCreateInput[];
}

/** Canonical seed module for weekly-artifact records. */
export interface SeedWeeklyArtifactsModule {
  readonly kind: 'weekly-artifacts';
  readonly data: SeedWeeklyArtifactsInput;
}

export interface PersistenceAdapterMetadata {
  readonly kind: string;
  readonly description: string;
}

export interface PersistenceHealthStatus {
  readonly ok: boolean;
  readonly adapter: PersistenceAdapterMetadata;
}

/**
 * Canonical extension point for persistence seeding.
 *
 * Each property represents one additive seed module surface. New import domains
 * should add a new typed module here instead of widening the legacy convenience
 * fields on `SeedPlanningSnapshotInput`.
 */
export interface PersistenceSeedModules {
  /** Structural planning data: people, programs, projects, sprints, and issues. */
  readonly core: SeedPlanningCoreModule;
  /** Week-specific artifacts that reference planning-core records. */
  readonly weeklyArtifacts: SeedWeeklyArtifactsModule;
}

export interface PersistenceAdapter {
  readonly kind: PersistenceAdapterMetadata['kind'];
  readonly description: PersistenceAdapterMetadata['description'];
  isHealthy(): Promise<boolean>;
  getHealthStatus(): Promise<PersistenceHealthStatus>;
  findUserByEmail(email: string): Promise<UserAccount | null>;
  findUserById(userId: EntityId): Promise<UserAccount | null>;
  getPasswordHash(userId: EntityId): Promise<string | null>;
  createUser(input: CreateUserInput): Promise<UserAccount>;
  findWorkspaceBySlug(slug: string): Promise<Workspace | null>;
  findWorkspaceById(workspaceId: EntityId): Promise<Workspace | null>;
  createWorkspace(input: CreateWorkspaceInput): Promise<Workspace>;
  createMembership(userId: EntityId, workspaceId: EntityId, role: WorkspaceMembershipRole): Promise<WorkspaceMembership>;
  findMembership(userId: EntityId, workspaceId: EntityId): Promise<WorkspaceMembership | null>;
  updateMembership(membership: WorkspaceMembership): Promise<WorkspaceMembership>;
  listMembershipsForUser(userId: EntityId): Promise<readonly WorkspaceMembership[]>;
  createSession(session: SessionRecord): Promise<SessionRecord>;
  findSessionByToken(sessionToken: string): Promise<SessionRecord | null>;
  updateSession(session: SessionRecord): Promise<SessionRecord>;
  revokeSession(sessionId: EntityId, revokedAt: string): Promise<void>;
  countPeopleInWorkspace(workspaceId: EntityId): Promise<number>;
  countProgramsInWorkspace(workspaceId: EntityId): Promise<number>;
  listPeople(workspaceId: EntityId, query: PersonListQuery): Promise<readonly Person[]>;
  listPeopleDirectory(workspaceId: EntityId, query: PersonListQuery): Promise<TeamDirectoryResponse>;
  getPerson(workspaceId: EntityId, personId: EntityId): Promise<Person | null>;
  createPerson(workspaceId: EntityId, input: CreatePersonInput): Promise<Person>;
  listPrograms(workspaceId: EntityId): Promise<readonly Program[]>;
  listSprints(workspaceId: EntityId, query: SprintListQuery): Promise<readonly Sprint[]>;
  getSprint(workspaceId: EntityId, sprintId: EntityId): Promise<Sprint | null>;
  createSprint(workspaceId: EntityId, input: SprintWriteInput): Promise<Sprint>;
  updateSprint(workspaceId: EntityId, sprintId: EntityId, input: SprintUpdateInput): Promise<Sprint | null>;
  updateSprintStatus(workspaceId: EntityId, sprintId: EntityId, status: SprintStatus): Promise<Sprint | null>;
  listIssues(workspaceId: EntityId, query: IssueListQuery): Promise<readonly Issue[]>;
  getIssue(workspaceId: EntityId, issueId: EntityId): Promise<Issue | null>;
  getIssueDetail(workspaceId: EntityId, issueId: EntityId): Promise<IssueDetailResponse | null>;
  createIssue(workspaceId: EntityId, input: CreateIssueInput): Promise<Issue>;
  updateIssue(workspaceId: EntityId, issueId: EntityId, input: UpdateIssueInput): Promise<Issue | null>;
  listIssuesForSprint(workspaceId: EntityId, sprintId: EntityId): Promise<readonly Issue[]>;
  listComments(workspaceId: EntityId, query: CommentListQuery): Promise<readonly Comment[]>;
  createComment(workspaceId: EntityId, input: CreateCommentInput): Promise<Comment>;
  updateComment(workspaceId: EntityId, commentId: EntityId, input: UpdateCommentInput): Promise<Comment | null>;
  deleteComment(workspaceId: EntityId, commentId: EntityId, actorPersonId: EntityId): Promise<Comment | null>;
  listActivityEntries(workspaceId: EntityId, filter: CollaborationActivityFilter): Promise<readonly ActivityEntry[]>;
  listAuditEntries(workspaceId: EntityId, filter: CollaborationActivityFilter): Promise<readonly AuditEntry[]>;
  listStandupsForSprint(workspaceId: EntityId, sprintId: EntityId): Promise<readonly Standup[]>;
  listWeeklyPlans(workspaceId: EntityId, filter: WeeklyArtifactFilter): Promise<readonly WeeklyPlan[]>;
  listWeeklyRetros(workspaceId: EntityId, filter: WeeklyArtifactFilter): Promise<readonly WeeklyRetro[]>;
  listWeeklyReviews(workspaceId: EntityId, filter: WeeklyArtifactFilter): Promise<readonly WeeklyReview[]>;
  getWeeklyPlan(workspaceId: EntityId, weeklyPlanId: EntityId): Promise<WeeklyPlan | null>;
  getWeeklyPlanDetail(workspaceId: EntityId, weeklyPlanId: EntityId): Promise<WeeklyArtifactDetailResponse<WeeklyPlan> | null>;
  getWeeklyRetro(workspaceId: EntityId, weeklyRetroId: EntityId): Promise<WeeklyRetro | null>;
  getWeeklyRetroDetail(workspaceId: EntityId, weeklyRetroId: EntityId): Promise<WeeklyArtifactDetailResponse<WeeklyRetro> | null>;
  getWeeklyReview(workspaceId: EntityId, weeklyReviewId: EntityId): Promise<WeeklyReview | null>;
  getWeeklyReviewDetail(workspaceId: EntityId, weeklyReviewId: EntityId): Promise<WeeklyArtifactDetailResponse<WeeklyReview> | null>;
  createWeeklyPlan(workspaceId: EntityId, input: WeeklyPlanCreateInput): Promise<WeeklyPlan>;
  createWeeklyRetro(workspaceId: EntityId, input: WeeklyRetroCreateInput): Promise<WeeklyRetro>;
  createWeeklyReview(workspaceId: EntityId, input: WeeklyReviewCreateInput): Promise<WeeklyReview>;
  createStandup(workspaceId: EntityId, input: StandupCreateInput): Promise<Standup>;
  approveWeeklyPlan(workspaceId: EntityId, weeklyPlanId: EntityId, input: ApprovalActionInput): Promise<WeeklyPlan | null>;
  approveWeeklyRetro(workspaceId: EntityId, weeklyRetroId: EntityId, input: ApprovalActionInput): Promise<WeeklyRetro | null>;
  approveWeeklyReview(workspaceId: EntityId, weeklyReviewId: EntityId, input: ApprovalActionInput): Promise<WeeklyReview | null>;
  getSprintDetail(workspaceId: EntityId, sprintId: EntityId): Promise<SprintDetailResponse | null>;
  getMyWeek(workspaceId: EntityId, personId: EntityId): Promise<MyWeekResponse>;
  seedPlanningSnapshot(input: SeedPlanningSnapshotInput): Promise<void>;
}

export interface CreatePersonInput
  extends Pick<Person, 'email' | 'fullName' | 'title' | 'roleLabel' | 'capacityHoursPerWeek' | 'reportsToPersonId'> {
  userAccount: Person['userAccount'];
  isDirectoryVisible?: Person['isDirectoryVisible'];
  createdByPersonId: EntityId | null;
}

export type DirectoryAccountLinkStatus = TeamDirectoryAccountLinkStatus;

export interface DirectoryAccountSummary extends TeamDirectoryEntryAccountSummary {}

export interface DirectoryResponseAccountSummary extends TeamDirectoryResponseAccountSummary {}

export interface SeedPlanningSnapshotModulesInput {
  /** Preferred modular seed contract for additive import workflows. */
  modules?: Partial<PersistenceSeedModules>;
}

export interface SeedPlanningSnapshotLegacyInput {
  /** Backward-compatible convenience field for planning-core seeding. */
  core?: SeedPlanningCoreInput;
  /** Backward-compatible convenience field for weekly-artifact seeding. */
  weeklyArtifacts?: SeedWeeklyArtifactsInput;
}

/**
 * Seed envelope for persistence snapshots.
 *
 * Prefer `modules` for new import workflows. The legacy convenience fields remain
 * supported so existing core/weekly-artifact callers can migrate incrementally.
 */
export interface SeedPlanningSnapshotInput
  extends SeedPlanningSnapshotModulesInput,
    SeedPlanningSnapshotLegacyInput {
  workspaceId: EntityId;
}
