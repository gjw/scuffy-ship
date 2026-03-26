export interface ApiConfig {
  readonly host: string;
  readonly port: number;
  readonly environment: 'development' | 'test' | 'production';
}

export interface ConfigEnvironmentSource {
  readonly HOST?: string;
  readonly PORT?: string;
  readonly NODE_ENV?: string;
}

const parsePort = (value: string | undefined): number => {
  if (value === undefined) {
    return 3000;
  }

  const port = Number.parseInt(value, 10);

  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: ${value}`);
  }

  return port;
};

const parseEnvironment = (value: string | undefined): ApiConfig['environment'] => {
  switch (value) {
    case 'production':
    case 'test':
      return value;
    case undefined:
    case 'development':
      return 'development';
    default:
      throw new Error(`Invalid NODE_ENV value: ${value}`);
  }
};

export const normalizeConfig = (env: ConfigEnvironmentSource): ApiConfig => ({
  host: env.HOST ?? '127.0.0.1',
  port: parsePort(env.PORT),
  environment: parseEnvironment(env.NODE_ENV),
});

export const loadConfig = (env: ConfigEnvironmentSource = process.env): ApiConfig => normalizeConfig(env);
