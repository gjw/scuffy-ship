import { createApiApp, createDefaultDependencies, createNodeServer, loadConfig } from './index.js';

const config = loadConfig();
const dependencies = createDefaultDependencies(config);
const app = createApiApp(dependencies);
const server = createNodeServer(app);

server.listen(config.port, config.host, () => {
  process.stdout.write(`Ship API listening on http://${config.host}:${config.port}\n`);
  process.stdout.write(`Registered routes: ${app.routeRegistry.map((route) => `${route.method} ${route.path}`).join(', ')}\n`);
});
