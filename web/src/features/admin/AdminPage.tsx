import type {
  WorkspaceMemberInviteRequest,
  WorkspaceMemberSummary,
  WorkspaceInviteSummary,
  WorkspaceMembershipRole,
} from '@ship/shared';
import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { useAuth } from '../auth/AuthContext.js';
import { createWorkspaceAdminStore, type WorkspaceAdminSnapshot } from './adminData.js';

interface AdminPageProps {
  route: AppRoute;
}

interface InviteFormState {
  email: string;
  role: WorkspaceMembershipRole;
}

const styles = {
  page: {
    display: 'grid',
    gap: '24px',
  },
  hero: {
    border: '1px solid #334155',
    borderRadius: '18px',
    padding: '24px',
    background: 'linear-gradient(135deg, rgba(30,41,59,0.96), rgba(15,23,42,0.96))',
    display: 'grid',
    gap: '18px',
  },
  eyebrow: {
    margin: 0,
    fontSize: '0.8rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    color: '#93c5fd',
  },
  title: {
    margin: '0 0 8px',
    fontSize: '1.8rem',
  },
  text: {
    margin: 0,
    color: '#cbd5e1',
    lineHeight: 1.6,
    maxWidth: '72ch',
  },
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '12px',
  },
  statCard: {
    border: '1px solid #334155',
    borderRadius: '14px',
    padding: '16px',
    backgroundColor: '#0f172a',
  },
  statLabel: {
    margin: '0 0 8px',
    fontSize: '0.75rem',
    color: '#94a3b8',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
  },
  statValue: {
    margin: 0,
    fontSize: '1.5rem',
    fontWeight: 700,
  },
  split: {
    display: 'grid',
    gridTemplateColumns: 'minmax(280px, 0.9fr) minmax(0, 1.1fr)',
    gap: '24px',
    alignItems: 'start',
  },
  panel: {
    border: '1px solid #334155',
    borderRadius: '18px',
    backgroundColor: '#0f172a',
    overflow: 'hidden',
  },
  panelBody: {
    padding: '20px',
    display: 'grid',
    gap: '16px',
  },
  panelTitle: {
    margin: 0,
    fontSize: '1.1rem',
  },
  form: {
    display: 'grid',
    gap: '14px',
  },
  field: {
    display: 'grid',
    gap: '6px',
  },
  label: {
    color: '#cbd5e1',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  input: {
    borderRadius: '10px',
    border: '1px solid #334155',
    backgroundColor: '#020617',
    color: '#f8fafc',
    padding: '10px 12px',
    font: 'inherit',
  },
  button: {
    border: '1px solid #2563eb',
    borderRadius: '12px',
    padding: '10px 14px',
    backgroundColor: '#2563eb',
    color: '#eff6ff',
    cursor: 'pointer',
    fontWeight: 700,
  },
  secondaryButton: {
    border: '1px solid #475569',
    borderRadius: '10px',
    padding: '8px 12px',
    backgroundColor: '#020617',
    color: '#e2e8f0',
    cursor: 'pointer',
    fontWeight: 600,
  },
  dangerButton: {
    border: '1px solid #b91c1c',
    borderRadius: '10px',
    padding: '8px 12px',
    backgroundColor: '#450a0a',
    color: '#fecaca',
    cursor: 'pointer',
    fontWeight: 600,
  },
  note: {
    margin: 0,
    color: '#94a3b8',
    lineHeight: 1.5,
  },
  callout: {
    border: '1px solid #1e3a8a',
    borderRadius: '14px',
    backgroundColor: '#172554',
    padding: '14px 16px',
    color: '#dbeafe',
  },
  warning: {
    border: '1px solid #92400e',
    borderRadius: '16px',
    backgroundColor: '#451a03',
    padding: '24px',
    display: 'grid',
    gap: '12px',
  },
  success: {
    margin: 0,
    borderRadius: '10px',
    border: '1px solid #14532d',
    backgroundColor: '#052e16',
    color: '#bbf7d0',
    padding: '10px 12px',
  },
  error: {
    margin: 0,
    borderRadius: '10px',
    border: '1px solid #7f1d1d',
    backgroundColor: '#450a0a',
    color: '#fecaca',
    padding: '10px 12px',
  },
  list: {
    display: 'grid',
    gap: '12px',
  },
  row: {
    border: '1px solid #1e293b',
    borderRadius: '14px',
    backgroundColor: '#111827',
    padding: '16px',
    display: 'grid',
    gap: '14px',
  },
  rowHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '12px',
    alignItems: 'start',
    flexWrap: 'wrap' as const,
  },
  name: {
    margin: 0,
    fontSize: '1rem',
  },
  meta: {
    margin: '4px 0 0',
    color: '#94a3b8',
    fontSize: '0.9rem',
  },
  badgeRow: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap' as const,
  },
  badge: {
    borderRadius: '999px',
    border: '1px solid #475569',
    padding: '4px 10px',
    fontSize: '0.8rem',
    backgroundColor: '#0f172a',
    color: '#e2e8f0',
  },
  actionRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
  },
  emptyState: {
    margin: 0,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
} as const;

