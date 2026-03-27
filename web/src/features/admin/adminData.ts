import type {
  Workspace,
  WorkspaceInviteSummary,
  WorkspaceMemberInviteRequest,
  WorkspaceMemberRoleUpdateRequest,
  WorkspaceMemberSummary,
  WorkspaceMembership,
  WorkspaceMembershipResponse,
  WorkspaceMembershipRole,
  WorkspaceMembershipStatusUpdateRequest,
  WorkspaceSummaryResponse,
} from '@ship/shared';

const now = '2026-03-27T00:00:00.000Z';
const workspace: Workspace = {
  id: 'workspace-atlas',
  workspaceId: 'workspace-atlas',
  slug: 'atlas',
  name: 'Atlas Workspace',
  defaultTimezone: 'America/Los_Angeles',
  visibility: 'workspace',
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
};

const ownerMembership: WorkspaceMembership = {
  id: 'membership-owner',
  workspaceId: workspace.id,
  userId: 'user-owner',
  role: 'admin',
  status: 'active',
  invitedByPersonId: null,
  joinedAt: now,
  visibility: 'workspace',
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
};

const seedMembers: readonly WorkspaceMemberSummary[] = [
  {
    membership: ownerMembership,
    user: {
      id: 'user-owner',
      email: 'owner@atlas.dev',
      displayName: 'Avery Chen',
      lastActiveAt: '2026-03-26T22:15:00.000Z',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    person: {
      id: 'person-owner',
      workspaceId: workspace.id,
      userAccountId: 'user-owner',
      employeeNumber: 'AT-001',
      fullName: 'Avery Chen',
      email: 'owner@atlas.dev',
      title: 'Workspace Lead',
      department: 'Operations',
      managerPersonId: null,
      location: 'San Francisco',
      startDate: '2024-01-08',
      timezone: 'America/Los_Angeles',
      avatarUrl: null,
      bio: 'Keeps workspace structure healthy and the operating cadence moving.',
      visibility: 'workspace',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
  },
  {
    membership: {
      id: 'membership-omar',
      workspaceId: workspace.id,
      userId: 'user-omar',
      role: 'member',
      status: 'active',
      invitedByPersonId: 'person-owner',
      joinedAt: '2026-02-15T09:00:00.000Z',
      visibility: 'workspace',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    user: {
      id: 'user-omar',
      email: 'omar@atlas.dev',
      displayName: 'Omar Reyes',
      lastActiveAt: '2026-03-26T20:45:00.000Z',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    person: {
      id: 'person-omar',
      workspaceId: workspace.id,
      userAccountId: 'user-omar',
      employeeNumber: 'AT-014',
      fullName: 'Omar Reyes',
      email: 'omar@atlas.dev',
      title: 'Frontend Engineer',
      department: 'Product Engineering',
      managerPersonId: 'person-owner',
      location: 'Austin',
      startDate: '2024-05-01',
      timezone: 'America/Chicago',
      avatarUrl: null,
      bio: 'Owns dashboard and issue flow interactions.',
      visibility: 'workspace',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
  },
  {
    membership: {
      id: 'membership-mina',
      workspaceId: workspace.id,
      userId: 'user-mina',
      role: 'admin',
      status: 'active',
      invitedByPersonId: 'person-owner',
      joinedAt: '2026-01-22T09:00:00.000Z',
      visibility: 'workspace',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    user: {
      id: 'user-mina',
      email: 'mina@atlas.dev',
      displayName: 'Mina Hassan',
      lastActiveAt: '2026-03-26T23:00:00.000Z',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
    person: {
      id: 'person-mina',
      workspaceId: workspace.id,
      userAccountId: 'user-mina',
      employeeNumber: 'AT-004',
      fullName: 'Mina Hassan',
      email: 'mina@atlas.dev',
      title: 'Engineering Manager',
      department: 'Product Engineering',
      managerPersonId: 'person-owner',
      location: 'London',
      startDate: '2023-10-10',
      timezone: 'Europe/London',
      avatarUrl: null,
      bio: 'Reviews plans, approvals, and team execution health.',
      visibility: 'workspace',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    },
  },
];

const seedInvites: readonly WorkspaceInviteSummary[] = [
  {
    membership: {
      id: 'membership-invite-olivia',
      workspaceId: workspace.id,
      userId: 'invited-user-olivia',
      role: 'member',
      status: 'invited',
      invitedByPersonId: 'person-owner',
      joinedAt: null,
      visibility: 'workspace',
      createdAt: '2026-03-26T16:00:00.000Z',
      updatedAt: '2026-03-26T16:00:00.000Z',
      deletedAt: null,
    },
    email: 'olivia@atlas.dev',
    invitedUser: null,
    invitedPerson: null,
  },
  {
    membership: {
      id: 'membership-invite-noah',
      workspaceId: workspace.id,
      userId: 'invited-user-noah',
      role: 'admin',
      status: 'invited',
      invitedByPersonId: 'person-owner',
      joinedAt: null,
      visibility: 'workspace',
      createdAt: '2026-03-26T18:00:00.000Z',
      updatedAt: '2026-03-26T18:00:00.000Z',
      deletedAt: null,
    },
    email: 'noah@atlas.dev',
    invitedUser: null,
    invitedPerson: null,
  },
];

const roleOptions = ['member', 'admin'] as const satisfies readonly WorkspaceMembershipRole[];

export interface WorkspaceAdminSnapshot {
  workspaceSummary: WorkspaceSummaryResponse;
  members: readonly WorkspaceMemberSummary[];
  invites: readonly WorkspaceInviteSummary[];
  roleOptions: readonly WorkspaceMembershipRole[];
}

function cloneMemberSummary(member: WorkspaceMemberSummary): WorkspaceMemberSummary {
  return {
    membership: { ...member.membership },
    user: member.user === null ? null : { ...member.user },
    person: member.person === null ? null : { ...member.person },
  };
}

function cloneInviteSummary(invite: WorkspaceInviteSummary): WorkspaceInviteSummary {
  return {
    membership: { ...invite.membership },
    email: invite.email,
    invitedUser: invite.invitedUser === null ? null : { ...invite.invitedUser },
    invitedPerson: invite.invitedPerson === null ? null : { ...invite.invitedPerson },
  };
}

function buildWorkspaceSummary(currentMembership: WorkspaceMembership): WorkspaceSummaryResponse {
  return {
    workspace: { ...workspace },
    membership: { ...currentMembership },
    peopleCount: seedMembers.length,
    programCount: 3,
  };
}

export function createWorkspaceAdminStore(currentRole: WorkspaceMembershipRole): WorkspaceAdminStore {
  const activeMembership: WorkspaceMembership = {
    ...ownerMembership,
    role: currentRole,
  };

  let workspaceSummary = buildWorkspaceSummary(activeMembership);
  let members = seedMembers.map(cloneMemberSummary);
  let invites = seedInvites.map(cloneInviteSummary);

  return {
    async loadSnapshot() {
      return {
        workspaceSummary: buildWorkspaceSummary(workspaceSummary.membership),
        members: members.map(cloneMemberSummary),
        invites: invites.map(cloneInviteSummary),
        roleOptions: [...roleOptions],
      } satisfies WorkspaceAdminSnapshot;
    },
    async inviteMember(request) {
      const email = request.email.trim().toLowerCase();
      const newInvite: WorkspaceInviteSummary = {
        membership: {
          id: `membership-invite-${email}`,
          workspaceId: workspace.id,
          userId: `invited-user-${email}`,
          role: request.role,
          status: 'invited',
          invitedByPersonId: 'person-owner',
          joinedAt: null,
          visibility: 'workspace',
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
        email,
        invitedUser: null,
        invitedPerson: null,
      };
      invites = [newInvite, ...invites.filter((invite) => invite.email !== email)];
      return {
        workspace: { ...workspace },
        invite: cloneInviteSummary(newInvite),
      };
    },
    async updateMemberRole(membershipId, request) {
      const existing = members.find((member) => member.membership.id === membershipId);
      if (existing === undefined) {
        throw new Error('Member not found.');
      }
      const updated: WorkspaceMemberSummary = {
        ...existing,
        membership: {
          ...existing.membership,
          role: request.role,
          updatedAt: now,
        },
      };
      members = members.map((member) => (member.membership.id === membershipId ? updated : member));
      return {
        workspace: { ...workspace },
        membership: { ...updated.membership },
        user: updated.user === null ? null : { ...updated.user },
        person: updated.person === null ? null : { ...updated.person },
      } satisfies WorkspaceMembershipResponse;
    },
    async updateInviteRole(membershipId, request) {
      const existing = invites.find((invite) => invite.membership.id === membershipId);
      if (existing === undefined) {
        throw new Error('Invite not found.');
      }
      const updated: WorkspaceInviteSummary = {
        ...existing,
        membership: {
          ...existing.membership,
          role: request.role,
          updatedAt: now,
        },
      };
      invites = invites.map((invite) => (invite.membership.id === membershipId ? updated : invite));
      return {
        workspace: { ...workspace },
        invite: cloneInviteSummary(updated),
      };
    },
    async updateMemberStatus(membershipId, request) {
      const existing = members.find((member) => member.membership.id === membershipId);
      if (existing === undefined) {
        throw new Error('Member not found.');
      }
      if (request.status === 'invited') {
        throw new Error('Active members cannot return to invited status.');
      }
      members = members.filter((member) => member.membership.id !== membershipId);
      return {
        workspace: { ...workspace },
        membership: {
          ...existing.membership,
          status: request.status,
          updatedAt: now,
          deletedAt: request.status === 'removed' ? now : existing.membership.deletedAt,
        },
        user: existing.user === null ? null : { ...existing.user },
        person: existing.person === null ? null : { ...existing.person },
      } satisfies WorkspaceMembershipResponse;
    },
    async revokeInvite(membershipId) {
      const existing = invites.find((invite) => invite.membership.id === membershipId);
      if (existing === undefined) {
        throw new Error('Invite not found.');
      }
      invites = invites.filter((invite) => invite.membership.id !== membershipId);
      return {
        workspace: { ...workspace },
        membership: {
          ...existing.membership,
          status: 'removed',
          updatedAt: now,
          deletedAt: now,
        },
        user: existing.invitedUser === null ? null : { ...existing.invitedUser },
        person: existing.invitedPerson === null ? null : { ...existing.invitedPerson },
      } satisfies WorkspaceMembershipResponse;
    },
  };
}

export interface WorkspaceAdminStore {
  loadSnapshot(): Promise<WorkspaceAdminSnapshot>;
  inviteMember(request: WorkspaceMemberInviteRequest): Promise<{ workspace: Workspace; invite: WorkspaceInviteSummary }>;
  updateMemberRole(
    membershipId: string,
    request: WorkspaceMemberRoleUpdateRequest,
  ): Promise<WorkspaceMembershipResponse>;
  updateInviteRole(
    membershipId: string,
    request: WorkspaceMemberRoleUpdateRequest,
  ): Promise<{ workspace: Workspace; invite: WorkspaceInviteSummary }>;
  updateMemberStatus(
    membershipId: string,
    request: WorkspaceMembershipStatusUpdateRequest,
  ): Promise<WorkspaceMembershipResponse>;
  revokeInvite(membershipId: string): Promise<WorkspaceMembershipResponse>;
}
