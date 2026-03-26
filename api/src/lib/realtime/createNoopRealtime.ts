import {
  NOOP_REALTIME_DESCRIPTION,
  NOOP_REALTIME_KIND,
  type NoopRealtimeOptions,
  type RealtimeBoundary,
} from './types.js';

export const createNoopRealtime = (options: NoopRealtimeOptions = {}): RealtimeBoundary => ({
  kind: NOOP_REALTIME_KIND,
  description: options.description ?? NOOP_REALTIME_DESCRIPTION,
  async publish() {
    return undefined;
  },
});
