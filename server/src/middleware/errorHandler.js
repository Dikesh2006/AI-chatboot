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

  // MongoDB duplicate key (e.g., email already exists)
  if (err?.code === 11000) {
    return res.status(409).json({
      error: 'An account with this email already exists.',
      code: 'DUPLICATE_KEY',
    });
  }

  // Mongoose schema validation error
  if (err?.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message;
    return res.status(400).json({
      error: firstMsg || 'Invalid input data.',
      code: 'VALIDATION_ERROR',
    });
  }

  // Mongoose invalid ObjectId cast error
  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid identifier format.',
      code: 'INVALID_ID',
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
