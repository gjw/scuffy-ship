import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  SessionStatus,
  UserAccount,
  Workspace,
  WorkspaceAccessCheck,
  WorkspaceAccessResult,
  WorkspaceMembership,
  WorkspaceMembershipRole,
  WorkspaceSummaryResponse,
} from '@ship/shared';

import type { PersistenceAdapter, SessionRecord } from '../persistence/types.js';
import {
  MEMORY_AUTH_DESCRIPTION,
  MEMORY_AUTH_KIND,
  type AuthBoundary,
  type MemoryAuthOptions,
  type SessionActor,
} from './types.js';

const SESSION_INACTIVITY_MS = 30 * 60 * 1000;
const SESSION_ABSOLUTE_MS = 24 * 60 * 60 * 1000;

const now = (): Date => new Date();

const addMilliseconds = (value: Date, milliseconds: number): string => new Date(value.getTime() + milliseconds).toISOString();

const createHash = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((part) => part.toString(16).padStart(2, '0')).join('');
};

const normalizeEmail = (email: string): string => email.trim().toLowerCase();
const normalizeSlug = (slug: string): string => slug.trim().toLowerCase();
const normalizeDisplayName = (displayName: string): string => displayName.trim();
const normalizeWorkspaceName = (workspaceName: string): string => workspaceName.trim();

const hasRequiredRole = (actual: WorkspaceMembershipRole, minimum: WorkspaceMembershipRole): boolean => {
  if (minimum === 'member') {
    return true;
  }

  return actual === 'admin';
};

const buildWorkspaceSummary = async (
  persistence: PersistenceAdapter,
  workspace: Workspace,
  membership: WorkspaceMembership,
): Promise<WorkspaceSummaryResponse> => ({
  workspace,
  membership,
  peopleCount: await persistence.countPeopleInWorkspace(workspace.id),
  programCount: await persistence.countProgramsInWorkspace(workspace.id),
});

const buildAuthResponse = async (
  persistence: PersistenceAdapter,
  user: UserAccount,
  workspace: Workspace,
  membership: WorkspaceMembership,
  session: SessionRecord,
): Promise<AuthResponse> => ({
  user,
  workspace: await buildWorkspaceSummary(persistence, workspace, membership),
  session,
});

const createSessionRecord = (userId: string, workspaceId: string): SessionRecord => {
  const createdAt = now();
  const lastActivityAt = createdAt.toISOString();

  return {
    sessionId: `session_${crypto.randomUUID()}`,
    sessionToken: crypto.randomUUID(),
    userId,
    workspaceId,
    lastActivityAt,
    expiresAt: addMilliseconds(createdAt, SESSION_INACTIVITY_MS),
    absoluteExpiresAt: addMilliseconds(createdAt, SESSION_ABSOLUTE_MS),
    revokedAt: null,
  };
};

const evaluateSessionStatus = (
  session: SessionRecord | null,
  membership: WorkspaceMembership | null,
): SessionStatus => {
  if (session === null) {
    return {
      active: false,
      reason: 'missing',
      membershipStatus: membership?.status ?? null,
    };
  }

  if (session.revokedAt !== null) {
    return {
      active: false,
      reason: 'revoked',
      membershipStatus: membership?.status ?? null,
    };
  }

  const timestamp = now().toISOString();
  if (session.absoluteExpiresAt <= timestamp) {
    return {
      active: false,
      reason: 'expired_absolute',
      membershipStatus: membership?.status ?? null,
    };
  }

  if (session.expiresAt <= timestamp) {
    return {
      active: false,
      reason: 'expired_inactive',
      membershipStatus: membership?.status ?? null,
    };
  }

  return {
    active: true,
    reason: 'active',
    membershipStatus: membership?.status ?? null,
  };
};

const loadActiveSession = async (persistence: PersistenceAdapter, sessionToken: string): Promise<SessionRecord> => {
  const session = await persistence.findSessionByToken(sessionToken);
  if (session === null) {
    throw new Error('Session not found');
  }

  const sessionStatus = evaluateSessionStatus(session, null);
  if (!sessionStatus.active) {
    await persistence.revokeSession(session.sessionId, now().toISOString());
    throw new Error(`Session is not active: ${sessionStatus.reason}`);
  }

  return session;
};

