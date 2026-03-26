import type {
  AuthSession,
  EntityId,
  UserAccount,
  Workspace,
  WorkspaceMembership,
  WorkspaceMembershipRole,
} from '@ship/shared';

export interface CreateUserInput {
  email: string;
  displayName: string;
  passwordHash: string;
}

export interface CreateWorkspaceInput {
  name: string;
  slug: string;
  ownerUserId: EntityId;
}

export interface SessionRecord extends AuthSession {
  revokedAt: string | null;
}

export interface PersistenceAdapter {
  readonly kind: 'memory';
  readonly description: string;
  isHealthy(): Promise<boolean>;
  findUserByEmail(email: string): Promise<UserAccount | null>;
  findUserById(userId: EntityId): Promise<UserAccount | null>;
  getPasswordHash(userId: EntityId): Promise<string | null>;
  createUser(input: CreateUserInput): Promise<UserAccount>;
  findWorkspaceBySlug(slug: string): Promise<Workspace | null>;
  findWorkspaceById(workspaceId: EntityId): Promise<Workspace | null>;
  createWorkspace(input: CreateWorkspaceInput): Promise<Workspace>;
  createMembership(userId: EntityId, workspaceId: EntityId, role: WorkspaceMembershipRole): Promise<WorkspaceMembership>;
  findMembership(userId: EntityId, workspaceId: EntityId): Promise<WorkspaceMembership | null>;
  listMembershipsForUser(userId: EntityId): Promise<readonly WorkspaceMembership[]>;
  createSession(session: SessionRecord): Promise<SessionRecord>;
  findSessionByToken(sessionToken: string): Promise<SessionRecord | null>;
  updateSession(session: SessionRecord): Promise<SessionRecord>;
  revokeSession(sessionId: EntityId, revokedAt: string): Promise<void>;
  countPeopleInWorkspace(workspaceId: EntityId): Promise<number>;
  countProgramsInWorkspace(workspaceId: EntityId): Promise<number>;
}
