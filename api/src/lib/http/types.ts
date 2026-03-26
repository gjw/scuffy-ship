export type HttpHeaderValue = string | readonly string[] | undefined;

export type HttpHeaders = Readonly<Record<string, HttpHeaderValue>>;

export interface HttpRequest {
  readonly method: string;
  readonly url: URL;
  readonly requestId: string;
  readonly headers: HttpHeaders;
  readonly body?: string;
}

export interface HttpResponse {
  readonly status: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
}
