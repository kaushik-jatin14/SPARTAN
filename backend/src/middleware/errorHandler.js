'use strict';

const { isProduction } = require('../config/env');

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    if (details !== undefined) this.details = details;
  }
}

/**
 * 404 handler — mounted after all routes.
 */
function notFoundHandler(req, res, _next) {
  res.status(404).json({
    error: 'NotFound',
    message: `No route for ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Central error handler — must be the last middleware mounted.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  const status = Number.isInteger(err.status) ? err.status : 500;
  const payload = {
    error: err.name || 'InternalServerError',
    message: err.message || 'Something went wrong.',
  };

  if (!isProduction && err.stack) {
    payload.stack = err.stack;
  }

  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(status).json(payload);
}

module.exports = { HttpError, notFoundHandler, errorHandler };
