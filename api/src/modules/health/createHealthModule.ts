import type { ApiModule } from '../../lib/http/types.js';

export interface HealthRouteResponse {
  readonly status: 'ok';
  readonly appName: string;
  readonly environment: import('../../lib/config/createApiConfig.js').ApiEnvironment;
  readonly persistence: import('../../lib/persistence/types.js').PersistenceHealth;
  readonly realtime: { readonly ok: true; readonly detail: string };
  readonly auth: { readonly mode: 'boundary'; readonly detail: string };
}

export const createHealthModule = (): ApiModule => ({
  key: 'health',
  routes: [
    {
      method: 'GET',
      path: '/health',
      operationId: 'getHealth',
      summary: 'Root health and infrastructure boundary status.',
      async handler({ config, persistence }) {
        const persistenceHealth = await persistence.healthcheck();

        const response: HealthRouteResponse = {
          status: 'ok',
          appName: config.appName,
          environment: config.environment,
          persistence: persistenceHealth,
          realtime: {
            ok: true,
            detail: 'Realtime boundary registered.',
          },
          auth: {
            mode: 'boundary',
            detail: 'Auth/session boundary registered.',
          },
        };

        return {
          status: 200,
          body: response,
        };
      },
    },
  ],
});
