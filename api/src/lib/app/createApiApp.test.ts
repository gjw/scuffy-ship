import test from 'node:test';
import assert from 'node:assert/strict';

import { createApiApp } from './createApiApp.js';
import type { ApiAppDependencies } from './types.js';

const createDependencies = (isHealthy: boolean): ApiAppDependencies => ({
  config: {
    host: '127.0.0.1',
    port: 3000,
    environment: 'test',
  },
  persistence: {
    kind: 'memory',
    description: 'In-memory persistence for bootstrap tests.',
    async isHealthy() {
      return isHealthy;
    },
    async findUserByEmail() {
      return null;
    },
    async findUserById() {
      return null;
    },
    async getPasswordHash() {
      return null;
    },
    async createUser() {
      throw new Error('not implemented in bootstrap tests');
    },
    async findWorkspaceBySlug() {
      return null;
    },
    async findWorkspaceById() {
      return null;
    },
    async createWorkspace() {
      throw new Error('not implemented in bootstrap tests');
    },
    async createMembership() {
      throw new Error('not implemented in bootstrap tests');
    },
    async findMembership() {
      return null;
    },
    async listMembershipsForUser() {
      return [];
    },
    async createSession(session) {
      return session;
    },
    async findSessionByToken() {
      return null;
    },
    async updateSession(session) {
      return session;
    },
    async revokeSession() {
      return undefined;
    },
    async countPeopleInWorkspace() {
      return 0;
    },
    async countProgramsInWorkspace() {
      return 0;
    },
  },
  auth: {
    kind: 'memory',
    description: 'Memory auth boundary for bootstrap tests.',
    async getSessionActor() {
      return null;
    },
    async register() {
      throw new Error('not implemented in bootstrap tests');
    },
    async login() {
      throw new Error('not implemented in bootstrap tests');
    },
    async refreshSession() {
      throw new Error('not implemented in bootstrap tests');
    },
    async logout() {
      return undefined;
    },
    async requireWorkspaceAccess() {
      throw new Error('not implemented in bootstrap tests');
    },
    async getSessionStatus() {
      throw new Error('not implemented in bootstrap tests');
    },
  },
  realtime: {
    kind: 'placeholder',
    description: 'Placeholder realtime boundary for bootstrap tests.',
    async publish() {
      return undefined;
    },
  },
});

test('createApiApp exposes the registered route list', () => {
  const app = createApiApp(createDependencies(true));

  assert.deepEqual(app.routeRegistry, [
    { module: 'health', method: 'GET', path: '/health' },
    { module: 'issues', method: 'GET', path: '/issues' },
    { module: 'programs', method: 'GET', path: '/programs' },
    { module: 'sprints', method: 'GET', path: '/sprints' },
    { module: 'notifications', method: 'GET', path: '/notifications' },
  ]);
  assert.equal(app.modules.length, 4);
  assert.equal(app.routes.length, 5);
});

test('health route reports dependency presence and ok status when persistence is healthy', async () => {
  const app = createApiApp(createDependencies(true));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health-ok',
    headers: {},
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers?.['content-type'], 'application/json; charset=utf-8');

  const body = JSON.parse(response.body ?? '{}') as {
    status: string;
    environment: string;
    services?: {
      config?: { present: boolean; kind: string; description: string; status: string };
      persistence?: { present: boolean; kind: string; description: string; status: string };
      auth?: { present: boolean; kind: string; description: string; status: string };
      realtime?: { present: boolean; kind: string; description: string; status: string };
    };
  };

  assert.equal(body.status, 'ok');
  assert.equal(body.environment, 'test');
  assert.ok(body.services !== undefined);
  assert.ok(body.services.config !== undefined);
  assert.ok(body.services.persistence !== undefined);
  assert.ok(body.services.auth !== undefined);
  assert.ok(body.services.realtime !== undefined);
  assert.equal(body.services.config.present, true);
  assert.equal(body.services.persistence.kind, 'memory');
  assert.equal(body.services.persistence.status, 'ok');
  assert.equal(body.services.auth.present, true);
  assert.equal(body.services.realtime.present, true);
});

test('health route degrades when persistence is unhealthy', async () => {
  const app = createApiApp(createDependencies(false));

  const response = await app.handleRequest({
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health-degraded',
    headers: {},
  });

  assert.equal(response.status, 503);

  const body = JSON.parse(response.body ?? '{}') as {
    status: string;
    services: {
      persistence: { status: string };
    };
  };

  assert.equal(body.status, 'degraded');
  assert.equal(body.services.persistence.status, 'degraded');
});
