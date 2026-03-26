import { createServer, type Server } from 'node:http';

import type { ApiApp } from './types.js';
import { createNodeHandler } from './createNodeHandler.js';

export interface StartedApiServer {
  readonly server: Server;
  readonly url: string;
  close(): Promise<void>;
}

export const startApiServer = async (app: ApiApp): Promise<StartedApiServer> => {
  const server = createServer((request, response) => {
    void createNodeHandler(app)(request, response);
  });

  await new Promise<void>((resolve) => {
    server.listen(app.config.port, app.config.host, () => {
      resolve();
    });
  });

  return {
    server,
    url: app.config.baseUrl,
    close: async () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error !== undefined) {
            reject(error);
            return;
          }

          resolve();
        });
      }),
  };
};