const initialInviteForm: InviteFormState = {
  email: '',
  role: 'member',
};

function formatRole(role: WorkspaceMembershipRole): string {
  return role === 'admin' ? 'Admin' : 'Member';
}

function formatMemberTitle(member: WorkspaceMemberSummary): string {
  return member.person?.title ?? member.user?.displayName ?? 'Workspace member';
}

function formatInviteTitle(invite: WorkspaceInviteSummary): string {
  return invite.invitedPerson?.title ?? invite.invitedUser?.displayName ?? 'Pending invitation';
}

function parseRole(value: string, availableRoles: readonly WorkspaceMembershipRole[]): WorkspaceMembershipRole {
  return availableRoles.find((role) => role === value) ?? availableRoles[0] ?? 'member';
}

export function AdminPage({ route }: AdminPageProps) {
  const auth = useAuth();
  const viewerRole = auth.session?.workspace.membership.role ?? 'member';
  const isAdmin = viewerRole === 'admin';
  const [snapshot, setSnapshot] = useState<WorkspaceAdminSnapshot | null>(null);
  const [inviteForm, setInviteForm] = useState<InviteFormState>(initialInviteForm);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const store = useMemo(() => createWorkspaceAdminStore(viewerRole), [viewerRole]);

  useEffect(() => {
    let cancelled = false;

    const load = async (): Promise<void> => {
      try {
        const nextSnapshot = await store.loadSnapshot();
        if (!cancelled) {
          setSnapshot(nextSnapshot);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : 'Failed to load workspace admin state.');
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [store]);

  const refreshSnapshot = async (): Promise<void> => {
    const nextSnapshot = await store.loadSnapshot();
    setSnapshot(nextSnapshot);
  };

  const clearFeedback = (): void => {
    if (statusMessage !== null) {
      setStatusMessage(null);
    }
    if (errorMessage !== null) {
      setErrorMessage(null);
    }
  };

  const handleInviteSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    clearFeedback();

    const request: WorkspaceMemberInviteRequest = {
      email: inviteForm.email,
      role: inviteForm.role,
    };

    try {
      await store.inviteMember(request);
      await refreshSnapshot();
      setInviteForm(initialInviteForm);
      setStatusMessage(`Invitation queued for ${request.email.trim().toLowerCase()}.`);
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to queue invite.');
    }
  };

  const handleMemberRoleChange = async (membershipId: string, role: WorkspaceMembershipRole): Promise<void> => {
    clearFeedback();

    try {
      await store.updateMemberRole(membershipId, { role });
      await refreshSnapshot();
      setStatusMessage(`Updated member role to ${formatRole(role)}.`);
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update member role.');
    }
  };

  const handleInviteRoleChange = async (membershipId: string, role: WorkspaceMembershipRole): Promise<void> => {
    clearFeedback();

    try {
      await store.updateInviteRole(membershipId, { role });
      await refreshSnapshot();
      setStatusMessage(`Updated pending invite to ${formatRole(role)} access.`);
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update invite role.');
    }
  };

  const handleSuspendMember = async (membershipId: string): Promise<void> => {
    clearFeedback();

    try {
      await store.updateMemberStatus(membershipId, { status: 'suspended' });
      await refreshSnapshot();
      setStatusMessage('Member access suspended.');
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to suspend member.');
    }
  };

  const handleRemoveMember = async (membershipId: string): Promise<void> => {
    clearFeedback();

    try {
      await store.updateMemberStatus(membershipId, { status: 'removed' });
      await refreshSnapshot();
      setStatusMessage('Member removed from workspace access.');
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to remove member.');
    }
  };

  const handleRevokeInvite = async (membershipId: string): Promise<void> => {
    clearFeedback();

    try {
      await store.revokeInvite(membershipId);
      await refreshSnapshot();
      setStatusMessage('Pending invite revoked.');
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to revoke invite.');
    }
  };

  if (!isAdmin) {
    return (
      <section style={styles.warning}>
        <p style={styles.eyebrow}>{route.label}</p>
        <h3 style={styles.title}>Workspace admin access required</h3>
        <p style={styles.text}>
          This route is reserved for admins because it controls invitations, membership roles, and workspace access.
          Your current membership role is <strong>{viewerRole}</strong>.
        </p>
        <p style={styles.text}>
          Ask an existing admin to promote your membership before attempting workspace administration flows.
        </p>
      </section>
    );
  }

  if (snapshot === null) {
    return <p>Loading workspace admin tools…</p>;
  }

  const activeMembers = snapshot.members.filter((member) => member.membership.status === 'active');
  const pendingInvites = snapshot.invites.filter((invite) => invite.membership.status === 'invited');
  const handleInviteRoleSelect = (event: ChangeEvent<HTMLSelectElement>): void => {
    const role = parseRole(event.target.value, snapshot.roleOptions);
    setInviteForm((current) => ({ ...current, role }));
  };

  return (
    <div style={styles.page}>
      <section style={styles.hero}>
        <div>
          <p style={styles.eyebrow}>{route.label}</p>
          <h3 style={styles.title}>Manage workspace members, roles, and invitations</h3>
          <p style={styles.text}>
            The admin surface keeps workspace creation context, active member management, and pending invites together so
            role changes and access removal remain auditable in one route shell.
          </p>
        </div>
        <div style={styles.callout}>
          <strong>{snapshot.workspaceSummary.workspace.name}</strong> · {snapshot.workspaceSummary.workspace.slug}
          <div>Role gate enforced through the authenticated workspace membership contract.</div>
        </div>
        <div style={styles.statGrid}>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Active members</p>
            <p style={styles.statValue}>{activeMembers.length}</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Pending invites</p>
            <p style={styles.statValue}>{pendingInvites.length}</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Programs in workspace</p>
            <p style={styles.statValue}>{snapshot.workspaceSummary.programCount}</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Your admin role</p>
            <p style={styles.statValue}>{formatRole(snapshot.workspaceSummary.membership.role)}</p>
          </div>
        </div>
      </section>

      {statusMessage === null ? null : <p style={styles.success}>{statusMessage}</p>}
      {errorMessage === null ? null : <p style={styles.error}>{errorMessage}</p>}

      <section style={styles.split}>
        <div style={styles.panel}>
          <div style={styles.panelBody}>
            <h4 style={styles.panelTitle}>Invite a workspace member</h4>
            <p style={styles.note}>
              Create a pending invite with the initial role assignment so admins can represent end-to-end onboarding
              without leaving the admin route.
            </p>
            <form style={styles.form} onSubmit={handleInviteSubmit}>
              <label style={styles.field}>
                <span style={styles.label}>Email</span>
                <input
                  style={styles.input}
                  type="email"
                  value={inviteForm.email}
                  onChange={(event) => setInviteForm((current) => ({ ...current, email: event.target.value }))}
                  placeholder="teammate@atlas.dev"
                  required
                />
              </label>
              <label style={styles.field}>
                <span style={styles.label}>Role</span>
                <select style={styles.input} value={inviteForm.role} onChange={handleInviteRoleSelect}>
                  {snapshot.roleOptions.map((role) => (
                    <option key={role} value={role}>
                      {formatRole(role)}
                    </option>
                  ))}
                </select>
              </label>
              <button style={styles.button} type="submit">
                Send invite
              </button>
            </form>
          </div>
        </div>

        <div style={styles.panel}>
          <div style={styles.panelBody}>
            <h4 style={styles.panelTitle}>Workspace creation context</h4>
            <p style={styles.note}>
              Initial workspace registration establishes the first admin. Ongoing admin work then centers on member role
              changes, new invites, and removing access while preserving workspace-level visibility.
            </p>
            <div style={styles.statGrid}>
              <div style={styles.statCard}>
                <p style={styles.statLabel}>Workspace name</p>
                <p style={styles.statValue}>{snapshot.workspaceSummary.workspace.name}</p>
              </div>
              <div style={styles.statCard}>
                <p style={styles.statLabel}>Timezone</p>
                <p style={styles.statValue}>{snapshot.workspaceSummary.workspace.defaultTimezone}</p>
              </div>
              <div style={styles.statCard}>
                <p style={styles.statLabel}>People count</p>
                <p style={styles.statValue}>{snapshot.workspaceSummary.peopleCount}</p>
              </div>
              <div style={styles.statCard}>
                <p style={styles.statLabel}>Route shell</p>
                <p style={styles.statValue}>{route.path}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section style={styles.panel}>
        <div style={styles.panelBody}>
          <h4 style={styles.panelTitle}>Active workspace members</h4>
          <p style={styles.note}>Promote or demote roles, suspend access, or remove a member entirely.</p>
          <div style={styles.list}>
            {activeMembers.map((member) => (
              <article key={member.membership.id} style={styles.row}>
                <div style={styles.rowHeader}>
                  <div>
                    <h5 style={styles.name}>{member.person?.fullName ?? member.user?.displayName ?? 'Unnamed member'}</h5>
                    <p style={styles.meta}>
                      {member.user?.email ?? member.person?.email ?? 'No email on file'} · {formatMemberTitle(member)}
                    </p>
                  </div>
                  <div style={styles.badgeRow}>
                    <span style={styles.badge}>{formatRole(member.membership.role)}</span>
                    <span style={styles.badge}>{member.membership.status}</span>
                  </div>
                </div>
                <div style={styles.actionRow}>
                  <select
                    style={styles.input}
                    value={member.membership.role}
                    onChange={(event) => {
                      const role = parseRole(event.target.value, snapshot.roleOptions);
                      void handleMemberRoleChange(member.membership.id, role);
                    }}
                  >
                    {snapshot.roleOptions.map((role) => (
                      <option key={role} value={role}>
                        {formatRole(role)}
                      </option>
                    ))}
                  </select>
                  <button style={styles.secondaryButton} type="button" onClick={() => void handleSuspendMember(member.membership.id)}>
                    Suspend
                  </button>
                  <button style={styles.dangerButton} type="button" onClick={() => void handleRemoveMember(member.membership.id)}>
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section style={styles.panel}>
        <div style={styles.panelBody}>
          <h4 style={styles.panelTitle}>Pending invites</h4>
          <p style={styles.note}>Adjust invite roles before acceptance or revoke the invitation entirely.</p>
          {pendingInvites.length === 0 ? (
            <p style={styles.emptyState}>No pending invitations.</p>
          ) : (
            <div style={styles.list}>
              {pendingInvites.map((invite) => (
                <article key={invite.membership.id} style={styles.row}>
                  <div style={styles.rowHeader}>
                    <div>
                      <h5 style={styles.name}>{invite.email}</h5>
                      <p style={styles.meta}>{formatInviteTitle(invite)}</p>
                    </div>
                    <div style={styles.badgeRow}>
                      <span style={styles.badge}>{formatRole(invite.membership.role)}</span>
                      <span style={styles.badge}>{invite.membership.status}</span>
                    </div>
                  </div>
                  <div style={styles.actionRow}>
                    <select
                      style={styles.input}
                      value={invite.membership.role}
                      onChange={(event) => {
                        const role = parseRole(event.target.value, snapshot.roleOptions);
                        void handleInviteRoleChange(invite.membership.id, role);
                      }}
                    >
                      {snapshot.roleOptions.map((role) => (
                        <option key={role} value={role}>
                          {formatRole(role)}
                        </option>
                      ))}
                    </select>
                    <button style={styles.dangerButton} type="button" onClick={() => void handleRevokeInvite(invite.membership.id)}>
                      Revoke invite
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
