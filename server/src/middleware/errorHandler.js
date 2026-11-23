import { env } from '../config/env.js';

// Always { message } (+ errors[] for validation). No stack traces outside development.
export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let status = err.status || 500;
  let message = err.message || 'Something went wrong.';
  let errors = err.errors;

  if (err.name === 'CastError') { status = 404; message = 'Record not found.'; }
  if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed.';
    errors = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  }
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = field === 'email' ? 'An account with this email already exists.' : `Duplicate ${field}.`;
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') { status = 401; message = 'Session expired. Please log in again.'; }

  if (status >= 500) console.error(err);
  if (status === 429 && Number.isInteger(err.retryAfter)) res.set('Retry-After', String(err.retryAfter));
  const body = { message };
  if (errors) body.errors = errors;
  if (env.isDev && status >= 500) body.stack = err.stack;
  res.status(status).json(body);
}
