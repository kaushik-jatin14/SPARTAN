'use strict';

const { isDevelopment } = require('../config/env');

/**
 * Lightweight request logger.
 *
 * Logs one line per request: method, url, status, and elapsed ms.
 * In production we keep it concise; in development we add a timestamp.
 */
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedNs = process.hrtime.bigint() - start;
    const elapsedMs = Number(elapsedNs / 1000000n);
    const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${elapsedMs}ms`;

    if (isDevelopment) {
      // eslint-disable-next-line no-console
      console.log(`[${new Date().toISOString()}] ${line}`);
    } else {
      // eslint-disable-next-line no-console
      console.log(line);
    }
  });

  next();
}

module.exports = requestLogger;
