import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { AdminPage } from './AdminPage.js';

const authContextMocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}));

vi.mock('../auth/AuthContext.js', () => ({
  useAuth: authContextMocks.useAuth,
}));

describe('AdminPage', () => {
  it('renders workspace admin flows for admins', () => {
    authContextMocks.useAuth.mockReturnValue({
      session: {
        workspace: {
          membership: {
            role: 'admin',
          },
        },
      },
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

    expect(markup).toContain('Manage workspace members, roles, and invitations');
    expect(markup).toContain('Invite a workspace member');
    expect(markup).toContain('Active workspace members');
    expect(markup).toContain('Pending invites');
    expect(markup).toContain('Atlas Workspace');
    expect(markup).toContain('Avery Chen');
    expect(markup).toContain('olivia@atlas.dev');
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
