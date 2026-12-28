import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearAllConversationsApi,
  deleteConversationApi,
  fetchAssistantConfig,
  fetchConversationById,
  fetchConversations,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  renameConversationApi,
  sendChatMessage,
} from './chatApi.js';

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
  return cleaned.length > 48 ? `${cleaned.slice(0, 48).trim()}…` : cleaned;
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

function readGuestConversations(storageKey) {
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
    // Ignore storage errors gracefully
  }
  return [];
}

const DEFAULT_SETTINGS = {
  accentTheme: 'emerald',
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
  'Explain binary search in Java with a dry run',
  'Symmetric vs Asymmetric encryption in Hinglish',
  'How does REST API authentication with JWT work?',
  'What is the developer core tech stack?',
];

export const DEFAULT_WELCOME =
  "Hi! I'm **AI Chatbot**, your intelligent assistant. Ask me anything — Java, DSA, MERN, Cryptography, RGPV exam prep, Hinglish explanations, or portfolio details.";

/**
 * Dual-mode chat hook:
 * - Authenticated user: full permanent MongoDB persistence (user-isolated threads,
 *   auto-titled conversations, rename/delete/load messages, server-side context).
 * - Guest / public portfolio widget: seamless localStorage fallback so embedded
 *   portfolios continue working without forcing login.
 */
