import React, { useEffect, useRef, useState } from 'react';
import {
  AuthModal,
  ChatInput,
  ChatMessage,
  ChatSettingsModal,
  ChatSidebar,
  TypingIndicator,
  useChat,
} from './components/PortfolioChatbot';
import './components/PortfolioChatbot/PortfolioChatbot.css';
import './App.css';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();

const THEME_MAP = {
  emerald: {
    accent: '#10a37f',
    secondary: '#19c37d',
    glow: 'rgba(16, 163, 127, 0.24)',
    sendBg: '#ffffff',
    sendFg: '#0d0d0f',
    aura: 'rgba(16, 163, 127, 0.08)',
  },
  indigo: {
    accent: '#6366f1',
    secondary: '#8b5cf6',
    glow: 'rgba(99, 102, 241, 0.28)',
    sendBg: '#6366f1',
    sendFg: '#ffffff',
    aura: 'rgba(99, 102, 241, 0.1)',
  },
  cyan: {
    accent: '#0ea5e9',
    secondary: '#38bdf8',
    glow: 'rgba(14, 165, 233, 0.26)',
    sendBg: '#0ea5e9',
    sendFg: '#ffffff',
    aura: 'rgba(14, 165, 233, 0.09)',
  },
  neutral: {
    accent: '#e5e5e5',
    secondary: '#a3a3a3',
    glow: 'rgba(255, 255, 255, 0.12)',
    sendBg: '#ececec',
    sendFg: '#0d0d0f',
    aura: 'rgba(255, 255, 255, 0.045)',
  },
};

