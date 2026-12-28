import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../utils/validateChatInput.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../middleware/authMiddleware.js';
import { isDbConnected } from '../config/db.js';

function ensureDbReady() {
  if (!isDbConnected()) {
    throw new AppError(
      'Database is currently unavailable. Please make sure MongoDB is running.',
      503,
      'DB_UNAVAILABLE'
    );
  }
}

export function createAuthRouter({ config, requireAuth, authRateLimiter }) {
  const router = Router();

  router.post('/register', authRateLimiter, async (req, res, next) => {
    try {
      ensureDbReady();
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2 || name.length > 60) {
        throw new AppError('Name must be between 2 and 60 characters.', 400, 'INVALID_NAME');
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AppError('Please enter a valid email address.', 400, 'INVALID_EMAIL');
      }
      if (password.length < 6 || password.length > 128) {
        throw new AppError(
          'Password must be at least 6 characters long.',
          400,
          'INVALID_PASSWORD'
        );
      }

      const existing = await User.findOne({ email });
      if (existing) {
        throw new AppError(
          'An account with this email already exists. Try signing in instead.',
          409,
          'EMAIL_EXISTS'
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email, passwordHash });

      const token = signAuthToken(user, config);
      setAuthCookie(res, token, config);

      res.status(201).json({
        user: user.toPublicJSON(),
        token,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', authRateLimiter, async (req, res, next) => {
    try {
      ensureDbReady();
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        throw new AppError('Please enter both email and password.', 400, 'MISSING_CREDENTIALS');
      }

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      const matches = await bcrypt.compare(password, user.passwordHash);
      if (!matches) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      const token = signAuthToken(user, config);
      setAuthCookie(res, token, config);

      res.json({
        user: user.toPublicJSON(),
        token,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/logout', (_req, res) => {
    clearAuthCookie(res, config);
    res.json({ status: 'ok' });
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}
