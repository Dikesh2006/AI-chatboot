import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchAssistantConfig, sendChatMessage } from './chatApi.js';

const STORAGE_VERSION = 'v2';
const LEGACY_STORAGE_KEY = 'portfolio_chatbot_history_v1';
const SETTINGS_STORAGE_KEY = 'portfolio_chatbot_settings_v1';

function createId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getPreferredReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function makeTitleFromText(text) {
  const cleaned = (text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New chat';
  return cleaned.length > 42 ? `${cleaned.slice(0, 42).trim()}…` : cleaned;
}

function sanitizeMessage(m) {
  if (!m || typeof m.id !== 'string') return null;
  if (m.role !== 'user' && m.role !== 'assistant') return null;
  if (typeof m.content !== 'string' || !m.content.trim()) return null;
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    timestamp: m.timestamp || null,
    attachment:
      m.attachment && typeof m.attachment.name === 'string'
        ? { name: m.attachment.name, size: m.attachment.size || 0 }
        : null,
    isPartial: false,
  };
}

function readStoredConversations(storageKey) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages))
          .map((c) => ({
            id: c.id,
            title: typeof c.title === 'string' && c.title.trim() ? c.title : 'New chat',
            createdAt: c.createdAt || new Date().toISOString(),
            updatedAt: c.updatedAt || c.createdAt || new Date().toISOString(),
            messages: c.messages.map(sanitizeMessage).filter(Boolean).slice(-60),
          }))
          .filter((c) => c.messages.length > 0)
          .slice(0, 30);
      }
    }

    // Migrate v1 single-thread history cleanly if present
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed)) {
        const cleanMsgs = legacyParsed.map(sanitizeMessage).filter(Boolean).slice(-40);
        if (cleanMsgs.length > 0) {
          const firstUser = cleanMsgs.find((m) => m.role === 'user');
          const now = new Date().toISOString();
          return [
            {
              id: createId('chat'),
              title: makeTitleFromText(firstUser?.content || 'Previous chat'),
              createdAt: cleanMsgs[0].timestamp || now,
              updatedAt: cleanMsgs[cleanMsgs.length - 1].timestamp || now,
              messages: cleanMsgs,
            },
          ];
        }
      }
    }
  } catch {
    // Ignore storage read errors gracefully
  }
  return [];
}

const DEFAULT_SETTINGS = {
  accentTheme: 'emerald', // 'emerald' | 'indigo' | 'cyan' | 'neutral'
  typingAnimation: true,
  enterToSend: true,
};

