import type { EntityId, WorkspaceScopedEntity } from './core.js';

export type NotificationType =
  | 'approval_requested'
  | 'approval_approved'
  | 'approval_changes_requested'
  | 'approval_rejected'
  | 'issue_assigned'
  | 'sprint_status_changed'
  | 'upstream_issue_closed';

export interface Notification extends WorkspaceScopedEntity {
  personId: EntityId;
  type: NotificationType;
  title: string;
  body: string;
  relatedEntityType: string;
  relatedEntityId: EntityId;
  readAt: string | null;
}
