import type { UserAccount, Workspace, WorkspaceMembership, WorkspaceMembershipRole } from '@ship/shared';

import type { CreateUserInput, CreateWorkspaceInput, PersistenceAdapter, SessionRecord } from './types.js';

interface StoredUser {
  account: UserAccount;
  passwordHash: string;
}

const createId = (prefix: string): string => `${prefix}_${crypto.randomUUID()}`;

const now = (): string => new Date().toISOString();

export const createMemoryPersistence = (): PersistenceAdapter => {
  const usersById = new Map<string, StoredUser>();
  const userIdsByEmail = new Map<string, string>();
  const workspacesById = new Map<string, Workspace>();
  const workspaceIdsBySlug = new Map<string, string>();
  const membershipsByKey = new Map<string, WorkspaceMembership>();
  const sessionsById = new Map<string, SessionRecord>();
  const sessionIdsByToken = new Map<string, string>();

  const membershipKey = (userId: string, workspaceId: string): string => `${userId}:${workspaceId}`;

  return {
    kind: 'memory',
    description: 'In-memory auth/session/workspace persistence for app skeleton integration.',
    async isHealthy() {
      return true;
    },
    async findUserByEmail(email) {
      const userId = userIdsByEmail.get(email.toLowerCase());
      if (userId === undefined) {
        return null;
      }

      return usersById.get(userId)?.account ?? null;
    },
    async findUserById(userId) {
      return usersById.get(userId)?.account ?? null;
    },
    async getPasswordHash(userId) {
      return usersById.get(userId)?.passwordHash ?? null;
    },
    async createUser(input: CreateUserInput) {
      const timestamp = now();
      const user: UserAccount = {
        id: createId('user'),
        email: input.email.toLowerCase(),
        displayName: input.displayName,
        lastActiveAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: null,
        updatedByPersonId: null,
      };
      usersById.set(user.id, { account: user, passwordHash: input.passwordHash });
      userIdsByEmail.set(user.email, user.id);
      return user;
    },
    async findWorkspaceBySlug(slug) {
      const workspaceId = workspaceIdsBySlug.get(slug.toLowerCase());
      if (workspaceId === undefined) {
        return null;
      }

      return workspacesById.get(workspaceId) ?? null;
    },
    async findWorkspaceById(workspaceId) {
      return workspacesById.get(workspaceId) ?? null;
    },
    async createWorkspace(input: CreateWorkspaceInput) {
      const timestamp = now();
      const workspace: Workspace = {
        id: createId('workspace'),
        workspaceId: createId('scope'),
        slug: input.slug.toLowerCase(),
        name: input.name,
        defaultTimezone: 'UTC',
        visibility: 'workspace',
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: input.ownerUserId,
        updatedByPersonId: input.ownerUserId,
      };
      workspacesById.set(workspace.id, workspace);
      workspaceIdsBySlug.set(workspace.slug, workspace.id);
      return workspace;
    },
    async createMembership(userId, workspaceId, role: WorkspaceMembershipRole) {
      const timestamp = now();
      const membership: WorkspaceMembership = {
        id: createId('membership'),
        workspaceId,
        userId,
        role,
        status: 'active',
        invitedByPersonId: null,
        joinedAt: timestamp,
        visibility: 'workspace',
        deletedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
        createdByPersonId: userId,
        updatedByPersonId: userId,
      };
      membershipsByKey.set(membershipKey(userId, workspaceId), membership);
      return membership;
    },
    async findMembership(userId, workspaceId) {
      return membershipsByKey.get(membershipKey(userId, workspaceId)) ?? null;
    },
    async listMembershipsForUser(userId) {
      return Array.from(membershipsByKey.values()).filter((membership) => membership.userId === userId);
    },
    async createSession(session) {
      sessionsById.set(session.sessionId, session);
      sessionIdsByToken.set(session.sessionToken, session.sessionId);
      return session;
    },
    async findSessionByToken(sessionToken) {
      const sessionId = sessionIdsByToken.get(sessionToken);
      if (sessionId === undefined) {
        return null;
      }

      return sessionsById.get(sessionId) ?? null;
    },
    async updateSession(session) {
      sessionsById.set(session.sessionId, session);
      sessionIdsByToken.set(session.sessionToken, session.sessionId);
      return session;
    },
    async revokeSession(sessionId, revokedAt) {
      const session = sessionsById.get(sessionId);
      if (session === undefined) {
        return;
      }

      sessionsById.set(sessionId, {
        ...session,
        revokedAt,
      });
    },
    async countPeopleInWorkspace(workspaceId) {
      return Array.from(membershipsByKey.values()).filter((membership) => membership.workspaceId === workspaceId).length;
    },
    async countProgramsInWorkspace() {
      return 0;
    },
  };
};
