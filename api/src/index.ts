import type { WorkspaceScopedEntity } from '@ship/shared';

export interface Healthcheck extends WorkspaceScopedEntity {
  status: 'ok';
}

export const apiPlaceholder = (): string => 'ship-api';
