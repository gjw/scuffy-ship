export interface RealtimeEvent {
  readonly topic: string;
  readonly entityId: string;
}

export interface RealtimeBoundary {
  readonly kind: 'placeholder';
  readonly description: string;
  publish(event: RealtimeEvent): Promise<void>;
}
