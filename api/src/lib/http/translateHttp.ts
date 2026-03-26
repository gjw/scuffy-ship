import type { RequestContext, RouteResponse } from '../app/types.js';
import type { HttpHeaders, HttpRequest, HttpResponse } from './types.js';

const normalizeHeaderValue = (value: HttpHeaders[string]): string | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === 'string') {
    return value;
  }

  return value.join(', ');
};

export const normalizeHttpHeaders = (headers: HttpHeaders): RequestContext['headers'] =>
  Object.fromEntries(
    Object.entries(headers)
      .map(([name, value]) => [name, normalizeHeaderValue(value)] satisfies readonly [string, string | undefined])
      .filter(([, value]) => value !== undefined),
  );

export const toRequestContext = (request: HttpRequest): RequestContext => {
  const context: RequestContext = {
    method: request.method,
    url: request.url,
    requestId: request.requestId,
    headers: normalizeHttpHeaders(request.headers),
  };

  if (request.body !== undefined) {
    return {
      ...context,
      body: request.body,
    };
  }

  return context;
};

export const toHttpResponse = (response: RouteResponse): HttpResponse => {
  if (response.headers !== undefined && response.body !== undefined) {
    return {
      status: response.status,
      headers: response.headers,
      body: response.body,
    };
  }

  if (response.headers !== undefined) {
    return {
      status: response.status,
      headers: response.headers,
    };
  }

  if (response.body !== undefined) {
    return {
      status: response.status,
      body: response.body,
    };
  }

  return {
    status: response.status,
  };
};
