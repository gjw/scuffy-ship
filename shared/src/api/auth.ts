import type { EntityId, IsoTimestamp, UserAccount, WorkspaceMembership, WorkspaceMembershipRole, WorkspaceMembershipStatus, WorkspaceSummaryResponse } from '../index.js';

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  workspaceName: string;
  workspaceSlug: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  workspaceSlug: string;
}

export interface SessionRefreshRequest {
  sessionToken: string;
}

export interface AuthSession {
  sessionId: EntityId;
  sessionToken: string;
  userId: EntityId;
  workspaceId: EntityId;
  expiresAt: IsoTimestamp;
  absoluteExpiresAt: IsoTimestamp;
  lastActivityAt: IsoTimestamp;
}

export interface AuthResponse {
  user: UserAccount;
  workspace: WorkspaceSummaryResponse;
  session: AuthSession;
}

export interface LogoutRequest {
  sessionToken: string;
}

export interface WorkspaceAccessCheck {
  workspaceId: EntityId;
  minimumRole: WorkspaceMembershipRole;
}

export interface WorkspaceAccessResult {
  membership: WorkspaceMembership;
  allowed: boolean;
}

export interface SessionStatus {
  active: boolean;
  reason: 'active' | 'expired_inactive' | 'expired_absolute' | 'revoked' | 'missing';
  membershipStatus: WorkspaceMembershipStatus | null;
}
