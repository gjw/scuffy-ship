import type { EntityId, EntityVisibility, IsoTimestamp } from '../domain/core.js';
import type { Notification, NotificationType } from '../domain/notifications.js';
import type {
  Issue,
  IssuePriority,
  IssueStatus,
  Program,
  Project,
  Sprint,
  SprintStatus,
} from '../domain/planning.js';
import type { Person, PersonUserAccountRef } from '../domain/people.js';
import type {
  UserAccount,
  Workspace,
  WorkspaceMembership,
  WorkspaceMembershipRole,
  WorkspaceMembershipStatus,
} from '../domain/workspace.js';
import type {
  Standup,
  WeeklyPlan,
  WeeklyRetro,
  WeeklyReview,
} from '../domain/weekly.js';
import type { ApprovalMetadata } from '../domain/core.js';
import type { ActivityEntry, AuditEntry, Comment, CommentParentEntityType } from '../domain/collaboration.js';

export interface PageRequest {
  cursor: string | null;
  limit: number;
}

export interface PageResponse<TItem> {
  items: TItem[];
  nextCursor: string | null;
}

export interface WorkspaceSummaryResponse {
  workspace: Workspace;
  membership: WorkspaceMembership;
  peopleCount: number;
  programCount: number;
}

export interface WorkspaceMemberSummary {
  membership: WorkspaceMembership;
  user: UserAccount | null;
  person: Person | null;
}

export interface WorkspaceInviteSummary {
  membership: WorkspaceMembership;
  email: string;
  invitedUser: UserAccount | null;
  invitedPerson: Person | null;
}

export interface WorkspaceMembersResponse {
  workspace: Workspace;
  members: WorkspaceMemberSummary[];
}

export interface WorkspaceInvitesResponse {
  workspace: Workspace;
  invites: WorkspaceInviteSummary[];
}

export interface WorkspaceMemberInviteRequest {
  email: string;
  role: WorkspaceMembershipRole;
}

export interface WorkspaceMemberRoleUpdateRequest {
  role: WorkspaceMembershipRole;
}

export interface WorkspaceMembershipResponse {
  workspace: Workspace;
  membership: WorkspaceMembership;
  user: UserAccount | null;
  person: Person | null;
}

export interface WorkspaceInviteResponse {
  workspace: Workspace;
  invite: WorkspaceInviteSummary;
}

export interface WorkspaceInviteAcceptRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface WorkspaceMembershipStatusUpdateRequest {
  status: Exclude<WorkspaceMembershipStatus, 'active'>;
}

export type TeamDirectoryAccountLinkStatus = 'linked' | 'unlinked' | 'unresolved';

export interface PersonListQuery extends PageRequest {
  search: string | null;
  managerPersonId: EntityId | null;
  includeHidden: boolean;
  userAccountId: EntityId | null;
  accountLinkStatus: TeamDirectoryAccountLinkStatus | null;
}

export interface ProgramListQuery extends PageRequest {
  search: string | null;
  visibility: EntityVisibility | null;
  includeDeleted: boolean;
}

export interface ProjectListQuery extends PageRequest {
  programId: EntityId | null;
  ownerPersonId: EntityId | null;
  search: string | null;
  includeDeleted: boolean;
}

export type IssueListScope = 'all' | 'backlog' | 'triage' | 'completed' | 'my-work';

export interface IssueListQuery extends PageRequest {
  programId: EntityId | null;
  projectId: EntityId | null;
  sprintId: EntityId | null;
  assigneePersonId: EntityId | null;
  status: IssueStatus | null;
  priority: IssuePriority | null;
  includeDeleted: boolean;
  backlogOnly: boolean;
  scope: IssueListScope | null;
  currentPersonId: EntityId | null;
  search: string | null;
}

export interface SprintListQuery extends PageRequest {
  programId: EntityId | null;
  status: SprintStatus | null;
}

export interface WeeklyArtifactQuery extends PageRequest {
  sprintId: EntityId | null;
  personId: EntityId | null;
}

export interface CommentListQuery extends PageRequest {
  entityId: EntityId;
  entityType: CommentParentEntityType;
}

