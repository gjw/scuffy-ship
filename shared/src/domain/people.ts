import type {
  AuditFields,
  EntityId,
  WorkspaceScopedEntity,
} from './core.js';

export interface Person extends WorkspaceScopedEntity, AuditFields {
  userId: EntityId | null;
  email: string;
  fullName: string;
  title: string | null;
  roleLabel: string | null;
  isDirectoryVisible: boolean;
  capacityHoursPerWeek: number;
  reportsToPersonId: EntityId | null;
}
