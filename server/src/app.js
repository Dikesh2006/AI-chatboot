import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createChatRouter } from './routes/chatRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createConversationRouter } from './routes/conversationRoutes.js';
import {
  createAuthRateLimiter,
  createChatRateLimiter,
} from './middleware/rateLimiter.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createGeminiService } from './services/geminiService.js';

export function createApp({ config, portfolioData, geminiClient = null }) {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / server-to-server / curl requests with no Origin header
        if (!origin) return callback(null, true);
        if (
          config.clientOrigins.includes('*') ||
          config.clientOrigins.includes(origin)
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '32kb' }));

  const geminiService = createGeminiService({
    config,
    portfolioData,
    client: geminiClient,
  });

  const chatRateLimiter = createChatRateLimiter({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
  });

  const authRateLimiter = createAuthRateLimiter();
  const { requireAuth, optionalAuth } = createAuthMiddleware(config);

  app.use(
    '/api/auth',
    createAuthRouter({ config, requireAuth, authRateLimiter })
  );

  app.use(
    '/api/conversations',
    createConversationRouter({ requireAuth })
  );

  app.use(
    '/api',
    createChatRouter({ geminiService, portfolioData, chatRateLimiter, optionalAuth })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
