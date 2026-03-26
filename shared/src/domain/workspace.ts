import type { AuditFields, EntityId, WorkspaceScopedEntity } from './core.js';

export type WorkspaceMembershipRole = 'admin' | 'member';
export type WorkspaceMembershipStatus = 'invited' | 'active' | 'suspended' | 'removed';

export interface Workspace extends WorkspaceScopedEntity, AuditFields {
  slug: string;
  name: string;
  defaultTimezone: string;
}

export interface UserAccount extends AuditFields {
  id: EntityId;
  email: string;
  displayName: string;
  lastActiveAt: string | null;
}

export interface WorkspaceMembership extends WorkspaceScopedEntity, AuditFields {
  userId: EntityId;
  role: WorkspaceMembershipRole;
  status: WorkspaceMembershipStatus;
  invitedByPersonId: EntityId | null;
  joinedAt: string | null;
}
