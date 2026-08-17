'use strict';

const { createApp } = require('./app');
const env = require('./config/env');

const app = createApp();

const server = app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(
    `[${env.service.name}] v${env.service.version} listening on http://localhost:${env.port} (${env.nodeEnv})`,
  );
});

// Graceful shutdown so nodemon restarts don't leave dangling sockets.
function shutdown(signal) {
  // eslint-disable-next-line no-console
  console.log(`\n[${env.service.name}] received ${signal}, shutting down...`);
  server.close(() => process.exit(0));
  // Hard exit if close hangs.
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
