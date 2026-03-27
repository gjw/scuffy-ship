import type {
  Person,
  UserAccount,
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

function createUserAccount(id: string, email: string, displayName: string, lastActiveAt: string | null): UserAccount {
  return {
    id,
    email,
    displayName,
    lastActiveAt,
    createdByPersonId: 'person-owner',
    updatedByPersonId: 'person-owner',
  };
}

function createPerson(
  id: string,
  userId: string,
  email: string,
  fullName: string,
  title: string,
  roleLabel: string,
  reportsToPersonId: string | null,
): Person {
  return {
    id,
    workspaceId: 'workspace-atlas',
    userId,
    userAccount: { userId },
    email,
    fullName,
    title,
    roleLabel,
    isDirectoryVisible: true,
    capacityHoursPerWeek: 40,
    reportsToPersonId,
    visibility: 'workspace',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    createdByPersonId: 'person-owner',
    updatedByPersonId: 'person-owner',
  };
}

function createMembership(
  id: string,
  userId: string,
  role: WorkspaceMembershipRole,
  status: WorkspaceMembership['status'],
  invitedByPersonId: string | null,
  joinedAt: string | null,
): WorkspaceMembership {
  return {
    id,
    workspaceId: 'workspace-atlas',
    userId,
    role,
    status,
    invitedByPersonId,
    joinedAt,
    visibility: 'workspace',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    createdByPersonId: 'person-owner',
    updatedByPersonId: 'person-owner',
  };
}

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
  createdByPersonId: 'person-owner',
  updatedByPersonId: 'person-owner',
};

const ownerMembership: WorkspaceMembership = createMembership(
  'membership-owner',
  'user-owner',
  'admin',
  'active',
  null,
  now,
);

const seedMembers = [
  {
    membership: ownerMembership,
    user: createUserAccount('user-owner', 'owner@atlas.dev', 'Avery Chen', '2026-03-26T22:15:00.000Z'),
    person: createPerson(
      'person-owner',
      'user-owner',
      'owner@atlas.dev',
      'Avery Chen',
      'Workspace Lead',
      'Operations',
      null,
    ),
  },
  {
    membership: createMembership('membership-omar', 'user-omar', 'member', 'active', 'person-owner', '2026-02-15T09:00:00.000Z'),
    user: createUserAccount('user-omar', 'omar@atlas.dev', 'Omar Reyes', '2026-03-26T20:45:00.000Z'),
    person: createPerson(
      'person-omar',
      'user-omar',
      'omar@atlas.dev',
      'Omar Reyes',
      'Frontend Engineer',
      'Product Engineering',
      'person-owner',
    ),
  },
  {
    membership: createMembership('membership-mina', 'user-mina', 'admin', 'active', 'person-owner', '2026-01-22T09:00:00.000Z'),
    user: createUserAccount('user-mina', 'mina@atlas.dev', 'Mina Hassan', '2026-03-26T23:00:00.000Z'),
    person: createPerson(
      'person-mina',
      'user-mina',
      'mina@atlas.dev',
      'Mina Hassan',
      'Engineering Manager',
      'Product Engineering',
      'person-owner',
    ),
  },
];

const seedInvites = [
  {
    membership: createMembership('membership-invite-olivia', 'invited-user-olivia', 'member', 'invited', 'person-owner', null),
    email: 'olivia@atlas.dev',
    invitedUser: null,
    invitedPerson: null,
  },
  {
    membership: createMembership('membership-invite-noah', 'invited-user-noah', 'admin', 'invited', 'person-owner', null),
    email: 'noah@atlas.dev',
    invitedUser: null,
    invitedPerson: null,
  },
];

const roleOptions = ['member', 'admin'] as const satisfies readonly WorkspaceMembershipRole[];

const workspaceAdminRoleOptions: WorkspaceAdminSnapshot['roleOptions'] = roleOptions;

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

function createInviteMutationResponse(invite: WorkspaceInviteSummary): { workspace: Workspace; invite: WorkspaceInviteSummary } {
  return {
    workspace: { ...workspace },
    invite: cloneInviteSummary(invite),
  };
}

function createMembershipResponse(summary: WorkspaceMemberSummary | WorkspaceInviteSummary): WorkspaceMembershipResponse {
  const user = 'user' in summary ? summary.user : summary.invitedUser;
  const person = 'person' in summary ? summary.person : summary.invitedPerson;

  return {
    workspace: { ...workspace },
    membership: { ...summary.membership },
    user: user === null ? null : { ...user },
    person: person === null ? null : { ...person },
  };
}

export function createWorkspaceAdminStore(currentRole: WorkspaceMembershipRole): WorkspaceAdminStore {
  const activeMembership: WorkspaceMembership = {
    ...ownerMembership,
    role: currentRole,
  };

  const workspaceSummary = buildWorkspaceSummary(activeMembership);
  let members = seedMembers.map(cloneMemberSummary);
  let invites = seedInvites.map(cloneInviteSummary);

  return {
    async loadSnapshot() {
      return {
        workspaceSummary: buildWorkspaceSummary(workspaceSummary.membership),
        members: members.map(cloneMemberSummary),
        invites: invites.map(cloneInviteSummary),
        roleOptions: workspaceAdminRoleOptions,
      } satisfies WorkspaceAdminSnapshot;
    },
    async inviteMember(request) {
      const email = request.email.trim().toLowerCase();
      const newInvite = {
        membership: createMembership(
          `membership-invite-${email}`,
          `invited-user-${email}`,
          request.role,
          'invited',
          'person-owner',
          null,
        ),
        email,
        invitedUser: null,
        invitedPerson: null,
      } satisfies WorkspaceInviteSummary;
      invites = [newInvite, ...invites.filter((invite) => invite.email !== email)];
      return createInviteMutationResponse(newInvite);
    },
    async updateMemberRole(membershipId, request) {
      const existing = members.find((member) => member.membership.id === membershipId);
      if (existing === undefined) {
        throw new Error('Member not found.');
      }
      const updated = {
        ...existing,
        membership: {
          ...existing.membership,
          role: request.role,
          updatedAt: now,
        },
      } satisfies WorkspaceMemberSummary;
      members = members.map((member) => (member.membership.id === membershipId ? updated : member));
      return createMembershipResponse(updated);
    },
    async updateInviteRole(membershipId, request) {
      const existing = invites.find((invite) => invite.membership.id === membershipId);
      if (existing === undefined) {
        throw new Error('Invite not found.');
      }
      const updated = {
        ...existing,
        membership: {
          ...existing.membership,
          role: request.role,
          updatedAt: now,
        },
      } satisfies WorkspaceInviteSummary;
      invites = invites.map((invite) => (invite.membership.id === membershipId ? updated : invite));
      return createInviteMutationResponse(updated);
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
      return createMembershipResponse({
        ...existing,
        membership: {
          ...existing.membership,
          status: request.status,
          updatedAt: now,
          deletedAt: request.status === 'removed' ? now : existing.membership.deletedAt,
        },
      });
    },
    async revokeInvite(membershipId) {
      const existing = invites.find((invite) => invite.membership.id === membershipId);
      if (existing === undefined) {
        throw new Error('Invite not found.');
      }
      invites = invites.filter((invite) => invite.membership.id !== membershipId);
      return createMembershipResponse({
        ...existing,
        membership: {
          ...existing.membership,
          status: 'removed',
          updatedAt: now,
          deletedAt: now,
        },
      });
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
