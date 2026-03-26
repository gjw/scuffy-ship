import type { RealtimeBoundary } from './types.js';

export const createNoopRealtime = (): RealtimeBoundary => ({
  kind: 'noop',
  description: 'Noop realtime adapter used until realtime event transport is implemented.',
  async publish() {
    return undefined;
  },
});
