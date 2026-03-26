import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';

import type { ApiApp, RequestContext, RouteResponse } from '../app/types.js';

const getRequestUrl = (request: IncomingMessage, host: string): URL => new URL(request.url ?? '/', `http://${host}`);

const buildContext = (request: IncomingMessage): RequestContext => ({
  method: request.method ?? 'GET',
  url: getRequestUrl(request, request.headers.host ?? 'localhost'),
  requestId: randomUUID(),
});

const applyResponse = (response: ServerResponse<IncomingMessage>, routeResponse: RouteResponse): void => {
  response.statusCode = routeResponse.status;

  for (const [headerName, headerValue] of Object.entries(routeResponse.headers ?? {})) {
    response.setHeader(headerName, headerValue);
  }

  response.end(routeResponse.body ?? '');
};

export const createNodeServer = (app: ApiApp): Server => createServer(async (request, response) => {
  const routeResponse = await app.handleRequest(buildContext(request));
  applyResponse(response, routeResponse);
});
