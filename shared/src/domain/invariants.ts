import type {
  EntityId,
  EntityVisibility,
  WorkspaceMembershipRole,
} from '../index.js';
import type {
  IssueStatus,
  SprintStatus,
} from './planning.js';
import type { ApprovalState } from './core.js';

export interface IssueWorkspaceInvariant {
  issueWorkspaceId: EntityId;
  programWorkspaceId: EntityId;
  projectWorkspaceId: EntityId | null;
  sprintWorkspaceId: EntityId | null;
  assigneeWorkspaceId: EntityId | null;
}

export interface IssueProgramConsistencyInvariant {
  issueProgramId: EntityId;
  projectProgramId: EntityId | null;
  sprintProgramId: EntityId | null;
}

export interface WeeklyArtifactUniquenessInvariant {
  personId: EntityId;
  sprintId: EntityId;
  artifactType: 'weekly_plan' | 'weekly_retro' | 'weekly_review';
}

export interface VisibilityInvariant {
  entityVisibility: EntityVisibility;
  isCreatorOnlyAccessible: boolean;
}

export interface WorkspaceMembershipInvariant {
  membershipRole: WorkspaceMembershipRole;
  canAdminWorkspace: boolean;
}

export interface PersonWorkspaceInvariant {
  personWorkspaceId: EntityId;
  managerWorkspaceId: EntityId | null;
  linkedUserId: EntityId | null;
  linkedUserMembershipWorkspaceIds: readonly EntityId[];
}

export interface ApprovalStateInvariant {
  state: ApprovalState;
  requiresApprovalSnapshot: boolean;
  indicatesChangedAfterApproval: boolean;
}

export interface IssueStateTransition {
  from: IssueStatus;
  to: IssueStatus;
}

export interface SprintStateTransition {
  from: SprintStatus;
  to: SprintStatus;
}

export const issueTerminalStatuses: readonly IssueStatus[] = ['done', 'cancelled'];

export const issueStateTransitions: readonly IssueStateTransition[] = [
  { from: 'triage', to: 'backlog' },
  { from: 'backlog', to: 'todo' },
  { from: 'todo', to: 'in_progress' },
  { from: 'in_progress', to: 'in_review' },
  { from: 'in_review', to: 'done' },
  { from: 'triage', to: 'cancelled' },
  { from: 'backlog', to: 'cancelled' },
  { from: 'todo', to: 'cancelled' },
  { from: 'in_progress', to: 'cancelled' },
  { from: 'in_review', to: 'cancelled' },
];

export const sprintStateTransitions: readonly SprintStateTransition[] = [
  { from: 'planning', to: 'active' },
  { from: 'active', to: 'completed' },
];

export const approvalStateInvariants: readonly ApprovalStateInvariant[] = [
  {
    state: 'pending',
    requiresApprovalSnapshot: false,
    indicatesChangedAfterApproval: false,
  },
  {
    state: 'approved',
    requiresApprovalSnapshot: true,
    indicatesChangedAfterApproval: false,
  },
  {
    state: 'changed_since_approved',
    requiresApprovalSnapshot: true,
    indicatesChangedAfterApproval: true,
  },
  {
    state: 'changes_requested',
    requiresApprovalSnapshot: false,
    indicatesChangedAfterApproval: false,
  },
];
