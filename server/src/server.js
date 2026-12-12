import http from 'node:http';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import env from './config/env.js';
import { initSocketServer } from './sockets/socketServer.js';
import { seedIfEmpty } from './utils/seed.js';

const startServer = async () => {
  await connectDatabase();

  if (env.useInMemoryDb && env.nodeEnv !== 'test') {
    await seedIfEmpty();
  }

  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`[Server] CloudOps API listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    console.log('[Server] Shutting down gracefully...');
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer().catch((error) => {
  console.error('[Server] Fatal startup error:', error);
  process.exit(1);
});
