import type { ApiApp } from '../app/types.js';
import type { HttpRequest, HttpResponse } from './types.js';
import { toHttpResponse, toRequestContext } from './translateHttp.js';

export interface HttpHandler {
  handle(request: HttpRequest): Promise<HttpResponse>;
}

export const createHttpHandler = (app: ApiApp): HttpHandler => ({
  async handle(request) {
    return toHttpResponse(await app.handleRequest(toRequestContext(request)));
  },
});
