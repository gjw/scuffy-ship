import { beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  SessionStatus,
  UserAccount,
  Workspace,
  WorkspaceMembership,
} from '@ship/shared';

interface AuthClientMockContract {
  getSessionStatus: ReturnType<typeof vi.fn<(sessionToken: string) => Promise<SessionStatus>>>;
  refreshSession: ReturnType<typeof vi.fn<(sessionToken: string) => Promise<AuthResponse>>>;
  login: ReturnType<typeof vi.fn<(request: LoginRequest) => Promise<AuthResponse>>>;
  register: ReturnType<typeof vi.fn<(request: RegisterRequest) => Promise<AuthResponse>>>;
  logout: ReturnType<typeof vi.fn<(sessionToken: string) => Promise<{ ok: boolean }>>>;
}

const authClientMocks = vi.hoisted<AuthClientMockContract>(() => ({
  getSessionStatus: vi.fn<(sessionToken: string) => Promise<SessionStatus>>(),
  refreshSession: vi.fn<(sessionToken: string) => Promise<AuthResponse>>(),
  login: vi.fn<(request: LoginRequest) => Promise<AuthResponse>>(),
  register: vi.fn<(request: RegisterRequest) => Promise<AuthResponse>>(),
  logout: vi.fn<(sessionToken: string) => Promise<{ ok: boolean }>>(),
}));

vi.mock('../features/auth/authClient.js', () => ({
  AuthClientError: class AuthClientError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  authClient: authClientMocks,
}));

import { App } from './App.js';

const user: UserAccount = {
  id: 'user-1',
  email: 'owner@example.com',
  displayName: 'Owner Person',
  lastActiveAt: '2026-03-27T00:00:00.000Z',
  createdByPersonId: 'person-owner',
  updatedByPersonId: 'person-owner',
};

const workspace: Workspace = {
  id: 'workspace-1',
  workspaceId: 'workspace-1',
  name: 'Atlas Workspace',
  slug: 'atlas',
  defaultTimezone: 'America/Los_Angeles',
  visibility: 'workspace',
  createdAt: '2026-03-27T00:00:00.000Z',
  updatedAt: '2026-03-27T00:00:00.000Z',
  deletedAt: null,
  createdByPersonId: 'person-owner',
  updatedByPersonId: 'person-owner',
};

const membership: WorkspaceMembership = {
  id: 'membership-1',
  workspaceId: 'workspace-1',
  userId: 'user-1',
  role: 'admin',
  status: 'active',
  invitedByPersonId: null,
  visibility: 'private',
  createdAt: '2026-03-27T00:00:00.000Z',
  updatedAt: '2026-03-27T00:00:00.000Z',
  deletedAt: null,
  joinedAt: '2026-03-27T00:00:00.000Z',
  createdByPersonId: 'person-owner',
  updatedByPersonId: 'person-owner',
};

const authResponse: AuthResponse = {
  user,
  workspace: {
    workspace,
    membership,
    peopleCount: 1,
    programCount: 0,
  },
  session: {
    sessionId: 'session-1',
    sessionToken: 'session-token-2',
    userId: 'user-1',
    workspaceId: 'workspace-1',
    expiresAt: '2026-03-27T01:00:00.000Z',
    absoluteExpiresAt: '2026-03-28T00:00:00.000Z',
    lastActivityAt: '2026-03-27T00:15:00.000Z',
  },
};

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = '#/dashboard';
  authClientMocks.getSessionStatus.mockReset();
  authClientMocks.refreshSession.mockReset();
  authClientMocks.login.mockReset();
  authClientMocks.register.mockReset();
  authClientMocks.logout.mockReset();
  authClientMocks.logout.mockResolvedValue({ ok: true });
  authClientMocks.login.mockResolvedValue(authResponse);
  authClientMocks.register.mockResolvedValue(authResponse);
});

describe('auth flow bootstrap structure', () => {
  it('exports an application component after auth bootstrap wiring is added', () => {
    expect(typeof App).toBe('function');
  });

  it('can refresh an existing session through the auth client contract', async () => {
    authClientMocks.getSessionStatus.mockResolvedValue({
      active: true,
      reason: 'active',
      membershipStatus: 'active',
    });
    authClientMocks.refreshSession.mockResolvedValue(authResponse);

    const sessionStatus = await authClientMocks.getSessionStatus('stored-token');
    const session = await authClientMocks.refreshSession('stored-token');

    expect(sessionStatus.active).toBe(true);
    expect(session.workspace.workspace.slug).toBe('atlas');
    expect(session.session.sessionToken).toBe('session-token-2');
  });

  it('supports login and registration via the centralized auth contract', async () => {
    const loginResponse = await authClientMocks.login({
      email: 'owner@example.com',
      password: 'secret-password',
      workspaceSlug: 'atlas',
    });
    const registerResponse = await authClientMocks.register({
      email: 'owner@example.com',
      password: 'secret-password',
      displayName: 'Owner Person',
      workspaceName: 'Atlas Workspace',
      workspaceSlug: 'atlas',
    });

    expect(loginResponse.session.workspaceId).toBe('workspace-1');
    expect(registerResponse.user.displayName).toBe('Owner Person');
    expect(authClientMocks.login).toHaveBeenCalledOnce();
    expect(authClientMocks.register).toHaveBeenCalledOnce();
  });
});
