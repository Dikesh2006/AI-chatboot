import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createChatRouter } from './routes/chatRoutes.js';
import { createChatRateLimiter } from './middleware/rateLimiter.js';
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
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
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

  app.use(
    '/api',
    createChatRouter({ geminiService, portfolioData, chatRateLimiter })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
