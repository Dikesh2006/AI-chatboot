import fs from 'node:fs';
import path from 'node:path';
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
        const normalizedOrigin = origin.replace(/\/+$/, '');
        if (
          config.clientOrigins.includes('*') ||
          config.clientOrigins.includes(normalizedOrigin)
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

  // Optional single-server deploy: serve built React client when SERVE_CLIENT=true
  const distPath = config.clientDistPath;
  const indexHtml = distPath ? path.join(distPath, 'index.html') : null;
  if (config.serveClient && indexHtml && fs.existsSync(indexHtml)) {
    app.use(express.static(distPath));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(indexHtml);
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        status: 'ok',
        service: 'AI Chatbot API',
        health: '/api/health',
      });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
