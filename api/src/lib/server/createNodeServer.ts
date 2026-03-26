import { randomUUID } from 'node:crypto';
import { createServer, type IncomingHttpHeaders, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import type { ApiApp } from '../app/types.js';
import { createHttpHandler } from '../http/createHttpHandler.js';
import type { HttpHeaders, HttpRequest, HttpResponse } from '../http/types.js';

export interface NodeRequestInput extends AsyncIterable<string | Buffer> {
  readonly headers: IncomingHttpHeaders;
  readonly method?: string | undefined;
  readonly url?: string | undefined;
}

const getRequestUrl = (request: Pick<NodeRequestInput, 'url' | 'headers'>, host: string): URL =>
  new URL(request.url ?? '/', `http://${host}`);

const readRequestBody = async (request: AsyncIterable<string | Buffer>): Promise<string | undefined> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  if (chunks.length === 0) {
    return undefined;
  }

  return Buffer.concat(chunks).toString('utf8');
};

const toHttpHeaders = (headers: IncomingHttpHeaders): HttpHeaders =>
  Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name, value] satisfies readonly [string, HttpHeaders[string]]),
  );

export const toNodeHttpRequest = async (request: NodeRequestInput): Promise<HttpRequest> => {
  const body = await readRequestBody(request);
  const httpRequest: HttpRequest = {
    method: request.method ?? 'GET',
    url: getRequestUrl(request, request.headers.host ?? 'localhost'),
    requestId: randomUUID(),
    headers: toHttpHeaders(request.headers),
  };

  if (body !== undefined) {
    return {
      ...httpRequest,
      body,
    };
  }

  return httpRequest;
};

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
    applyResponse(response, await httpHandler.handle(await toNodeHttpRequest(request)));
  });
};
