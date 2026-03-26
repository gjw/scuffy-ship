import type { IncomingMessage, ServerResponse } from 'node:http';

import type { ApiApp, ApiRequest } from './types.js';

const collectBody = async (request: IncomingMessage): Promise<unknown> => {
  const chunks: Uint8Array[] = [];

  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  if (chunks.length === 0) {
    return undefined;
  }

  const rawBody = Buffer.concat(chunks).toString('utf8');
  if (rawBody === '') {
    return undefined;
  }

  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    return rawBody;
  }
};

const normalizeHeaders = (headers: IncomingMessage['headers']): Record<string, string> => {
  const normalizedEntries = Object.entries(headers).map(([key, value]) => {
    if (Array.isArray(value)) {
      return [key, value.join(', ')] as const;
    }

    return [key, value ?? ''] as const;
  });

  return Object.fromEntries(normalizedEntries);
};

const createApiRequest = async (request: IncomingMessage): Promise<ApiRequest> => {
  const method = request.method;
  if (method !== 'GET' && method !== 'POST' && method !== 'PUT' && method !== 'PATCH' && method !== 'DELETE') {
    return {
      method: 'GET',
      path: request.url ?? '/',
      headers: normalizeHeaders(request.headers),
    };
  }

  return {
    method,
    path: request.url ?? '/',
    headers: normalizeHeaders(request.headers),
    body: await collectBody(request),
  };
};

export const createNodeHandler =
  (app: ApiApp) => async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const apiRequest = await createApiRequest(request);
    const apiResponse = await app.handle(apiRequest);

    response.statusCode = apiResponse.status;

    if (apiResponse.headers !== undefined) {
      for (const [headerName, headerValue] of Object.entries(apiResponse.headers)) {
        response.setHeader(headerName, headerValue);
      }
    }

    response.setHeader('content-type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(apiResponse.body));
  };
