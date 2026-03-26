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
import type { Person } from '../domain/people.js';
import type { Workspace, WorkspaceMembership } from '../domain/workspace.js';
import type {
  Standup,
  WeeklyPlan,
  WeeklyRetro,
  WeeklyReview,
} from '../domain/weekly.js';
import type { ApprovalMetadata } from '../domain/core.js';
import type { AuditEntry, Comment } from '../domain/collaboration.js';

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

export interface PersonListQuery extends PageRequest {
  search: string | null;
  managerPersonId: EntityId | null;
  includeHidden: boolean;
  userId: EntityId | null;
}

export interface ProgramListQuery extends PageRequest {
  search: string | null;
  visibility: EntityVisibility | null;
}

export interface ProjectListQuery extends PageRequest {
  programId: EntityId | null;
  ownerPersonId: EntityId | null;
  search: string | null;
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
  entityType: string;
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

export interface ProjectWriteInput {
  programId: EntityId;
  ownerPersonId: EntityId | null;
  name: string;
  description: string;
  visibility: EntityVisibility;
  impact: IceScoreValue;
  confidence: IceScoreValue;
  ease: IceScoreValue;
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

export interface HealthDependencyStatus {
  kind: string;
  description: string;
  present: boolean;
  status: 'ok' | 'degraded';
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  visibility: EntityVisibility;
  checkedAt: IsoTimestamp;
  environment: string;
  services: {
    config: HealthDependencyStatus;
    persistence: HealthDependencyStatus;
    auth: HealthDependencyStatus;
    realtime: HealthDependencyStatus;
  };
}

export interface IssueDetailResponse {
  issue: Issue;
  comments: Comment[];
  auditTrail: AuditEntry[];
}

export interface WeeklyPlanDetailResponse {
  weeklyPlan: WeeklyPlan;
  approval: ApprovalMetadata;
  comments: Comment[];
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

export interface WeeklyRetroDetailResponse extends WeeklyArtifactDetailResponse<WeeklyRetro> {}

export interface WeeklyReviewDetailResponse extends WeeklyArtifactDetailResponse<WeeklyReview> {}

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

export interface TeamDirectoryResponse extends PageResponse<Person> {
  totalCount: number;
}
export interface ProgramListResponse extends PageResponse<Program> {}
export interface ProjectListResponse extends PageResponse<Project> {}
export interface IssueListResponse extends PageResponse<Issue> {}
export interface SprintListResponse extends PageResponse<Sprint> {}
export interface WeeklyPlanListResponse extends PageResponse<WeeklyPlan> {}
export interface WeeklyRetroListResponse extends PageResponse<WeeklyRetro> {}
export interface WeeklyReviewListResponse extends PageResponse<WeeklyReview> {}
export interface StandupListResponse extends PageResponse<Standup> {}
export interface NotificationListResponse extends PageResponse<NotificationEnvelope> {}

export type IceScoreValue = 1 | 2 | 3 | 4 | 5;
