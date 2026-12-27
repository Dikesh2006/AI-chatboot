export const DEFAULT_MAX_CHARS = 1000;

function normalizeBaseUrl(baseUrl) {
  if (!baseUrl) return '';
  return baseUrl.replace(/\/+$/, '');
}

/**
 * Fetches safe public assistant metadata (name, welcome message, starter prompts)
 * and whether GEMINI_API_KEY is configured on the backend.
 */
export async function fetchAssistantConfig(apiBaseUrl = '', signal) {
  const url = `${normalizeBaseUrl(apiBaseUrl)}/api/chat/config`;
  const response = await fetch(url, { method: 'GET', signal });

  if (!response.ok) {
    throw new Error(`Unable to load assistant config (${response.status}).`);
  }

  return response.json();
}

/**
 * Sends a message + recent conversation history to the Express backend.
 * The Gemini API key stays strictly on the server.
 */
export async function sendChatMessage({ apiBaseUrl = '', message, history = [], signal }) {
  const url = `${normalizeBaseUrl(apiBaseUrl)}/api/chat`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    const networkErr = new Error(
      'Cannot reach the AI server. Make sure the Node.js backend is running and try again.'
    );
    networkErr.code = 'NETWORK_ERROR';
    throw networkErr;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const apiErr = new Error(
      data?.error || `Request failed with status ${response.status}. Please try again.`
    );
    apiErr.code = data?.code || 'HTTP_ERROR';
    apiErr.status = response.status;
    throw apiErr;
  }

  if (!data || typeof data.reply !== 'string') {
    const malformedErr = new Error('Received an unexpected response from the server.');
    malformedErr.code = 'INVALID_RESPONSE';
    throw malformedErr;
  }

  return data;
}
