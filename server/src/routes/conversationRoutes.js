import { Router } from 'express';
import mongoose from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { AppError } from '../utils/validateChatInput.js';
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

function assertValidObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid conversation ID.', 400, 'INVALID_CONVERSATION_ID');
  }
}

export function createConversationRouter({ requireAuth }) {
  const router = Router();

  // Every conversation route requires authentication and strictly filters by req.user.id
  router.use(requireAuth);

  // List current user's conversations (newest activity first)
  router.get('/', async (req, res, next) => {
    try {
      ensureDbReady();
      const conversations = await Conversation.find({ userId: req.user.id })
        .sort({ lastMessageAt: -1, updatedAt: -1 })
        .limit(100);

      res.json({
        conversations: conversations.map((c) => c.toPublicJSON()),
      });
    } catch (error) {
      next(error);
    }
  });

  // Create a new empty conversation
  router.post('/', async (req, res, next) => {
    try {
      ensureDbReady();
      const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const title = rawTitle ? rawTitle.slice(0, 100) : 'New chat';

      const conversation = await Conversation.create({
        userId: req.user.id,
        title,
        lastMessageAt: new Date(),
      });

      res.status(201).json({
        conversation: conversation.toPublicJSON(),
      });
    } catch (error) {
      next(error);
    }
  });

  // Load a single conversation and its messages (strictly owned by req.user.id)
  router.get('/:id', async (req, res, next) => {
    try {
      ensureDbReady();
      assertValidObjectId(req.params.id);

      const conversation = await Conversation.findOne({
        _id: req.params.id,
        userId: req.user.id,
      });

      if (!conversation) {
        throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
      }

      const messages = await Message.find({
        conversationId: conversation._id,
        userId: req.user.id,
      }).sort({ createdAt: 1 });

      res.json({
        conversation: conversation.toPublicJSON(),
        messages: messages.map((m) => m.toPublicJSON()),
      });
    } catch (error) {
      next(error);
    }
  });

  // Rename a conversation (strictly owned by req.user.id)
  router.patch('/:id', async (req, res, next) => {
    try {
      ensureDbReady();
      assertValidObjectId(req.params.id);

      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!title) {
        throw new AppError('Please enter a conversation title.', 400, 'EMPTY_TITLE');
      }
      if (title.length > 100) {
        throw new AppError(
          'Conversation title must be under 100 characters.',
          400,
          'TITLE_TOO_LONG'
        );
      }

      const conversation = await Conversation.findOneAndUpdate(
        { _id: req.params.id, userId: req.user.id },
        { $set: { title } },
        { returnDocument: 'after' }
      );

      if (!conversation) {
        throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
      }

      res.json({
        conversation: conversation.toPublicJSON(),
      });
    } catch (error) {
      next(error);
    }
  });

  // Delete a single conversation and cascade-delete its messages
  router.delete('/:id', async (req, res, next) => {
    try {
      ensureDbReady();
      assertValidObjectId(req.params.id);

      const conversation = await Conversation.findOneAndDelete({
        _id: req.params.id,
        userId: req.user.id,
      });

      if (!conversation) {
        throw new AppError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
      }

      await Message.deleteMany({
        conversationId: conversation._id,
        userId: req.user.id,
      });

      res.json({ deletedId: String(conversation._id) });
    } catch (error) {
      next(error);
    }
  });

  // Clear ALL conversations & messages belonging to the authenticated user ONLY
  router.delete('/', async (req, res, next) => {
    try {
      ensureDbReady();
      await Message.deleteMany({ userId: req.user.id });
      const result = await Conversation.deleteMany({ userId: req.user.id });
      res.json({ deletedCount: result.deletedCount || 0 });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
