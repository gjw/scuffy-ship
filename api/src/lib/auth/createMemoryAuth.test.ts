import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createMemoryAuth } from './createMemoryAuth.js';
import { createMemoryPersistence } from '../persistence/createMemoryPersistence.js';

const registerRequest = {
  email: '  User@Example.COM ',
  password: 'secret-password',
  displayName: '  Test User  ',
  workspaceName: '  Example Workspace  ',
  workspaceSlug: '  Example-Slug  ',
};

test('memory auth registers users with normalized identity data and hashed passwords', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });

  const response = await auth.register(registerRequest);

  assert.equal(response.user.email, 'user@example.com');
  assert.equal(response.user.displayName, 'Test User');
  assert.equal(response.workspace.workspace.slug, 'example-slug');
  assert.equal(response.workspace.workspace.name, 'Example Workspace');
  assert.equal(response.workspace.membership.role, 'admin');
  assert.equal(response.workspace.membership.status, 'active');

  const storedHash = await persistence.getPasswordHash(response.user.id);
  assert.notEqual(storedHash, null);
  assert.notEqual(storedHash, registerRequest.password);
  assert.match(storedHash ?? '', /^[0-9a-f]{64}$/u);

  const actor = await auth.getSessionActor(response.session.sessionToken);
  assert.deepEqual(actor, {
    sessionId: response.session.sessionId,
    userId: response.user.id,
    workspaceId: response.workspace.workspace.id,
  });
});

test('memory auth logs in active workspace members and resolves workspace access', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const registered = await auth.register(registerRequest);

  const login = await auth.login({
    email: 'user@example.com',
    password: registerRequest.password,
    workspaceSlug: 'EXAMPLE-SLUG',
  });

  assert.notEqual(login.session.sessionToken, registered.session.sessionToken);
  assert.equal(login.workspace.workspace.id, registered.workspace.workspace.id);

  const adminAccess = await auth.requireWorkspaceAccess(login.session.sessionToken, {
    workspaceId: login.workspace.workspace.id,
    minimumRole: 'admin',
  });
  assert.equal(adminAccess.allowed, true);
  assert.equal(adminAccess.membership.role, 'admin');

  const memberAccess = await auth.requireWorkspaceAccess(login.session.sessionToken, {
    workspaceId: login.workspace.workspace.id,
    minimumRole: 'member',
  });
  assert.equal(memberAccess.allowed, true);

  const otherWorkspaceAccess = auth.requireWorkspaceAccess(login.session.sessionToken, {
    workspaceId: 'workspace_other',
    minimumRole: 'member',
  });
  await assert.rejects(otherWorkspaceAccess, /Workspace access denied/u);
});

test('memory auth refresh updates inactivity expiry without extending absolute expiry', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const registered = await auth.register(registerRequest);

  const beforeRefresh = await persistence.findSessionByToken(registered.session.sessionToken);
  assert.notEqual(beforeRefresh, null);

  await new Promise((resolve) => setTimeout(resolve, 10));

  const refreshed = await auth.refreshSession(registered.session.sessionToken);
  const afterRefresh = await persistence.findSessionByToken(registered.session.sessionToken);
  assert.notEqual(afterRefresh, null);

  assert.equal(refreshed.session.absoluteExpiresAt, registered.session.absoluteExpiresAt);
  assert.equal(afterRefresh?.absoluteExpiresAt, registered.session.absoluteExpiresAt);
  assert.notEqual(afterRefresh?.expiresAt, beforeRefresh?.expiresAt);
  assert.notEqual(afterRefresh?.lastActivityAt, beforeRefresh?.lastActivityAt);
  assert.equal(refreshed.session.expiresAt, afterRefresh?.expiresAt);
  assert.equal(refreshed.session.lastActivityAt, afterRefresh?.lastActivityAt);
});

test('memory auth logout and session status reflect revoked sessions', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const registered = await auth.register(registerRequest);

  await auth.logout(registered.session.sessionToken);

  const status = await auth.getSessionStatus(registered.session.sessionToken);
  assert.deepEqual(status, {
    active: false,
    reason: 'revoked',
    membershipStatus: 'active',
  });
  const actor = await auth.getSessionActor(registered.session.sessionToken);
  assert.equal(actor, null);
});

test('memory auth rejects suspended memberships and reports membership status', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const registered = await auth.register(registerRequest);

  const membership = await persistence.findMembership(registered.user.id, registered.workspace.workspace.id);
  if (membership === null) {
    throw new Error('Expected membership to exist after registration.');
  }

  await persistence.updateMembership({
    ...membership,
    status: 'suspended',
  });

  await assert.rejects(
    auth.login({
      email: registered.user.email,
      password: registerRequest.password,
      workspaceSlug: registered.workspace.workspace.slug,
    }),
    /User is not an active member of workspace/u,
  );

  await assert.rejects(
    auth.requireWorkspaceAccess(registered.session.sessionToken, {
      workspaceId: registered.workspace.workspace.id,
      minimumRole: 'member',
    }),
    /Workspace access denied/u,
  );

  const status = await auth.getSessionStatus(registered.session.sessionToken);
  assert.deepEqual(status, {
    active: true,
    reason: 'active',
    membershipStatus: 'suspended',
  });

  const actor = await auth.getSessionActor(registered.session.sessionToken);
  assert.equal(actor, null);
});

test('memory auth returns null actor and rejects workspace access for removed memberships', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const registered = await auth.register(registerRequest);

  const membership = await persistence.findMembership(registered.user.id, registered.workspace.workspace.id);
  if (membership === null) {
    throw new Error('Expected membership to exist after registration.');
  }

  await persistence.updateMembership({
    ...membership,
    status: 'removed',
  });

  const actor = await auth.getSessionActor(registered.session.sessionToken);
  assert.equal(actor, null);

  await assert.rejects(
    auth.requireWorkspaceAccess(registered.session.sessionToken, {
      workspaceId: registered.workspace.workspace.id,
      minimumRole: 'member',
    }),
    /Workspace access denied/u,
  );
});

test('memory auth returns allowed false when membership role is below the requested minimum', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const registered = await auth.register(registerRequest);

  const memberWorkspace = await persistence.createWorkspace({
    name: 'Member Workspace',
    slug: 'member-workspace',
    ownerUserId: registered.user.id,
  });
  await persistence.createMembership(registered.user.id, memberWorkspace.id, 'member');

  const login = await auth.login({
    email: registered.user.email,
    password: registerRequest.password,
    workspaceSlug: memberWorkspace.slug,
  });

  const access = await auth.requireWorkspaceAccess(login.session.sessionToken, {
    workspaceId: memberWorkspace.id,
    minimumRole: 'admin',
  });

  assert.equal(access.membership.role, 'member');
  assert.equal(access.allowed, false);
});
