import type {
  AuditFields,
  EntityId,
  WorkspaceScopedEntity,
} from './core.js';

export interface PersonUserAccountRef {
  userId: EntityId;
}

export interface PersonRecord extends WorkspaceScopedEntity, AuditFields {
  userAccount: PersonUserAccountRef | null;
  email: string;
  fullName: string;
  title: string | null;
  roleLabel: string | null;
  isDirectoryVisible: boolean;
  capacityHoursPerWeek: number;
  reportsToPersonId: EntityId | null;
}

export interface Person extends PersonRecord {
  userId: EntityId | null;
}
