import rateLimit from 'express-rate-limit';

export function createChatRateLimiter({ windowMs, max }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many messages sent in a short time. Please wait a minute and try again.',
      code: 'RATE_LIMITED',
    },
  });
}

export function createAuthRateLimiter({ windowMs = 15 * 60 * 1000, max = 30 } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many authentication attempts. Please wait a moment and try again.',
      code: 'AUTH_RATE_LIMITED',
    },
  });
}
