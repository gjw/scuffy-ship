export interface Healthcheck {
  id: string;
  workspaceId: string;
  visibility: 'private' | 'workspace';
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  status: 'ok';
}

export const apiPlaceholder = (): string => 'ship-api';
