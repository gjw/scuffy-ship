import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';

import type { ApiApp, RequestContext, RouteResponse } from '../app/types.js';

const getRequestUrl = (request: IncomingMessage, host: string): URL => new URL(request.url ?? '/', `http://${host}`);

const readRequestBody = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  return Buffer.concat(chunks).toString('utf8');
};

const buildContext = async (request: IncomingMessage): Promise<RequestContext> => ({
  method: request.method ?? 'GET',
  url: getRequestUrl(request, request.headers.host ?? 'localhost'),
  requestId: randomUUID(),
  headers: {
    authorization: request.headers.authorization,
    'content-type': request.headers['content-type'],
  },
  body: await readRequestBody(request),
});

const applyResponse = (response: ServerResponse<IncomingMessage>, routeResponse: RouteResponse): void => {
  response.statusCode = routeResponse.status;

  for (const [headerName, headerValue] of Object.entries(routeResponse.headers ?? {})) {
    response.setHeader(headerName, headerValue);
  }

  response.end(routeResponse.body ?? '');
};

export const createNodeServer = (app: ApiApp): Server => createServer(async (request, response) => {
  const routeResponse = await app.handleRequest(await buildContext(request));
  applyResponse(response, routeResponse);
});
