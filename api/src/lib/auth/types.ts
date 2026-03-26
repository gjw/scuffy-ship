export type WorkspaceMembershipRole = 'admin' | 'member';

export interface AuthSession {
  readonly userId: string;
  readonly workspaceId: string;
  readonly membershipRole: WorkspaceMembershipRole;
}

export type SessionResolution =
  | { readonly kind: 'anonymous' }
  | { readonly kind: 'authenticated'; readonly session: AuthSession };

export interface AuthSessionBoundary {
  resolveSession(request: import('../http/types.js').ApiRequest): Promise<SessionResolution>;
}

export const createAnonymousAuthSessionBoundary = (): AuthSessionBoundary => ({
  async resolveSession(): Promise<SessionResolution> {
    return { kind: 'anonymous' };
  },
});
