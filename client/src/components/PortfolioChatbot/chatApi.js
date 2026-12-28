export const DEFAULT_MAX_CHARS = 1000;
const AUTH_TOKEN_KEY = 'ai_chatbot_auth_token';

function normalizeBaseUrl(baseUrl) {
  if (!baseUrl) return '';
  return baseUrl.replace(/\/+$/, '');
}

function getStoredToken() {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function apiRequest(apiBaseUrl, path, { method = 'GET', body, signal } = {}) {
  const url = `${normalizeBaseUrl(apiBaseUrl)}${path}`;
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    const networkErr = new Error(
      'Cannot reach the server. Make sure the Node.js backend is running and try again.'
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
    if (response.status === 401 && path !== '/api/auth/login') {
      setStoredToken(null);
    }
    const apiErr = new Error(
      data?.error || `Request failed with status ${response.status}. Please try again.`
    );
    apiErr.code = data?.code || 'HTTP_ERROR';
    apiErr.status = response.status;
    throw apiErr;
  }

  return data;
}

/* ---------- Public assistant metadata ---------- */
export function fetchAssistantConfig(apiBaseUrl = '', signal) {
  return apiRequest(apiBaseUrl, '/api/chat/config', { signal });
}

/* ---------- Authentication ---------- */
export function fetchCurrentUser(apiBaseUrl = '', signal) {
  return apiRequest(apiBaseUrl, '/api/auth/me', { signal });
}

export async function registerUser({ apiBaseUrl = '', name, email, password }) {
  const data = await apiRequest(apiBaseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
  if (data?.token) setStoredToken(data.token);
  return data;
}

export async function loginUser({ apiBaseUrl = '', email, password }) {
  const data = await apiRequest(apiBaseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (data?.token) setStoredToken(data.token);
  return data;
}

export async function logoutUser(apiBaseUrl = '') {
  try {
    return await apiRequest(apiBaseUrl, '/api/auth/logout', { method: 'POST' });
  } finally {
    setStoredToken(null);
  }
}

/* ---------- Conversations (MongoDB, user-isolated) ---------- */
export function fetchConversations(apiBaseUrl = '', signal) {
  return apiRequest(apiBaseUrl, '/api/conversations', { signal });
}

export function fetchConversationById({ apiBaseUrl = '', conversationId, signal }) {
  return apiRequest(apiBaseUrl, `/api/conversations/${encodeURIComponent(conversationId)}`, {
    signal,
  });
}

export function createConversation({ apiBaseUrl = '', title = 'New chat' }) {
  return apiRequest(apiBaseUrl, '/api/conversations', {
    method: 'POST',
    body: { title },
  });
}

export function renameConversationApi({ apiBaseUrl = '', conversationId, title }) {
  return apiRequest(apiBaseUrl, `/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'PATCH',
    body: { title },
  });
}

export function deleteConversationApi({ apiBaseUrl = '', conversationId }) {
  return apiRequest(apiBaseUrl, `/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
  });
}

export function clearAllConversationsApi(apiBaseUrl = '') {
  return apiRequest(apiBaseUrl, '/api/conversations', { method: 'DELETE' });
}

/* ---------- Chat completion (auto-saves when authenticated) ---------- */
export async function sendChatMessage({
  apiBaseUrl = '',
  message,
  displayMessage,
  conversationId,
  attachment,
  isRetry = false,
  history = [],
  signal,
}) {
  const payload = {
    message,
    history,
  };

  if (conversationId) payload.conversationId = conversationId;
  if (displayMessage) payload.displayMessage = displayMessage;
  if (attachment) payload.attachment = { name: attachment.name, size: attachment.size || 0 };
  if (isRetry) payload.isRetry = true;

  const data = await apiRequest(apiBaseUrl, '/api/chat', {
    method: 'POST',
    body: payload,
    signal,
  });

  if (!data || typeof data.reply !== 'string') {
    const malformedErr = new Error('Received an unexpected response from the server.');
    malformedErr.code = 'INVALID_RESPONSE';
    throw malformedErr;
  }

  return data;
}
