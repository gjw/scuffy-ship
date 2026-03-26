import { test } from 'node:test';
import assert from 'node:assert/strict';

import { Readable } from 'node:stream';

import {
  createApiApp,
  createDefaultDependencies,
  createHttpHandler,
  createNoopRealtime,
  MEMORY_AUTH_DESCRIPTION,
  MEMORY_AUTH_KIND,
  NOOP_REALTIME_DESCRIPTION,
  NOOP_REALTIME_KIND,
  normalizeConfig,
  normalizeHttpHeaders,
  toHttpResponse,
  toNodeHttpRequest,
  toRequestContext,
  type ApiAppDependencies,
  type HttpRequest,
  type NodeRequestInput,
} from '../index.js';
import { createMemoryAuth } from './auth/createMemoryAuth.js';
import { createMemoryPersistence } from './persistence/createMemoryPersistence.js';

test('normalizeConfig applies defaults and parses explicit values', () => {
  assert.deepEqual(normalizeConfig({}), {
    host: '127.0.0.1',
    port: 3000,
    environment: 'development',
  });

  assert.deepEqual(
    normalizeConfig({
      HOST: '0.0.0.0',
      PORT: '4310',
      NODE_ENV: 'test',
    }),
    {
      host: '0.0.0.0',
      port: 4310,
      environment: 'test',
    },
  );
});

test('createDefaultDependencies wires stable infrastructure adapters', async () => {
  const dependencies = createDefaultDependencies(normalizeConfig({ NODE_ENV: 'test' }));

  assert.equal(dependencies.persistence.kind, 'memory');
  assert.equal(dependencies.auth.kind, MEMORY_AUTH_KIND);
  assert.equal(dependencies.auth.description, MEMORY_AUTH_DESCRIPTION);
  assert.equal(dependencies.auth.getSessionActor.length, 1);
  assert.equal(dependencies.realtime.kind, NOOP_REALTIME_KIND);
  assert.equal(dependencies.realtime.description, NOOP_REALTIME_DESCRIPTION);
  await assert.doesNotReject(() => dependencies.realtime.publish({ topic: 'health', entityId: 'status' }));
});

test('HTTP adapters translate requests through ApiApp.handle', async () => {
  const persistence = createMemoryPersistence();
  const auth = createMemoryAuth({ persistence });
  const dependencies: ApiAppDependencies = {
    config: normalizeConfig({ NODE_ENV: 'test' }),
    persistence,
    auth,
    realtime: createNoopRealtime(),
  };
  const app = createApiApp(dependencies);
  const httpHandler = createHttpHandler(app);
  const request: HttpRequest = {
    method: 'GET',
    url: new URL('http://localhost/health'),
    requestId: 'req-health',
    headers: {
      accept: ['application/json', 'text/plain'],
      authorization: 'Bearer token',
    },
  };

  const response = await httpHandler.handle(request);

  assert.equal(response.status, 200);
  assert.equal(response.headers?.['content-type'], 'application/json; charset=utf-8');
  assert.match(response.body ?? '', /"status":"ok"/);
  assert.deepEqual(normalizeHttpHeaders(request.headers), {
    accept: 'application/json, text/plain',
    authorization: 'Bearer token',
  });
  assert.deepEqual(toRequestContext(request), {
    method: 'GET',
    url: request.url,
    requestId: 'req-health',
    headers: {
      accept: 'application/json, text/plain',
      authorization: 'Bearer token',
    },
  });
  assert.deepEqual(
    toHttpResponse({
      status: 202,
      headers: { location: '/next' },
      body: 'accepted',
    }),
    {
      status: 202,
      headers: { location: '/next' },
      body: 'accepted',
    },
  );

  const nodeRequest: NodeRequestInput = {
    headers: {
      host: 'localhost:3000',
      'content-type': 'application/json',
      'x-forwarded-for': ['10.0.0.1', '10.0.0.2'],
    },
    method: 'POST',
    url: '/health?verbose=1',
    [Symbol.asyncIterator](): AsyncIterator<string | Buffer> {
      return Readable.from(['{"ping":true}'])[Symbol.asyncIterator]();
    },
  };

  const translatedNodeRequest = await toNodeHttpRequest(nodeRequest);

  assert.equal(translatedNodeRequest.method, 'POST');
  assert.equal(translatedNodeRequest.url.toString(), 'http://localhost:3000/health?verbose=1');
  assert.equal(translatedNodeRequest.headers['content-type'], 'application/json');
  assert.deepEqual(translatedNodeRequest.headers['x-forwarded-for'], ['10.0.0.1', '10.0.0.2']);
  assert.equal(translatedNodeRequest.body, '{"ping":true}');
});
