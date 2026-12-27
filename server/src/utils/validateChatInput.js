export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_HISTORY_ITEMS = 12;
export const MAX_HISTORY_TEXT_LENGTH = 1500;

/**
 * Validates the incoming chat payload and normalizes conversation history into
 * Gemini's alternating { role: 'user' | 'model', parts: [{ text }] } shape.
 */
export function validateChatInput(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(
      'Invalid request body. Expected a JSON object with a "message" field.',
      400,
      'INVALID_BODY'
    );
  }

  const rawMessage = body.message;
  if (typeof rawMessage !== 'string') {
    throw new AppError(
      'Message must be a non-empty text string.',
      400,
      'INVALID_MESSAGE'
    );
  }

  const message = rawMessage.trim();
  if (!message) {
    throw new AppError('Please enter a message before sending.', 400, 'EMPTY_MESSAGE');
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    throw new AppError(
      `Message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`,
      400,
      'MESSAGE_TOO_LONG'
    );
  }

  const rawHistory = body.history;
  if (rawHistory !== undefined && !Array.isArray(rawHistory)) {
    throw new AppError(
      'Conversation history must be an array.',
      400,
      'INVALID_HISTORY'
    );
  }

  const normalizedHistory = [];
  const sliced = Array.isArray(rawHistory)
    ? rawHistory.slice(-MAX_HISTORY_ITEMS)
    : [];

  for (const entry of sliced) {
    if (!entry || typeof entry !== 'object') continue;
    const rawRole = typeof entry.role === 'string' ? entry.role.toLowerCase() : '';
    const role =
      rawRole === 'user'
        ? 'user'
        : rawRole === 'model' || rawRole === 'assistant'
          ? 'model'
          : null;

    if (!role) continue;

    const text =
      typeof entry.text === 'string'
        ? entry.text.trim()
        : typeof entry.content === 'string'
          ? entry.content.trim()
          : '';

    if (!text) continue;

    const safeText = text.slice(0, MAX_HISTORY_TEXT_LENGTH);

    // Gemini expects history to start with a user turn.
    if (normalizedHistory.length === 0 && role !== 'user') {
      continue;
    }

    // Merge consecutive turns with the same role so alternation stays valid.
    const previous = normalizedHistory[normalizedHistory.length - 1];
    if (previous && previous.role === role) {
      previous.parts[0].text = `${previous.parts[0].text}\n${safeText}`.slice(
        0,
        MAX_HISTORY_TEXT_LENGTH
      );
    } else {
      normalizedHistory.push({
        role,
        parts: [{ text: safeText }],
      });
    }
  }

  // Ensure the final entry before appending the new user message is a model turn.
  while (
    normalizedHistory.length > 0 &&
    normalizedHistory[normalizedHistory.length - 1].role === 'user'
  ) {
    normalizedHistory.pop();
  }

  return { message, history: normalizedHistory };
}
