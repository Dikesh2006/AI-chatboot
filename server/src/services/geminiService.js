import { GoogleGenAI } from '@google/genai';
import { AppError } from '../utils/validateChatInput.js';
import { buildSystemInstruction } from './promptBuilder.js';

/**
 * Translates upstream @google/genai errors into clean, user-friendly HTTP errors
 * without leaking API keys, headers, or internal stack traces.
 */
function mapGeminiError(error) {
  if (error instanceof AppError) {
    return error;
  }

  const status = error?.status ?? error?.response?.status ?? error?.code;
  const rawMessage = String(error?.message || '').toLowerCase();

  if (
    error?.name === 'AbortError' ||
    rawMessage.includes('timed out') ||
    rawMessage.includes('timeout')
  ) {
    return new AppError(
      'The AI assistant took too long to respond. Please try again.',
      504,
      'UPSTREAM_TIMEOUT'
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes('api key') ||
    rawMessage.includes('permission_denied') ||
    rawMessage.includes('unauthorized')
  ) {
    return new AppError(
      'The AI service authentication failed. Please check the API key configuration on the server.',
      502,
      'GEMINI_AUTH_ERROR'
    );
  }

  if (
    status === 429 ||
    rawMessage.includes('quota') ||
    rawMessage.includes('rate limit') ||
    rawMessage.includes('resource_exhausted')
  ) {
    return new AppError(
      'The AI assistant is temporarily busy due to rate limits. Please wait a moment and try again.',
      429,
      'GEMINI_RATE_LIMITED'
    );
  }

  if (status === 404 || rawMessage.includes('not found')) {
    return new AppError(
      'The configured AI model could not be found. Please check server configuration.',
      502,
      'GEMINI_MODEL_NOT_FOUND'
    );
  }

  return new AppError(
    'Unable to generate a response right now. Please try again shortly.',
    502,
    'GEMINI_UPSTREAM_ERROR'
  );
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`Request timed out after ${timeoutMs}ms`);
      err.name = 'AbortError';
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

/**
 * Factory for the Gemini chat service. Supports injecting a mock client in tests.
 */
export function createGeminiService({ config, portfolioData, client = null }) {
  const aiClient =
    client ||
    (config.isGeminiConfigured
      ? new GoogleGenAI({ apiKey: config.geminiApiKey })
      : null);

  const systemInstruction = buildSystemInstruction(portfolioData);

  return {
    isConfigured: Boolean(aiClient),
    model: config.geminiModel,

    async generateReply({ message, history = [] }) {
      if (!aiClient) {
        throw new AppError(
          'The AI service is not configured yet. Please set the API key in server/.env and restart the backend.',
          503,
          'GEMINI_NOT_CONFIGURED'
        );
      }

      const contents = [
        ...history,
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      try {
        const response = await withTimeout(
          aiClient.models.generateContent({
            model: config.geminiModel,
            contents,
            config: {
              systemInstruction,
              temperature: 0.65,
              maxOutputTokens: 2048,
            },
          }),
          config.geminiTimeoutMs
        );

        const replyText =
          typeof response?.text === 'string' ? response.text.trim() : '';

        if (!replyText) {
          throw new AppError(
            'I received an empty response. Could you try rephrasing your question?',
            502,
            'EMPTY_MODEL_RESPONSE'
          );
        }

        return {
          reply: replyText,
          model: config.geminiModel,
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        throw mapGeminiError(error);
      }
    },
  };
}
