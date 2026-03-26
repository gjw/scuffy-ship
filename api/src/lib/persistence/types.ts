export interface PersistenceHealth {
  readonly ok: boolean;
  readonly detail: string;
}

export interface PersistenceAdapter {
  readonly kind: 'placeholder';
  healthcheck(): Promise<PersistenceHealth>;
}

export const createPlaceholderPersistenceAdapter = (): PersistenceAdapter => ({
  kind: 'placeholder',
  async healthcheck(): Promise<PersistenceHealth> {
    return {
      ok: true,
      detail: 'Persistence adapter not configured yet.',
    };
  },
});
