import type { ApiModule } from '../../lib/http/types.js';

export const createNotificationsModule = (): ApiModule => ({
  key: 'notifications',
  routes: [],
});
