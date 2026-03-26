import type { ApiModule } from '../../lib/http/types.js';

export const createIssuesModule = (): ApiModule => ({
  key: 'issues',
  routes: [],
});
