import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import app from './app.js';

let server;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`[Server] Received ${signal}. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDB();
    console.info('[Server] Shutdown complete.');
    process.exit(0);
  } catch (err) {
    console.error(`[Server] Error during shutdown: ${err.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (err) => {
  console.error(`[Server] Unhandled Rejection: ${err?.message || err}`);
  shutdown('unhandledRejection');
});

process.on('uncaughtException', (err) => {
  console.error(`[Server] Uncaught Exception: ${err.message}`);
  shutdown('uncaughtException');
});

const startServer = async () => {
  try {
    await connectDB();
    server = app.listen(env.PORT, () => {
      console.info(`[Server] MagicCue API listening on port ${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    console.error(`[Server] Failed to start: ${err.message}`);
    process.exit(1);
  }
};

startServer();
