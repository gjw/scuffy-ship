import { createApiApp } from './app/createApiApp.js';
import { startApiServer } from './lib/http/startApiServer.js';

const app = createApiApp();

void startApiServer(app);
