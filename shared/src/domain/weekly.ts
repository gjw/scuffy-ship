import type {
  ApprovalCapable,
  AuditFields,
  EntityId,
  RichTextDocument,
  WorkspaceScopedEntity,
} from './core.js';

export type WeeklyArtifactKind = 'plan' | 'retro' | 'review';
export type WeeklyReviewRating = 1 | 2 | 3 | 4 | 5;

export interface WeeklyPlan extends WorkspaceScopedEntity, AuditFields, ApprovalCapable {
  personId: EntityId;
  sprintId: EntityId;
  plan: RichTextDocument;
  successCriteria: RichTextDocument;
  confidencePercent: number;
}

export interface WeeklyRetro extends WorkspaceScopedEntity, AuditFields {
  personId: EntityId;
  sprintId: EntityId;
  retro: RichTextDocument;
}

export interface WeeklyReview extends WorkspaceScopedEntity, AuditFields, ApprovalCapable {
  personId: EntityId;
  sprintId: EntityId;
  review: RichTextDocument;
  planValidated: boolean | null;
  rating: WeeklyReviewRating | null;
}

export interface Standup extends WorkspaceScopedEntity, AuditFields {
  personId: EntityId;
  sprintId: EntityId | null;
  yesterday: RichTextDocument;
  today: RichTextDocument;
  blockers: RichTextDocument;
  standupForDate: string;
}

export type WeeklyArtifact = WeeklyPlan | WeeklyRetro | WeeklyReview | Standup;
