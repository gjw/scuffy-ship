import type { RequestContext, RouteResponse } from '../app/types.js';
import type { HttpRequest, HttpResponse } from './types.js';

export const toRequestContext = (request: HttpRequest): RequestContext => {
  const context: RequestContext = {
    method: request.method,
    url: request.url,
    requestId: request.requestId,
    headers: request.headers,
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
