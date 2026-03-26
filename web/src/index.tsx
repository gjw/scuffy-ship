import type { EntityVisibility } from '@ship/shared';

export const webPlaceholder = (visibility: EntityVisibility = 'workspace'): string =>
  `ship-web:${visibility}`;
