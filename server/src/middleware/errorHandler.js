import { AppError } from '../utils/validateChatInput.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
}

export function errorHandler(err, _req, res, _next) {
  // Handle malformed JSON bodies from express.json()
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Malformed JSON in request body.',
      code: 'INVALID_JSON',
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  console.error('[Server Error]', err?.message || err);

  return res.status(500).json({
    error: 'An unexpected server error occurred. Please try again later.',
    code: 'INTERNAL_ERROR',
  });
}
