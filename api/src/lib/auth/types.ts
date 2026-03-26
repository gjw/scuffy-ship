import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  SessionStatus,
  WorkspaceAccessCheck,
  WorkspaceAccessResult,
} from '@ship/shared';

import type { PersistenceAdapter } from '../persistence/types.js';

export interface SessionActor {
  sessionId: string;
  userId: string;
  workspaceId: string;
}

export interface AuthBoundary {
  readonly kind: string;
  readonly description: string;
  getSessionActor(sessionToken: string): Promise<SessionActor | null>;
  register(request: RegisterRequest): Promise<AuthResponse>;
  login(request: LoginRequest): Promise<AuthResponse>;
  refreshSession(sessionToken: string): Promise<AuthResponse>;
  logout(sessionToken: string): Promise<void>;
  requireWorkspaceAccess(sessionToken: string, access: WorkspaceAccessCheck): Promise<WorkspaceAccessResult>;
  getSessionStatus(sessionToken: string): Promise<SessionStatus>;
}

export interface MemoryAuthOptions {
  readonly persistence: PersistenceAdapter;
}

export const MEMORY_AUTH_KIND = 'memory';
export const MEMORY_AUTH_DESCRIPTION = 'In-memory authentication, session lifecycle, and workspace access boundary.';
