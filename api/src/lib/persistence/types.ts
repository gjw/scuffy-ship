export interface PersistenceAdapter {
  readonly kind: 'placeholder';
  readonly description: string;
  isHealthy(): Promise<boolean>;
}
