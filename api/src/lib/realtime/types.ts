export interface RealtimeEvent {
  readonly topic: string;
  readonly entityId: string;
}

export interface RealtimeBoundary {
  readonly kind: string;
  readonly description: string;
  publish(event: RealtimeEvent): Promise<void>;
}

export interface NoopRealtimeOptions {
  readonly description?: string;
}

export const NOOP_REALTIME_KIND = 'noop';
export const NOOP_REALTIME_DESCRIPTION = 'Noop realtime adapter used until realtime event transport is implemented.';
