import type {
  ApprovalCapable,
  AuditFields,
  DescribedEntity,
  EntityId,
  NamedEntity,
  OwnershipRaci,
  RichTextDocument,
  WorkspaceScopedEntity,
} from './core.js';

export type ProjectApprovalTarget = 'plan' | 'retro';
export type IssuePriority = 'low' | 'medium' | 'high' | 'urgent';
export type IssueStatus =
  | 'triage'
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'in_review'
  | 'done'
  | 'cancelled';
export type SprintStatus = 'planning' | 'active' | 'completed';

export interface IceScore {
  impact: 1 | 2 | 3 | 4 | 5;
  confidence: 1 | 2 | 3 | 4 | 5;
  ease: 1 | 2 | 3 | 4 | 5;
}

export interface Program
  extends WorkspaceScopedEntity,
    AuditFields,
    NamedEntity,
    DescribedEntity,
    OwnershipRaci {
  emoji: string | null;
  color: string | null;
}

export interface ProjectApprovalSet {
  plan: ApprovalCapable['approval'];
  retro: ApprovalCapable['approval'];
}

export interface Project
  extends WorkspaceScopedEntity,
    AuditFields,
    NamedEntity,
    DescribedEntity,
    OwnershipRaci {
  programId: EntityId;
  ownerPersonId: EntityId | null;
  iceScore: IceScore;
  planDocument: RichTextDocument;
  retroDocument: RichTextDocument;
  approvals: ProjectApprovalSet;
}

export interface Sprint extends WorkspaceScopedEntity, AuditFields, NamedEntity {
  programId: EntityId;
  sprintNumber: number;
  status: SprintStatus;
  startsAt: string;
  endsAt: string;
}

export interface Issue extends WorkspaceScopedEntity, AuditFields {
  programId: EntityId;
  projectId: EntityId | null;
  sprintId: EntityId | null;
  assigneePersonId: EntityId | null;
  parentIssueId: EntityId | null;
  title: string;
  description: RichTextDocument;
  status: IssueStatus;
  priority: IssuePriority;
  estimatePoints: number | null;
  dueDate: string | null;
  rejectionReason: string | null;
}

export type PlanningEntity = Program | Project | Sprint | Issue;
