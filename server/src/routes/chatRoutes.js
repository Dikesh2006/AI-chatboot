import { Router } from 'express';
import { validateChatInput } from '../utils/validateChatInput.js';
import { getPublicAssistantConfig } from '../services/promptBuilder.js';

export function createChatRouter({ geminiService, portfolioData, chatRateLimiter }) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: geminiService.isConfigured,
      model: geminiService.model,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/chat/config', (_req, res) => {
    res.json({
      ...getPublicAssistantConfig(portfolioData),
      geminiConfigured: geminiService.isConfigured,
    });
  });

  router.post('/chat', chatRateLimiter, async (req, res, next) => {
    try {
      const { message, history } = validateChatInput(req.body);
      const result = await geminiService.generateReply({ message, history });
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