export const createMemoryAuth = ({ persistence }: MemoryAuthOptions): AuthBoundary => ({
  kind: MEMORY_AUTH_KIND,
  description: MEMORY_AUTH_DESCRIPTION,
  async getSessionActor(sessionToken: string): Promise<SessionActor | null> {
    const session = await persistence.findSessionByToken(sessionToken);
    if (session === null) {
      return null;
    }

    const sessionStatus = evaluateSessionStatus(session, null);
    if (!sessionStatus.active) {
      return null;
    }

    const membership = await persistence.findMembership(session.userId, session.workspaceId);
    if (membership === null || membership.status !== 'active') {
      return null;
    }

    return {
      sessionId: session.sessionId,
      userId: session.userId,
      workspaceId: session.workspaceId,
    };
  },
  async register(request: RegisterRequest): Promise<AuthResponse> {
    const email = normalizeEmail(request.email);
    const slug = normalizeSlug(request.workspaceSlug);
    const displayName = normalizeDisplayName(request.displayName);
    const workspaceName = normalizeWorkspaceName(request.workspaceName);
    const existingUser = await persistence.findUserByEmail(email);
    if (existingUser !== null) {
      throw new Error('User already exists for email');
    }

    const existingWorkspace = await persistence.findWorkspaceBySlug(slug);
    if (existingWorkspace !== null) {
      throw new Error('Workspace slug already exists');
    }

    const user = await persistence.createUser({
      email,
      displayName,
      passwordHash: await createHash(request.password),
    });
    const workspace = await persistence.createWorkspace({
      name: workspaceName,
      slug,
      ownerUserId: user.id,
    });
    const membership = await persistence.createMembership(user.id, workspace.id, 'admin');
    const session = await persistence.createSession(createSessionRecord(user.id, workspace.id));
    return buildAuthResponse(persistence, user, workspace, membership, session);
  },
  async login(request: LoginRequest): Promise<AuthResponse> {
    const email = normalizeEmail(request.email);
    const workspaceSlug = normalizeSlug(request.workspaceSlug);
    const user = await persistence.findUserByEmail(email);
    if (user === null) {
      throw new Error('Invalid credentials');
    }

    const passwordHash = await persistence.getPasswordHash(user.id);
    const requestHash = await createHash(request.password);
    if (passwordHash === null || passwordHash !== requestHash) {
      throw new Error('Invalid credentials');
    }

    const workspace = await persistence.findWorkspaceBySlug(workspaceSlug);
    if (workspace === null) {
      throw new Error('Workspace not found');
    }

    const membership = await persistence.findMembership(user.id, workspace.id);
    if (membership === null || membership.status !== 'active') {
      throw new Error('User is not an active member of workspace');
    }

    const session = await persistence.createSession(createSessionRecord(user.id, workspace.id));
    return buildAuthResponse(persistence, user, workspace, membership, session);
  },
  async refreshSession(sessionToken: string): Promise<AuthResponse> {
    const session = await loadActiveSession(persistence, sessionToken);
    const membership = await persistence.findMembership(session.userId, session.workspaceId);
    if (membership === null || membership.status !== 'active') {
      throw new Error('Membership is not active');
    }

    const user = await persistence.findUserById(session.userId);
    if (user === null) {
      throw new Error('User not found for session');
    }

    const workspace = await persistence.findWorkspaceById(session.workspaceId);
    if (workspace === null) {
      throw new Error('Workspace not found for session');
    }

    const refreshedAt = now();
    const updatedSession: SessionRecord = {
      ...session,
      lastActivityAt: refreshedAt.toISOString(),
      expiresAt: addMilliseconds(refreshedAt, SESSION_INACTIVITY_MS),
    };
    await persistence.updateSession(updatedSession);

    return buildAuthResponse(persistence, user, workspace, membership, updatedSession);
  },
  async logout(sessionToken: string): Promise<void> {
    const session = await persistence.findSessionByToken(sessionToken);
    if (session === null) {
      return;
    }

    await persistence.revokeSession(session.sessionId, now().toISOString());
  },
  async requireWorkspaceAccess(sessionToken: string, access: WorkspaceAccessCheck): Promise<WorkspaceAccessResult> {
    const actor = await this.getSessionActor(sessionToken);
    if (actor === null || actor.workspaceId !== access.workspaceId) {
      throw new Error('Workspace access denied');
    }

    const membership = await persistence.findMembership(actor.userId, actor.workspaceId);
    if (membership === null || membership.status !== 'active') {
      throw new Error('Workspace membership not active');
    }

    return {
      membership,
      allowed: hasRequiredRole(membership.role, access.minimumRole),
    };
  },
  async getSessionStatus(sessionToken: string): Promise<SessionStatus> {
    const session = await persistence.findSessionByToken(sessionToken);
    const membership = session === null ? null : await persistence.findMembership(session.userId, session.workspaceId);
    return evaluateSessionStatus(session, membership);
  },
});