export interface CommentWriteInput {
  parentEntityType: CommentParentEntityType;
  parentEntityId: EntityId;
  parentCommentId: EntityId | null;
  body: Comment['body'];
  visibility: Comment['visibility'];
}

export interface CommentDetailResponse {
  comment: Comment;
}

export interface CommentListResponse extends PageResponse<Comment> {
  appliedQuery: CommentListQuery;
}

export interface ActivityFeedQuery extends PageRequest {
  entityType: string | null;
  entityId: EntityId | null;
  actorPersonId: EntityId | null;
}

export interface ActivityFeedResponse extends PageResponse<ActivityEntry> {
  appliedQuery: ActivityFeedQuery;
}

export interface EntityHistoryQuery extends PageRequest {
  entityType: string;
  entityId: EntityId;
}

export interface EntityHistoryResponse extends PageResponse<AuditEntry> {
  appliedQuery: EntityHistoryQuery;
}

export interface NotificationListQuery extends PageRequest {
  unreadOnly: boolean;
  type: NotificationType | null;
}

export interface ApprovalActionRequest {
  targetEntityId: EntityId;
  targetEntityType: 'project' | 'weekly_plan';
  action: 'approve' | 'request_changes';
  comment: string | null;
}

export interface IssueWriteInput {
  programId: EntityId;
  projectId: EntityId | null;
  sprintId: EntityId | null;
  assigneePersonId: EntityId | null;
  parentIssueId: EntityId | null;
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  estimatePoints: number | null;
  dueDate: IsoTimestamp | null;
  rejectionReason: string | null;
  visibility: EntityVisibility;
}

export interface ProgramWriteInput {
  name: string;
  description: string;
  visibility: EntityVisibility;
  emoji: string | null;
  color: string | null;
  responsiblePersonId: EntityId | null;
  accountablePersonId: EntityId | null;
  consultedPersonIds: EntityId[];
  informedPersonIds: EntityId[];
}

export interface ProjectWriteInput {
  programId: EntityId;
  ownerPersonId: EntityId | null;
  name: string;
  description: string;
  visibility: EntityVisibility;
  impact: IceScoreValue;
  confidence: IceScoreValue;
  ease: IceScoreValue;
  responsiblePersonId: EntityId | null;
  accountablePersonId: EntityId | null;
  consultedPersonIds: EntityId[];
  informedPersonIds: EntityId[];
}

export interface SprintWriteInput {
  programId: EntityId;
  name: string;
  sprintNumber: number;
  startsAt: IsoTimestamp;
  endsAt: IsoTimestamp;
  visibility: EntityVisibility;
}

export interface SprintUpdateInput {
  name: string;
  sprintNumber: number;
  startsAt: IsoTimestamp;
  endsAt: IsoTimestamp;
  visibility: EntityVisibility;
}

export interface SprintStatusActionRequest {
  status: SprintStatus;
}

export interface WeeklyPlanWriteInput {
  sprintId: EntityId;
  personId: EntityId;
  plan: string;
  successCriteria: string;
  confidencePercent: number;
  visibility: EntityVisibility;
}

export interface SearchResult {
  entityType: string;
  entityId: EntityId;
  title: string;
  excerpt: string;
  updatedAt: IsoTimestamp;
}

export interface NotificationEnvelope {
  notification: Notification;
  unreadCount: number;
}

export type HealthStatus = 'ok' | 'degraded';

export type HealthServiceName = 'config' | 'persistence' | 'auth' | 'realtime';

export interface HealthDependencyStatus {
  kind: string;
  description: string;
  present: boolean;
  status: HealthStatus;
}

export type HealthServices = Record<HealthServiceName, HealthDependencyStatus>;

export interface HealthResponse {
  status: HealthStatus;
  visibility: EntityVisibility;
  checkedAt: IsoTimestamp;
  environment: string;
  services: HealthServices;
}

export interface IssueDetailResponse {
  issue: Issue;
  comments: Comment[];
  auditTrail: AuditEntry[];
}

export interface IssueCommentsResponse extends CommentListResponse {
  issue: Issue;
}

export interface IssueHistoryResponse extends EntityHistoryResponse {
  issue: Issue;
}

export interface WeeklyPlanDetailResponse {
  weeklyPlan: WeeklyPlan;
  approval: ApprovalMetadata;
  comments: Comment[];
}

