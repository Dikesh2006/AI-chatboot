import { Router } from 'express';
import mongoose from 'mongoose';
import { AppError, validateChatInput } from '../utils/validateChatInput.js';
import { getPublicAssistantConfig } from '../services/promptBuilder.js';
import {
  Conversation,
  generateConversationTitle,
} from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { isDbConnected } from '../config/db.js';

const MAX_DB_CONTEXT_MESSAGES = 16;

function sanitizeAttachmentMeta(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.name !== 'string') return null;
  const name = raw.name.trim().slice(0, 160);
  if (!name) return null;
  const size = Number.isFinite(raw.size) && raw.size >= 0 ? raw.size : 0;
  return { name, size };
}

function buildDbHistory(messages) {
  const normalized = [];
  for (const m of messages) {
    const role = m.role === 'assistant' ? 'model' : 'user';
    const text = typeof m.content === 'string' ? m.content.trim().slice(0, 1500) : '';
    if (!text) continue;
    if (normalized.length === 0 && role !== 'user') continue;
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${text}`.slice(0, 1500);
    } else {
      normalized.push({ role, parts: [{ text }] });
    }
  }
  while (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }
  return normalized;
}

export function createChatRouter({
  geminiService,
  portfolioData,
  chatRateLimiter,
  optionalAuth,
}) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: geminiService.isConfigured,
      dbConnected: isDbConnected(),
      model: geminiService.model,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/chat/config', (_req, res) => {
    res.json({
      ...getPublicAssistantConfig(portfolioData),
      geminiConfigured: geminiService.isConfigured,
      dbConnected: isDbConnected(),
    });
  });

  router.post('/chat', optionalAuth, chatRateLimiter, async (req, res, next) => {
    try {
      const { message, history: clientHistory } = validateChatInput(req.body);

      // Guest / public portfolio widget path (stateless, preserves full backwards compatibility)
      if (!req.user || !isDbConnected()) {
        const result = await geminiService.generateReply({
          message,
          history: clientHistory,
        });
        return res.json(result);
      }

      // Authenticated user path: persist conversation & messages in MongoDB with strict userId isolation
      const userId = req.user.id;
      const rawConversationId =
        typeof req.body?.conversationId === 'string'
          ? req.body.conversationId.trim()
          : '';
      const rawDisplayMessage =
        typeof req.body?.displayMessage === 'string'
          ? req.body.displayMessage.trim()
          : '';
      const displayContent = rawDisplayMessage || message;
      const attachmentMeta = sanitizeAttachmentMeta(req.body?.attachment);
      const isRetry = Boolean(req.body?.isRetry);

      let conversation = null;
      if (rawConversationId) {
        if (!mongoose.isValidObjectId(rawConversationId)) {
          throw new AppError('Invalid conversation ID.', 400, 'INVALID_CONVERSATION_ID');
        }
        conversation = await Conversation.findOne({
          _id: rawConversationId,
          userId,
        });
        if (!conversation) {
          throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
        }
      } else {
        conversation = await Conversation.create({
          userId,
          title: generateConversationTitle(displayContent),
          lastMessageAt: new Date(),
        });
      }

      // Load previous messages from MongoDB BEFORE saving current turn for clean context
      const existingMessages = await Message.find({
        conversationId: conversation._id,
        userId,
      })
        .sort({ createdAt: -1 })
        .limit(MAX_DB_CONTEXT_MESSAGES);

      existingMessages.reverse();

      let userMessageDoc = null;
      const lastExisting = existingMessages[existingMessages.length - 1];
      const shouldSaveUser =
        !isRetry ||
        !lastExisting ||
        lastExisting.role !== 'user' ||
        lastExisting.content !== displayContent;

      if (shouldSaveUser) {
        userMessageDoc = await Message.create({
          conversationId: conversation._id,
          userId,
          role: 'user',
          content: displayContent,
          attachment: attachmentMeta,
        });

        // Auto-generate title if this conversation was created blank ("New chat")
        if (conversation.title === 'New chat' && existingMessages.length === 0) {
          conversation.title = generateConversationTitle(displayContent);
        }
        conversation.lastMessageAt = new Date();
        await conversation.save();
      } else {
        userMessageDoc = lastExisting;
      }

      // Use authoritative MongoDB history (never trust client history for saved threads)
      const contextSlice =
        !shouldSaveUser && existingMessages.length > 0
          ? existingMessages.slice(0, -1)
          : existingMessages;
      const dbHistory = buildDbHistory(contextSlice);

      const result = await geminiService.generateReply({
        message,
        history: dbHistory,
      });

      const assistantMessageDoc = await Message.create({
        conversationId: conversation._id,
        userId,
        role: 'assistant',
        content: result.reply,
        model: result.model,
      });

      conversation.lastMessageAt = new Date();
      await conversation.save();

      res.json({
        ...result,
        conversation: conversation.toPublicJSON(),
        userMessage: userMessageDoc ? userMessageDoc.toPublicJSON() : null,
        assistantMessage: assistantMessageDoc.toPublicJSON(),
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
