export interface SessionActor {
  readonly sessionId: string;
  readonly userId: string;
  readonly workspaceId: string;
}

export interface AuthBoundary {
  readonly kind: 'placeholder';
  readonly description: string;
  getSessionActor(requestHeaders: Readonly<Record<string, string | string[] | undefined>>): Promise<SessionActor | null>;
}
