export type EntityVisibility = 'private' | 'workspace';

export interface WorkspaceScopedEntity {
  id: string;
  workspaceId: string;
  visibility: EntityVisibility;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}
