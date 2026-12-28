import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from '../utils/validateChatInput.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function parseCookieHeader(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) return;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  });
  return cookies;
}

export function extractToken(req, cookieName = 'portfolio_ai_token') {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const cookies = parseCookieHeader(req.headers.cookie);
  if (cookies[cookieName]) {
    return cookies[cookieName];
  }

  return null;
}

export function signAuthToken(user, config) {
  if (!config.jwtSecret) {
    throw new AppError(
      'JWT_SECRET is not configured in server/.env.',
      503,
      'AUTH_NOT_CONFIGURED'
    );
  }
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn || '7d' }
  );
}

function getCookieOptions(config, includeMaxAge = true) {
  const sameSite = config.cookieSameSite || (config.nodeEnv === 'production' ? 'none' : 'lax');
  const secure =
    typeof config.cookieSecure === 'boolean'
      ? config.cookieSecure
      : sameSite === 'none' || config.nodeEnv === 'production';

  const opts = {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
  };
  if (includeMaxAge) {
    opts.maxAge = SEVEN_DAYS_MS;
  }
  return opts;
}

export function setAuthCookie(res, token, config) {
  res.cookie(config.authCookieName || 'portfolio_ai_token', token, getCookieOptions(config, true));
}

export function clearAuthCookie(res, config) {
  res.clearCookie(config.authCookieName || 'portfolio_ai_token', getCookieOptions(config, false));
}

async function resolveUserFromToken(token, config) {
  if (!token || !config.jwtSecret) return null;
  const payload = jwt.verify(token, config.jwtSecret);
  if (!payload?.sub) return null;
  const user = await User.findById(payload.sub);
  if (!user) return null;
  return user;
}

export function createAuthMiddleware(config) {
  const requireAuth = async (req, _res, next) => {
    try {
      if (!config.jwtSecret) {
        throw new AppError(
          'Authentication is not configured. Set JWT_SECRET in server/.env.',
          503,
          'AUTH_NOT_CONFIGURED'
        );
      }
      const token = extractToken(req, config.authCookieName);
      if (!token) {
        throw new AppError('Please sign in to continue.', 401, 'UNAUTHORIZED');
      }
      const user = await resolveUserFromToken(token, config);
      if (!user) {
        throw new AppError(
          'Your session has expired. Please sign in again.',
          401,
          'UNAUTHORIZED'
        );
      }
      req.user = user.toPublicJSON();
      next();
    } catch (error) {
      if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
        return next(
          new AppError('Invalid or expired session. Please sign in again.', 401, 'UNAUTHORIZED')
        );
      }
      next(error);
    }
  };

  const optionalAuth = async (req, _res, next) => {
    try {
      const token = extractToken(req, config.authCookieName);
      if (!token || !config.jwtSecret) {
        return next();
      }
      const user = await resolveUserFromToken(token, config);
      if (user) {
        req.user = user.toPublicJSON();
      }
    } catch {
      // Invalid optional token simply proceeds as unauthenticated guest
    }
    next();
  };

  return { requireAuth, optionalAuth };
}