function readSettings() {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      accentTheme:
        typeof parsed?.accentTheme === 'string' ? parsed.accentTheme : DEFAULT_SETTINGS.accentTheme,
      typingAnimation:
        typeof parsed?.typingAnimation === 'boolean'
          ? parsed.typingAnimation
          : DEFAULT_SETTINGS.typingAnimation,
      enterToSend:
        typeof parsed?.enterToSend === 'boolean'
          ? parsed.enterToSend
          : DEFAULT_SETTINGS.enterToSend,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const DEFAULT_PROMPTS = [
  'Tell me about your background & education',
  'What is your core tech stack?',
  'Show me your featured projects',
  'What roles or internships are you looking for?',
  'How can I contact you?',
];

export const DEFAULT_WELCOME =
  "Hi! I'm **Portfolio AI**, a personal developer assistant. Ask me about background & education, technical skills, projects, career interests, or contact info.";

/**
 * Manages multi-conversation chat history, backend config sync, localStorage
 * persistence, settings, smooth typewriter reveal, aborting, and retries.
 */
export function useChat({
  apiBaseUrl = '',
  storageKey = `portfolio_chatbot_threads_${STORAGE_VERSION}`,
  initialAssistantName,
  initialWelcomeMessage,
  initialSuggestedPrompts,
}) {
  const [conversations, setConversations] = useState(() => readStoredConversations(storageKey));
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [settings, setSettings] = useState(readSettings);

  const [isLoading, setIsLoading] = useState(false);
  const [typingMessageId, setTypingMessageId] = useState(null);
  const [errorState, setErrorState] = useState(null); // { message, code, retryText, retryAttachment }
  const [assistantMeta, setAssistantMeta] = useState({
    assistantName: initialAssistantName || 'Portfolio AI',
    headline: 'Developer Portfolio Assistant',
    welcomeMessage: initialWelcomeMessage || DEFAULT_WELCOME,
    suggestedPrompts: initialSuggestedPrompts || DEFAULT_PROMPTS,
    geminiConfigured: true,
    configLoaded: false,
    backendReachable: true,
  });

  const abortRef = useRef(null);
  const typewriterTimerRef = useRef(null);
  const typingContextRef = useRef(null); // { conversationId, messageId, fullText }
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const messages = activeConversation ? activeConversation.messages : [];

  // Persist completed conversations to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const sanitized = conversations
        .map((c) => ({
          ...c,
          messages: c.messages.filter((m) => !m.isPartial).slice(-60),
        }))
        .filter((c) => c.messages.length > 0)
        .slice(0, 30);
      window.localStorage.setItem(storageKey, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }, [conversations, storageKey]);

  // Persist UI settings
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  // Fetch safe public metadata from backend on mount
  useEffect(() => {
    const controller = new AbortController();
    fetchAssistantConfig(apiBaseUrl, controller.signal)
      .then((cfg) => {
        setAssistantMeta((prev) => ({
          ...prev,
          assistantName: initialAssistantName || cfg.assistantName || prev.assistantName,
          headline: cfg.headline || prev.headline,
          welcomeMessage: initialWelcomeMessage || cfg.welcomeMessage || prev.welcomeMessage,
          suggestedPrompts:
            initialSuggestedPrompts ||
            (Array.isArray(cfg.suggestedPrompts) && cfg.suggestedPrompts.length > 0
              ? cfg.suggestedPrompts
              : prev.suggestedPrompts),
          geminiConfigured: Boolean(cfg.geminiConfigured),
          configLoaded: true,
          backendReachable: true,
        }));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setAssistantMeta((prev) => ({
          ...prev,
          configLoaded: true,
          backendReachable: false,
        }));
      });

    return () => controller.abort();
  }, [apiBaseUrl, initialAssistantName, initialWelcomeMessage, initialSuggestedPrompts]);

  const stopTypewriter = useCallback((completeImmediately = false) => {
    if (typewriterTimerRef.current) {
      window.clearInterval(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }

    const ctx = typingContextRef.current;
    typingContextRef.current = null;

    if (completeImmediately && ctx) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === ctx.conversationId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === ctx.messageId
                    ? { ...m, content: ctx.fullText, isPartial: false }
                    : m
                ),
              }
            : c
        )
      );
    }

    setTypingMessageId(null);
  }, []);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
      if (typewriterTimerRef.current) window.clearInterval(typewriterTimerRef.current);
    };
  }, []);

  const revealAssistantMessage = useCallback(
    (conversationId, fullText, timestamp) => {
      const messageId = createId('ai');
      const shouldSkipAnim =
        !settings.typingAnimation || getPreferredReducedMotion() || fullText.length <= 20;

      const appendMessage = (content, isPartial) => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  updatedAt: timestamp,
                  messages: [
                    ...c.messages,
                    { id: messageId, role: 'assistant', content, timestamp, isPartial },
                  ],
                }
              : c
          )
        );
      };

      if (shouldSkipAnim) {
        appendMessage(fullText, false);
        return;
      }

      typingContextRef.current = { conversationId, messageId, fullText };
      setTypingMessageId(messageId);
      appendMessage('', true);

      const stepSize = Math.max(2, Math.min(9, Math.ceil(fullText.length / 120)));
      let cursor = 0;

      typewriterTimerRef.current = window.setInterval(() => {
        cursor = Math.min(fullText.length, cursor + stepSize);
        const slice = fullText.slice(0, cursor);
        const done = cursor >= fullText.length;

        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === messageId ? { ...m, content: slice, isPartial: !done } : m
                  ),
                }
              : c
          )
        );

        if (done) {
          window.clearInterval(typewriterTimerRef.current);
          typewriterTimerRef.current = null;
          typingContextRef.current = null;
          setTypingMessageId(null);
        }
      }, 16);
    },
    [settings.typingAnimation]
  );

  const startNewChat = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopTypewriter(true);
    setIsLoading(false);
    setErrorState(null);
    setActiveConversationId(null);
  }, [stopTypewriter]);

  const selectConversation = useCallback(
    (conversationId) => {
      if (conversationId === activeConversationId) return;
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      stopTypewriter(true);
      setIsLoading(false);
      setErrorState(null);
      setActiveConversationId(conversationId);
    },
    [activeConversationId, stopTypewriter]
  );

  const deleteConversation = useCallback(
    (conversationId) => {
      if (typingContextRef.current?.conversationId === conversationId) {
        stopTypewriter(false);
      }
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
        setErrorState(null);
      }
    },
    [activeConversationId, stopTypewriter]
  );

  const sendMessage = useCallback(
    async (rawText, { isRetry = false, attachment = null } = {}) => {
      const displayText = (rawText || '').trim();
      if (!displayText && !attachment) return;
      if (isLoading) return;

      if (typingMessageId) {
        stopTypewriter(true);
      }

      setErrorState(null);

      // Build backend payload within the existing 1000-char limit without touching server logic
      let payloadMessage = displayText;
      if (attachment?.content) {
        const header = `[Attached file: ${attachment.name}]\n`;
        const prefix = displayText ? `${displayText}\n\n${header}` : `${header}`;
        const remaining = Math.max(0, 995 - prefix.length);
        const snippet = attachment.content.slice(0, remaining);
        payloadMessage = `${prefix}${snippet}`.trim().slice(0, 1000);
      } else {
        payloadMessage = displayText.slice(0, 1000);
      }

      const now = new Date().toISOString();
      let targetConversationId = activeConversationId;
      let historyPayload = [];

      const existingConv = targetConversationId
        ? conversationsRef.current.find((c) => c.id === targetConversationId)
        : null;

      if (existingConv) {
        historyPayload = existingConv.messages
          .filter((m) => !m.isPartial)
          .slice(-12)
          .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            text: m.content,
          }));
      }

      if (!isRetry) {
        const userMessage = {
          id: createId('user'),
          role: 'user',
          content: displayText || `Shared file: ${attachment.name}`,
          attachment: attachment ? { name: attachment.name, size: attachment.size || 0 } : null,
          timestamp: now,
          isPartial: false,
        };

        if (!existingConv) {
          targetConversationId = createId('chat');
          const newConversation = {
            id: targetConversationId,
            title: makeTitleFromText(userMessage.content),
            createdAt: now,
            updatedAt: now,
            messages: [userMessage],
          };
          setConversations((prev) => [newConversation, ...prev]);
          setActiveConversationId(targetConversationId);
        } else {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetConversationId
                ? {
                    ...c,
                    updatedAt: now,
                    messages: [...c.messages, userMessage],
                  }
                : c
            )
          );
        }
      }

      setIsLoading(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const result = await sendChatMessage({
          apiBaseUrl,
          message: payloadMessage,
          history: historyPayload,
          signal: controller.signal,
        });

        setAssistantMeta((prev) => ({
          ...prev,
          geminiConfigured: true,
          backendReachable: true,
        }));

        revealAssistantMessage(
          targetConversationId,
          result.reply,
          result.timestamp || new Date().toISOString()
        );
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setErrorState({
          message: err?.message || 'Something went wrong. Please try again.',
          code: err?.code || 'ERROR',
          retryText: displayText,
          retryAttachment: attachment,
        });
        if (err?.code === 'GEMINI_NOT_CONFIGURED') {
          setAssistantMeta((prev) => ({ ...prev, geminiConfigured: false }));
        }
        if (err?.code === 'NETWORK_ERROR') {
          setAssistantMeta((prev) => ({ ...prev, backendReachable: false }));
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsLoading(false);
      }
    },
    [
      activeConversationId,
      apiBaseUrl,
      isLoading,
      revealAssistantMessage,
      stopTypewriter,
      typingMessageId,
    ]
  );

  const retryLast = useCallback(() => {
    if (!errorState) return;
    sendMessage(errorState.retryText, {
      isRetry: true,
      attachment: errorState.retryAttachment || null,
    });
  }, [errorState, sendMessage]);

  const clearChat = useCallback(() => {
    if (activeConversationId) {
      deleteConversation(activeConversationId);
    } else {
      startNewChat();
    }
  }, [activeConversationId, deleteConversation, startNewChat]);

  const clearAllHistory = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopTypewriter(false);
    setIsLoading(false);
    setErrorState(null);
    setConversations([]);
    setActiveConversationId(null);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(storageKey);
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // Ignore errors
      }
    }
  }, [stopTypewriter, storageKey]);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    conversations,
    activeConversation,
    activeConversationId,
    messages,
    isLoading,
    isTyping: Boolean(typingMessageId),
    typingMessageId,
    errorState,
    assistantMeta,
    settings,
    updateSettings,
    sendMessage,
    retryLast,
    startNewChat,
    selectConversation,
    deleteConversation,
    clearChat,
    clearAllHistory,
    finishTyping: () => stopTypewriter(true),
  };
}
