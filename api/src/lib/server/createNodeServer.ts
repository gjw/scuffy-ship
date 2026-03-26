import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import type { ApiApp } from '../app/types.js';
import { createHttpHandler } from '../http/createHttpHandler.js';
import type { HttpRequest, HttpResponse } from '../http/types.js';

const getRequestUrl = (request: IncomingMessage, host: string): URL => new URL(request.url ?? '/', `http://${host}`);

const readRequestBody = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  return Buffer.concat(chunks).toString('utf8');
};

const toHttpRequest = async (request: IncomingMessage): Promise<HttpRequest> => ({
  method: request.method ?? 'GET',
  url: getRequestUrl(request, request.headers.host ?? 'localhost'),
  requestId: randomUUID(),
  headers: {
    authorization: request.headers.authorization,
    'content-type': request.headers['content-type'],
  },
  body: await readRequestBody(request),
});

const applyResponse = (response: ServerResponse<IncomingMessage>, routeResponse: HttpResponse): void => {
  response.statusCode = routeResponse.status;

  for (const [headerName, headerValue] of Object.entries(routeResponse.headers ?? {})) {
    response.setHeader(headerName, headerValue);
  }

  response.end(routeResponse.body ?? '');
};

export const createNodeServer = (app: ApiApp): Server => {
  const httpHandler = createHttpHandler(app);

  return createServer(async (request, response) => {
    applyResponse(response, await httpHandler.handle(await toHttpRequest(request)));
  });
};
