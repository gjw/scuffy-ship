import { createApiApp } from './lib/app/createApiApp.js';
import { createDefaultDependencies } from './lib/bootstrap/createDefaultDependencies.js';
import { loadConfig } from './lib/config/loadConfig.js';
import { createNodeServer } from './lib/server/createNodeServer.js';

const config = loadConfig();
const dependencies = createDefaultDependencies(config);
const app = createApiApp(dependencies);
const server = createNodeServer(app);

server.listen(config.port, config.host, () => {
  process.stdout.write(`Ship API listening on http://${config.host}:${config.port}\n`);
});
