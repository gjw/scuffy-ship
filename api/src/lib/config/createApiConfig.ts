export type ApiEnvironment = 'development' | 'test' | 'production';

export interface ApiConfig {
  readonly environment: ApiEnvironment;
  readonly appName: string;
  readonly port: number;
  readonly host: string;
  readonly baseUrl: string;
}

export interface ApiConfigInput {
  readonly environment?: string;
  readonly appName?: string;
  readonly port?: string | number;
  readonly host?: string;
  readonly baseUrl?: string;
}

const allowedEnvironments = {
  development: true,
  test: true,
  production: true,
} satisfies Record<ApiEnvironment, true>;

const isApiEnvironment = (value: string): value is ApiEnvironment => value in allowedEnvironments;

const normalizeEnvironment = (value: string | undefined): ApiEnvironment => {
  if (value !== undefined && isApiEnvironment(value)) {
    return value;
  }

  return 'development';
};

const normalizePort = (value: string | number | undefined): number => {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === 'string') {
    const parsedValue = Number.parseInt(value, 10);
    if (Number.isInteger(parsedValue) && parsedValue > 0) {
      return parsedValue;
    }
  }

  return 3000;
};

export const createApiConfig = (input: ApiConfigInput = {}): ApiConfig => {
  const environment = normalizeEnvironment(input.environment ?? process.env.NODE_ENV);
  const port = normalizePort(input.port ?? process.env.API_PORT);
  const host = input.host ?? process.env.API_HOST ?? '0.0.0.0';
  const appName = input.appName ?? process.env.API_APP_NAME ?? 'ship-api';
  const baseUrl = input.baseUrl ?? process.env.API_BASE_URL ?? `http://localhost:${port}`;

  return {
    environment,
    appName,
    port,
    host,
    baseUrl,
  };
};
