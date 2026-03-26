import type {
  AuditFields,
  EntityId,
  RichTextDocument,
  WorkspaceScopedEntity,
} from './core.js';

export type CommentParentEntityType =
  | 'program'
  | 'project'
  | 'issue'
  | 'sprint'
  | 'weekly_plan'
  | 'weekly_retro'
  | 'weekly_review'
  | 'standup'
  | 'wiki_page';

export interface Comment extends WorkspaceScopedEntity, AuditFields {
  parentEntityType: CommentParentEntityType;
  parentEntityId: EntityId;
  authorPersonId: EntityId;
  parentCommentId: EntityId | null;
  body: RichTextDocument;
}

export interface WikiPage extends WorkspaceScopedEntity, AuditFields {
  title: string;
  slug: string;
  body: RichTextDocument;
}

export interface ActivityEntry extends WorkspaceScopedEntity {
  actorPersonId: EntityId | null;
  entityType: string;
  entityId: EntityId;
  action: string;
  summary: string;
  metadata: Record<string, string | number | boolean | null>;
}

export interface AuditEntry extends WorkspaceScopedEntity {
  actorPersonId: EntityId | null;
  entityType: string;
  entityId: EntityId;
  changeType: 'created' | 'updated' | 'deleted' | 'restored' | 'approved';
  fieldChanges: Record<string, string | number | boolean | null>;
}