function PromptIcon({ index }) {
  const icons = [
    // Graduation cap / education
    <svg key="edu" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10L12 5 2 10l10 5 10-5z" />
      <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
    </svg>,
    // Code / tech stack
    <svg key="code" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>,
    // Layers / projects
    <svg key="proj" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>,
    // Briefcase / career
    <svg key="work" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </svg>,
  ];
  return icons[index % icons.length];
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const scrollAreaRef = useRef(null);

  const {
    user,
    conversations,
    activeConversation,
    activeConversationId,
    conversationsLoading,
    messagesLoading,
    historyError,
    messages,
    isLoading,
    isTyping,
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
    refreshConversations,
    clearAllHistory,
    finishTyping,
  } = useChat({ apiBaseUrl: API_BASE_URL });

  // Apply accent CSS variables dynamically
  useEffect(() => {
    const theme = THEME_MAP[settings.accentTheme] || THEME_MAP.emerald;
    const root = document.documentElement;
    root.style.setProperty('--pcb-accent', theme.accent);
    root.style.setProperty('--pcb-accent-secondary', theme.secondary);
    root.style.setProperty('--pcb-accent-glow', theme.glow);
    root.style.setProperty('--cg-send-bg', theme.sendBg);
    root.style.setProperty('--cg-send-fg', theme.sendFg);
    root.style.setProperty('--cg-aura', theme.aura);
  }, [settings.accentTheme]);

  // Global shortcut: Ctrl/Cmd+K -> New chat
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        startNewChat();
      }
      if (event.key === 'Escape' && mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSidebarOpen, startNewChat]);

  // Smart auto-scroll while messages/typing stream in
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el || messages.length === 0) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (dist < 180) {
      el.scrollTop = el.scrollHeight;
      setShowScrollBottom(false);
    }
  }, [messages, isLoading, errorState]);

  const handleScroll = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(dist > 160);
  };

  const scrollToBottom = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setShowScrollBottom(false);
  };

  const handleSend = () => {
    const text = inputValue.trim();
    if ((!text && !attachment) || isLoading) return;
    const currentAttachment = attachment;
    setInputValue('');
    setAttachment(null);
    sendMessage(text, { attachment: currentAttachment });
    window.requestAnimationFrame(scrollToBottom);
  };

  const handlePromptClick = (prompt) => {
    if (isLoading) return;
    sendMessage(prompt);
    window.requestAnimationFrame(scrollToBottom);
  };

  const hasMessages = messages.length > 0;
  const starterPrompts = assistantMeta.suggestedPrompts.slice(0, 4);
  const isHealthy = assistantMeta.backendReachable && assistantMeta.geminiConfigured;

  return (
    <div className="cg-app">
      <ChatSidebar
        assistantName={assistantMeta.assistantName}
        conversations={conversations}
        activeConversationId={activeConversationId}
        user={user}
        conversationsLoading={conversationsLoading}
        historyError={historyError}
        isOpen={sidebarOpen}
        isMobileOpen={mobileSidebarOpen}
        backendReachable={assistantMeta.backendReachable}
        geminiConfigured={assistantMeta.geminiConfigured}
        onNewChat={startNewChat}
        onSelectConversation={selectConversation}
        onRenameConversation={renameConversation}
        onDeleteConversation={deleteConversation}
        onRefreshConversations={refreshConversations}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={logout}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="cg-main">
        {/* Top bar */}
        <header className="cg-topbar">
          <div className="cg-topbar__left">
            <button
              type="button"
              className="cg-icon-btn cg-mobile-menu-btn"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="14" y2="17" />
              </svg>
            </button>

            {!sidebarOpen && (
              <button
                type="button"
                className="cg-icon-btn cg-desktop-expand-btn"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                title="Open sidebar"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                </svg>
              </button>
            )}

            <div className="cg-model-pill">
              <span className="cg-model-pill__name">{assistantMeta.assistantName}</span>
              <span className="cg-model-pill__tag">AI</span>
            </div>

            {activeConversation && (
              <span className="cg-topbar__title" title={activeConversation.title}>
                {activeConversation.title}
              </span>
            )}
          </div>

          <div className="cg-topbar__right">
            <span
              className={`cg-live-pill ${isHealthy ? 'is-online' : 'is-warn'}`}
              title={
                !assistantMeta.backendReachable
                  ? 'Start backend with npm run dev:server'
                  : !assistantMeta.geminiConfigured
                    ? 'AI service API key not configured'
                    : 'AI Chatbot is online'
              }
            >
              <span className={`cg-dot-status ${isHealthy ? 'is-online' : 'is-warn'}`} />
              <span>
                {!assistantMeta.backendReachable
                  ? 'Offline'
                  : !assistantMeta.geminiConfigured
                    ? 'Setup needed'
                    : 'Online'}
              </span>
            </span>

            {!user && (
              <button
                type="button"
                className="cg-topbar-signin-btn"
                onClick={() => setAuthModalOpen(true)}
              >
                Sign in
              </button>
            )}

            {hasMessages && (
              <button
                type="button"
                className="cg-topbar-new-btn"
                onClick={startNewChat}
                aria-label="Start new chat"
                title="New chat (Ctrl+K)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14" />
                  <path d="M5 12h14" />
                </svg>
                <span>New chat</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable chat / welcome canvas */}
        <main
          ref={scrollAreaRef}
          className={`cg-canvas ${!hasMessages && !messagesLoading ? 'is-empty' : ''}`}
          onScroll={handleScroll}
        >
          {messagesLoading ? (
            <div className="cg-thread-loading" role="status" aria-live="polite">
              <span className="cg-spinner" aria-hidden="true" />
              <span>Loading conversation…</span>
            </div>
          ) : !hasMessages ? (
            <section className="cg-welcome" aria-label="Welcome screen">
              <div className="cg-welcome__orb" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.75L14.2 8.65L20.1 10.85L14.2 13.05L12 18.95L9.8 13.05L3.9 10.85L9.8 8.65L12 2.75Z" />
                  <path d="M18.6 15.6L19.45 17.85L21.7 18.7L19.45 19.55L18.6 21.8L17.75 19.55L15.5 18.7L17.75 17.85L18.6 15.6Z" opacity="0.72" />
                </svg>
              </div>

              <h1 className="cg-welcome__title">How can I help you today?</h1>
              <p className="cg-welcome__subtitle">
                Ask me anything — Java, DSA, MERN, Cryptography, RGPV exam prep, Hinglish
                explanations, or details about the developer&apos;s portfolio.
              </p>

              <div className="cg-starter-grid" role="group" aria-label="Suggested prompts">
                {starterPrompts.map((prompt, idx) => (
                  <button
                    key={prompt}
                    type="button"
                    className="cg-starter-card"
                    disabled={isLoading}
                    onClick={() => handlePromptClick(prompt)}
                  >
                    <span className="cg-starter-card__icon" aria-hidden="true">
                      <PromptIcon index={idx} />
                    </span>
                    <span className="cg-starter-card__text">{prompt}</span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="cg-starter-card__arrow"
                      aria-hidden="true"
                    >
                      <path d="M7 17L17 7" />
                      <path d="M8 7h9v9" />
                    </svg>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="cg-thread">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  variant="workspace"
                  isTypingActive={message.id === typingMessageId}
                />
              ))}

              {isLoading && <TypingIndicator variant="workspace" />}

              {errorState && (
                <div className="pcb-error-card cg-error-card" role="alert">
                  <div className="pcb-error-card__head">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>Couldn&apos;t generate a response</span>
                  </div>
                  <p className="pcb-error-card__text">{errorState.message}</p>
                  <button
                    type="button"
                    className="pcb-retry-btn"
                    onClick={retryLast}
                    disabled={isLoading}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                      <path d="M21 3v6h-6" />
                    </svg>
                    <span>Retry</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Floating scroll-to-latest button */}
        {showScrollBottom && hasMessages && (
          <button
            type="button"
            className="cg-scroll-bottom"
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            title="Scroll to bottom"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14" />
              <path d="M19 12l-7 7-7-7" />
            </svg>
          </button>
        )}

        {/* Composer dock */}
        <footer className="cg-dock">
          <div className="cg-dock__inner">
            <ChatInput
              value={inputValue}
              onChange={setInputValue}
              onSubmit={handleSend}
              onSkipTyping={finishTyping}
              disabled={isLoading}
              isTyping={isTyping}
              enterToSend={settings.enterToSend}
              showAttachment
              attachment={attachment}
              onAttachmentChange={setAttachment}
              autoFocus
              variant="workspace"
              placeholder={`Message ${assistantMeta.assistantName}...`}
            />
          </div>
        </footer>
      </div>

      <ChatSettingsModal
        isOpen={settingsOpen}
        settings={settings}
        conversationCount={conversations.length}
        backendReachable={assistantMeta.backendReachable}
        geminiConfigured={assistantMeta.geminiConfigured}
        onUpdateSettings={updateSettings}
        onClearAllHistory={clearAllHistory}
        onClose={() => setSettingsOpen(false)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onLogin={login}
        onRegister={register}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