export function useChat({
  apiBaseUrl = '',
  storageKey = `portfolio_chatbot_threads_${STORAGE_VERSION}`,
  initialAssistantName,
  initialWelcomeMessage,
  initialSuggestedPrompts,
}) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [conversations, setConversations] = useState(() => readGuestConversations(storageKey));
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [settings, setSettings] = useState(readSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [typingMessageId, setTypingMessageId] = useState(null);
  const [errorState, setErrorState] = useState(null);
  const [assistantMeta, setAssistantMeta] = useState({
    assistantName: initialAssistantName || 'AI Chatbot',
    headline: 'AI Chatbot',
    welcomeMessage: initialWelcomeMessage || DEFAULT_WELCOME,
    suggestedPrompts: initialSuggestedPrompts || DEFAULT_PROMPTS,
    geminiConfigured: true,
    dbConnected: true,
    configLoaded: false,
    backendReachable: true,
  });

  const abortRef = useRef(null);
  const typewriterTimerRef = useRef(null);
  const typingContextRef = useRef(null);
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const messages = activeConversation?.messages || [];

  // Persist guest conversations ONLY when signed out
  useEffect(() => {
    if (user || authLoading || typeof window === 'undefined') return;
    try {
      const sanitized = conversations
        .map((c) => ({
          ...c,
          messages: (c.messages || []).filter((m) => !m.isPartial).slice(-60),
        }))
        .filter((c) => c.messages.length > 0)
        .slice(0, 30);
      window.localStorage.setItem(storageKey, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations, storageKey, user, authLoading]);

  // Persist UI preferences
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const loadUserConversations = useCallback(async () => {
    setConversationsLoading(true);
    setHistoryError('');
    try {
      const data = await fetchConversations(apiBaseUrl);
      const list = Array.isArray(data?.conversations)
        ? data.conversations.map((c) => ({ ...c, messages: [], loaded: false }))
        : [];
      setConversations(list);
    } catch (err) {
      setHistoryError(err?.message || 'Could not load chat history.');
    } finally {
      setConversationsLoading(false);
    }
  }, [apiBaseUrl]);

  // Check active session + public assistant config on mount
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
          dbConnected: cfg.dbConnected !== false,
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

    fetchCurrentUser(apiBaseUrl, controller.signal)
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        // Not signed in — stay in guest mode silently
      })
      .finally(() => {
        setAuthLoading(false);
      });

    return () => controller.abort();
  }, [apiBaseUrl, initialAssistantName, initialWelcomeMessage, initialSuggestedPrompts]);

  // Whenever authenticated user changes, fetch their MongoDB conversations
  useEffect(() => {
    if (authLoading) return;
    if (user) {
      loadUserConversations();
    }
  }, [user, authLoading, loadUserConversations]);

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
                messages: (c.messages || []).map((m) =>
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
    (conversationId, messageObj) => {
      const { id: messageId, content: fullText, timestamp } = messageObj;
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
                    ...(c.messages || []),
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
                  messages: (c.messages || []).map((m) =>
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
    setMessagesLoading(false);
    setErrorState(null);
    setActiveConversationId(null);
  }, [stopTypewriter]);

  const selectConversation = useCallback(
    async (conversationId) => {
      if (conversationId === activeConversationId) return;
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      stopTypewriter(true);
      setIsLoading(false);
      setErrorState(null);
      setActiveConversationId(conversationId);

      // Authenticated mode: load full persisted messages from MongoDB
      if (user) {
        setMessagesLoading(true);
        try {
          const data = await fetchConversationById({ apiBaseUrl, conversationId });
          const cleanMsgs = Array.isArray(data?.messages)
            ? data.messages.map(sanitizeMessage).filter(Boolean)
            : [];
          setConversations((prev) =>
            prev.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    ...(data.conversation || {}),
                    messages: cleanMsgs,
                    loaded: true,
                  }
                : c
            )
          );
        } catch (err) {
          setErrorState({
            message: err?.message || 'Unable to load messages for this conversation.',
            code: err?.code || 'LOAD_ERROR',
            retryText: null,
          });
        } finally {
          setMessagesLoading(false);
        }
      }
    },
    [activeConversationId, apiBaseUrl, stopTypewriter, user]
  );

  const renameConversation = useCallback(
    async (conversationId, newTitle) => {
      const title = (newTitle || '').trim();
      if (!title) return;

      if (user) {
        const previousList = conversationsRef.current;
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, title } : c))
        );
        try {
          const data = await renameConversationApi({ apiBaseUrl, conversationId, title });
          if (data?.conversation) {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === conversationId
                  ? { ...c, title: data.conversation.title, updatedAt: data.conversation.updatedAt }
                  : c
              )
            );
          }
        } catch (err) {
          setConversations(previousList);
          setHistoryError(err?.message || 'Failed to rename conversation.');
        }
      } else {
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, title } : c))
        );
      }
    },
    [apiBaseUrl, user]
  );

  const deleteConversation = useCallback(
    async (conversationId) => {
      if (typingContextRef.current?.conversationId === conversationId) {
        stopTypewriter(false);
      }

      if (user) {
        const previousList = conversationsRef.current;
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
        if (activeConversationId === conversationId) {
          setActiveConversationId(null);
          setErrorState(null);
        }
        try {
          await deleteConversationApi({ apiBaseUrl, conversationId });
        } catch (err) {
          setConversations(previousList);
          setHistoryError(err?.message || 'Failed to delete conversation.');
        }
      } else {
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
        if (activeConversationId === conversationId) {
          setActiveConversationId(null);
          setErrorState(null);
        }
      }
    },
    [activeConversationId, apiBaseUrl, stopTypewriter, user]
  );

  const sendMessage = useCallback(
    async (rawText, { isRetry = false, attachment = null, targetConvId = null } = {}) => {
      const displayText = (rawText || '').trim();
      if (!displayText && !attachment) return;
      if (isLoading) return;

      if (typingMessageId) {
        stopTypewriter(true);
      }

      setErrorState(null);

      let payloadMessage = displayText;
      if (attachment?.content) {
        const header = `[Attached file: ${attachment.name}]\n`;
        const prefix = displayText ? `${displayText}\n\n${header}` : header;
        const remaining = Math.max(0, 995 - prefix.length);
        const snippet = attachment.content.slice(0, remaining);
        payloadMessage = `${prefix}${snippet}`.trim().slice(0, 1000);
      } else {
        payloadMessage = displayText.slice(0, 1000);
      }

      const finalDisplayText = displayText || `Shared file: ${attachment.name}`;
      const now = new Date().toISOString();
      let convId = targetConvId || activeConversationId;
      let historyPayload = [];
      let tempConvId = null;

      const existingConv = convId
        ? conversationsRef.current.find((c) => c.id === convId)
        : null;

      if (existingConv && !user) {
        historyPayload = (existingConv.messages || [])
          .filter((m) => !m.isPartial)
          .slice(-12)
          .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            text: m.content,
          }));
      }

      const tempUserMsgId = createId('user');
      if (!isRetry) {
        const userMessage = {
          id: tempUserMsgId,
          role: 'user',
          content: finalDisplayText,
          attachment: attachment ? { name: attachment.name, size: attachment.size || 0 } : null,
          timestamp: now,
          isPartial: false,
        };

        if (!existingConv) {
          tempConvId = createId('temp-chat');
          convId = tempConvId;
          const newConversation = {
            id: tempConvId,
            title: makeTitleFromText(finalDisplayText),
            createdAt: now,
            updatedAt: now,
            loaded: true,
            messages: [userMessage],
          };
          setConversations((prev) => [newConversation, ...prev]);
          setActiveConversationId(tempConvId);
        } else {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === convId
                ? {
                    ...c,
                    updatedAt: now,
                    messages: [...(c.messages || []), userMessage],
                  }
                : c
            )
          );
        }
      }

      setIsLoading(true);
      const controller = new AbortController();
      abortRef.current = controller;

      const isTempId = String(convId || '').startsWith('temp-chat-');

      try {
        const result = await sendChatMessage({
          apiBaseUrl,
          message: payloadMessage,
          displayMessage: finalDisplayText,
          conversationId: user && !isTempId ? convId : undefined,
          attachment,
          isRetry,
          history: user ? [] : historyPayload,
          signal: controller.signal,
        });

        setAssistantMeta((prev) => ({
          ...prev,
          geminiConfigured: true,
          backendReachable: true,
        }));

        // Authenticated response: swap optimistic temp IDs with authoritative MongoDB IDs
        if (user && result.conversation) {
          const savedConv = result.conversation;
          const savedUserMsg = result.userMessage ? sanitizeMessage(result.userMessage) : null;
          const savedAiMsg = result.assistantMessage
            ? sanitizeMessage(result.assistantMessage)
            : {
                id: createId('ai'),
                role: 'assistant',
                content: result.reply,
                timestamp: result.timestamp || new Date().toISOString(),
              };

          setConversations((prev) => {
            const existsIdx = prev.findIndex((c) => c.id === convId);
            const updated = prev.map((c) => {
              if (c.id !== convId) return c;
              const updatedMsgs = (c.messages || []).map((m) =>
                savedUserMsg && m.id === tempUserMsgId ? savedUserMsg : m
              );
              return {
                ...c,
                id: savedConv.id,
                title: savedConv.title,
                updatedAt: savedConv.updatedAt,
                loaded: true,
                messages: updatedMsgs,
              };
            });

            if (existsIdx === -1) {
              return [
                {
                  ...savedConv,
                  loaded: true,
                  messages: savedUserMsg ? [savedUserMsg] : [],
                },
                ...updated,
              ];
            }

            // Reorder so latest updated conversation sits at top
            const target = updated.find((c) => c.id === savedConv.id);
            const rest = updated.filter((c) => c.id !== savedConv.id);
            return target ? [target, ...rest] : updated;
          });

          setActiveConversationId(savedConv.id);
          revealAssistantMessage(savedConv.id, savedAiMsg);
        } else {
          // Guest mode
          revealAssistantMessage(convId, {
            id: createId('ai'),
            role: 'assistant',
            content: result.reply,
            timestamp: result.timestamp || new Date().toISOString(),
          });
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setErrorState({
          message: err?.message || 'Something went wrong. Please try again.',
          code: err?.code || 'ERROR',
          retryText: displayText,
          retryAttachment: attachment,
          retryConvId: convId,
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
      user,
    ]
  );

  const retryLast = useCallback(() => {
    if (!errorState?.retryText && !errorState?.retryAttachment) return;
    sendMessage(errorState.retryText, {
      isRetry: true,
      attachment: errorState.retryAttachment || null,
      targetConvId: errorState.retryConvId || activeConversationId,
    });
  }, [activeConversationId, errorState, sendMessage]);

  const clearChat = useCallback(() => {
    if (activeConversationId) {
      deleteConversation(activeConversationId);
    } else {
      startNewChat();
    }
  }, [activeConversationId, deleteConversation, startNewChat]);

  const clearAllHistory = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopTypewriter(false);
    setIsLoading(false);
    setErrorState(null);

    if (user) {
      try {
        await clearAllConversationsApi(apiBaseUrl);
        setConversations([]);
        setActiveConversationId(null);
      } catch (err) {
        setHistoryError(err?.message || 'Failed to clear history.');
      }
    } else {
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
    }
  }, [apiBaseUrl, stopTypewriter, storageKey, user]);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await loginUser({ apiBaseUrl, email, password });
      stopTypewriter(false);
      setActiveConversationId(null);
      setErrorState(null);
      setHistoryError('');
      setUser(data.user);
      return data.user;
    },
    [apiBaseUrl, stopTypewriter]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const data = await registerUser({ apiBaseUrl, name, email, password });
      stopTypewriter(false);
      setActiveConversationId(null);
      setErrorState(null);
      setHistoryError('');
      setUser(data.user);
      return data.user;
    },
    [apiBaseUrl, stopTypewriter]
  );

  const logout = useCallback(async () => {
    try {
      await logoutUser(apiBaseUrl);
    } catch {
      // Clear local view regardless
    }
    stopTypewriter(false);
    setUser(null);
    setActiveConversationId(null);
    setErrorState(null);
    setHistoryError('');
    setConversations(readGuestConversations(storageKey));
  }, [apiBaseUrl, stopTypewriter, storageKey]);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    user,
    authLoading,
    conversations,
    activeConversation,
    activeConversationId,
    conversationsLoading,
    messagesLoading,
    historyError,
    messages,
    isLoading,
    isTyping: Boolean(typingMessageId),
    typingMessageId,
    errorState,
    assistantMeta,
    settings,
    updateSettings,
    login,
    register,
    logout,
    sendMessage,
    retryLast,
    startNewChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    refreshConversations: loadUserConversations,
    clearChat,
    clearAllHistory,
    finishTyping: () => stopTypewriter(true),
  };
}
