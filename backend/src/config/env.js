'use strict';

/**
 * Centralised environment configuration.
 *
 * Reads from process.env (populated via dotenv-style .env loading at the
 * entry point, or directly in production). All values are normalised here
 * so the rest of the app can rely on them.
 */

const SERVICE_NAME = 'spartan-backend';
const SERVICE_VERSION = '0.1.0';

function parsePort(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 && n < 65536 ? n : fallback;
}

function parseOrigins(value, fallback) {
  if (!value || typeof value !== 'string') return fallback;
  const parts = value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length ? parts : fallback;
}

const env = {
  service: {
    name: SERVICE_NAME,
    version: SERVICE_VERSION,
  },
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV !== 'production',
  port: parsePort(process.env.PORT, 3001),
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS, ['http://localhost:5173']),
};

module.exports = env;
