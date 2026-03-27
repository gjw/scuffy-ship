import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import type { WorkspaceAdminSnapshot } from './adminData.js';
import { AdminPage } from './AdminPage.js';

const authContextMocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}));

const adminDataMocks = vi.hoisted(() => ({
  createWorkspaceAdminStore: vi.fn(),
}));

vi.mock('../auth/AuthContext.js', () => ({
  useAuth: authContextMocks.useAuth,
}));

vi.mock('./adminData.js', () => ({
  createWorkspaceAdminStore: adminDataMocks.createWorkspaceAdminStore,
}));

describe('AdminPage', () => {
  it('renders workspace admin loading state for admins before the snapshot resolves', () => {
    authContextMocks.useAuth.mockReturnValue({
      session: {
        workspace: {
          membership: {
            role: 'admin',
          },
        },
      },
    });

    const unresolvedSnapshot = new Promise<WorkspaceAdminSnapshot>(() => {
      // Intentionally unresolved so the server-rendered markup stays in the initial loading state.
    });

    adminDataMocks.createWorkspaceAdminStore.mockReturnValue({
      loadSnapshot: vi.fn().mockReturnValue(unresolvedSnapshot),
      inviteMember: vi.fn(),
      updateMemberRole: vi.fn(),
      updateInviteRole: vi.fn(),
      updateMemberStatus: vi.fn(),
      revokeInvite: vi.fn(),
    });

    const markup = renderToStaticMarkup(
      <AdminPage
        route={{
          key: 'admin',
          path: '/admin',
          label: 'Admin',
          description: 'Workspace administration and governance tools.',
          visibility: 'private',
        }}
      />,
    );

    expect(adminDataMocks.createWorkspaceAdminStore).toHaveBeenCalledWith('admin');
    expect(markup).toContain('Loading workspace admin tools…');
    expect(markup).not.toContain('Invite a workspace member');
  });

  it('blocks non-admin members from workspace administration', () => {
    authContextMocks.useAuth.mockReturnValue({
      session: {
        workspace: {
          membership: {
            role: 'member',
          },
        },
      },
    });

    adminDataMocks.createWorkspaceAdminStore.mockReturnValue({
      loadSnapshot: vi.fn(),
      inviteMember: vi.fn(),
      updateMemberRole: vi.fn(),
      updateInviteRole: vi.fn(),
      updateMemberStatus: vi.fn(),
      revokeInvite: vi.fn(),
    });

    const markup = renderToStaticMarkup(
      <AdminPage
        route={{
          key: 'admin',
          path: '/admin',
          label: 'Admin',
          description: 'Workspace administration and governance tools.',
          visibility: 'private',
        }}
      />,
    );

    expect(markup).toContain('Workspace admin access required');
    expect(markup).toContain('member');
    expect(markup).not.toContain('Invite a workspace member');
  });
});