export interface WeeklyPlanCommentsResponse extends CommentListResponse {
  weeklyPlan: WeeklyPlan;
  approval: ApprovalMetadata;
}

export interface WeeklyPlanHistoryResponse extends EntityHistoryResponse {
  weeklyPlan: WeeklyPlan;
  approval: ApprovalMetadata;
}

export interface WeeklyRetroWriteInput {
  sprintId: EntityId;
  personId: EntityId;
  retro: string;
  visibility: EntityVisibility;
}

export interface WeeklyReviewWriteInput {
  sprintId: EntityId;
  personId: EntityId;
  review: string;
  planValidated: boolean | null;
  rating: 1 | 2 | 3 | 4 | 5 | null;
  visibility: EntityVisibility;
}

export interface WeeklyArtifactDetailResponse<TArtifact> {
  artifact: TArtifact;
  approval: ApprovalMetadata;
  comments: Comment[];
}

export type WeeklyRetroDetailResponse = WeeklyArtifactDetailResponse<WeeklyRetro>;

export interface WeeklyRetroCommentsResponse extends CommentListResponse {
  weeklyRetro: WeeklyRetro;
  approval: ApprovalMetadata;
}

export interface WeeklyRetroHistoryResponse extends EntityHistoryResponse {
  weeklyRetro: WeeklyRetro;
  approval: ApprovalMetadata;
}

export type WeeklyReviewDetailResponse = WeeklyArtifactDetailResponse<WeeklyReview>;

export interface WeeklyReviewCommentsResponse extends CommentListResponse {
  weeklyReview: WeeklyReview;
  approval: ApprovalMetadata;
}

export interface WeeklyReviewHistoryResponse extends EntityHistoryResponse {
  weeklyReview: WeeklyReview;
  approval: ApprovalMetadata;
}

export interface StandupHistoryResponse extends EntityHistoryResponse {
  standup: Standup;
}

export interface StandupDetailResponse {
  standup: Standup;
}

export interface DashboardResponse {
  assignedIssues: Issue[];
  activeSprints: Sprint[];
  weeklyPlans: WeeklyPlan[];
  notifications: NotificationEnvelope[];
}

export interface SprintDetailResponse {
  sprint: Sprint;
  issues: Issue[];
  standups: Standup[];
}

export interface MyWeekSprintSummary {
  sprint: Sprint;
  program: Program;
  weeklyPlan: WeeklyPlan | null;
  assignedIssues: Issue[];
  standups: Standup[];
}

export interface MyWeekResponse {
  personId: EntityId;
  active: MyWeekSprintSummary[];
  planning: MyWeekSprintSummary[];
}

export interface TeamDirectoryEntryAccountSummary {
  requestedUserAccountRef: PersonUserAccountRef | null;
  resolvedUserAccountId: EntityId | null;
  linkStatus: TeamDirectoryAccountLinkStatus;
}

export interface TeamDirectoryEntry {
  person: Person;
  manager: Person | null;
  userAccount: UserAccount | null;
  account: TeamDirectoryEntryAccountSummary;
}

export interface TeamDirectoryResponseAccountSummary {
  linkedUserAccountIds: EntityId[];
  unresolvedUserAccountRefs: PersonUserAccountRef[];
  unlinkedPeopleCount: number;
}

export interface TeamDirectoryResponse extends PageResponse<TeamDirectoryEntry> {
  totalCount: number;
  appliedQuery: PersonListQuery;
  includedHidden: boolean;
  accountSummary: TeamDirectoryResponseAccountSummary;
}
export type ProgramListResponse = PageResponse<Program>;
export type ProjectListResponse = PageResponse<Project>;
export type IssueListResponse = PageResponse<Issue>;
export type SprintListResponse = PageResponse<Sprint>;
export type WeeklyPlanListResponse = PageResponse<WeeklyPlan>;
export type WeeklyRetroListResponse = PageResponse<WeeklyRetro>;
export type WeeklyReviewListResponse = PageResponse<WeeklyReview>;
export type StandupListResponse = PageResponse<Standup>;
export type NotificationListResponse = PageResponse<NotificationEnvelope>;

export type IceScoreValue = 1 | 2 | 3 | 4 | 5;
