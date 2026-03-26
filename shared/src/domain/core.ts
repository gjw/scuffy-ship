export type EntityId = string;
export type IsoTimestamp = string;
export type RichTextDocument = string;

export type EntityVisibility = 'private' | 'workspace';

export interface SoftDeletable {
  deletedAt: IsoTimestamp | null;
}

export interface Timestamps {
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface WorkspaceScoped {
  workspaceId: EntityId;
}

export interface VisibilityScoped {
  visibility: EntityVisibility;
}

export interface IdentifiedEntity {
  id: EntityId;
}

export interface WorkspaceScopedEntity
  extends IdentifiedEntity,
    WorkspaceScoped,
    VisibilityScoped,
    Timestamps,
    SoftDeletable {}

export interface NamedEntity {
  name: string;
}

export interface DescribedEntity {
  description: RichTextDocument;
}

export interface OwnershipRaci {
  responsiblePersonId: EntityId | null;
  accountablePersonId: EntityId | null;
  consultedPersonIds: EntityId[];
  informedPersonIds: EntityId[];
}

export interface ApprovalSnapshot {
  approverPersonId: EntityId;
  approvedAt: IsoTimestamp;
  approvedVersion: number;
}

export type ApprovalState =
  | 'pending'
  | 'approved'
  | 'changed_since_approved'
  | 'changes_requested';

export interface ApprovalMetadata {
  state: ApprovalState;
  currentVersion: number;
  lastApproved: ApprovalSnapshot | null;
  changesRequestedByPersonId: EntityId | null;
  changesRequestedAt: IsoTimestamp | null;
  changeRequestReason: string | null;
}

export type ApprovalTarget = 'plan' | 'retro' | 'review';

export interface ApprovalCapable {
  approval: ApprovalMetadata;
}

export interface AuditFields {
  createdByPersonId: EntityId | null;
  updatedByPersonId: EntityId | null;
}
