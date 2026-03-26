export interface RealtimeEvent {
  readonly topic: string;
  readonly entityId: string;
}

export interface RealtimeBoundary {
  readonly kind: string;
  readonly description: string;
  publish(event: RealtimeEvent): Promise<void>;
}
