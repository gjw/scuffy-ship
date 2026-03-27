import type {
  AuditFields,
  EntityId,
  WorkspaceScopedEntity,
} from './core.js';

export interface LinkedUserAccountRef {
  userId: EntityId;
}

export type PersonUserAccountRef = LinkedUserAccountRef;

export interface WorkspacePersonRecord extends WorkspaceScopedEntity, AuditFields {
  userAccount: LinkedUserAccountRef | null;
  email: string;
  fullName: string;
  title: string | null;
  roleLabel: string | null;
  isDirectoryVisible: boolean;
  capacityHoursPerWeek: number;
  reportsToPersonId: EntityId | null;
}

export type PersonRecord = WorkspacePersonRecord;

export interface Person extends WorkspacePersonRecord {
  userId: LinkedUserAccountRef['userId'] | null;
}
