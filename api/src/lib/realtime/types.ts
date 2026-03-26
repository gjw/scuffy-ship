export interface RealtimeEvent {
  readonly type: string;
  readonly workspaceId: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface RealtimeBoundary {
  publish(event: RealtimeEvent): Promise<void>;
}

export const createNoopRealtimeBoundary = (): RealtimeBoundary => ({
  async publish(): Promise<void> {
    return undefined;
  },
});
