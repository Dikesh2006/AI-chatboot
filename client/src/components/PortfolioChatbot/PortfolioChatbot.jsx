import React, { useEffect, useRef, useState } from 'react';
import { ChatHeader } from './ChatHeader.jsx';
import { ChatMessage } from './ChatMessage.jsx';
import { TypingIndicator } from './TypingIndicator.jsx';
import { SuggestedPrompts } from './SuggestedPrompts.jsx';
import { ChatInput } from './ChatInput.jsx';
import { useChat } from './useChat.js';
import './PortfolioChatbot.css';

/**
 * Drop-in, self-contained AI portfolio assistant widget.
 *
 * Props (all optional):
 * - apiBaseUrl: Express backend URL (defaults to same-origin / Vite proxy "")
 * - assistantName: Overrides assistant display name from backend
 * - welcomeMessage: Overrides greeting shown before the first message
 * - suggestedPrompts: Overrides starter prompt chips
 * - defaultOpen: Starts open if true
 * - openSignal: Optional { id, prompt? } trigger to open programmatically
 * - launcherTooltip: Short teaser pill shown beside the closed launcher on desktop
 * - storageKey: Custom localStorage key for chat history
 */
export function PortfolioChatbot({
  apiBaseUrl = '',
  assistantName,
  welcomeMessage,
  suggestedPrompts,
  defaultOpen = false,
  openSignal = null,
  launcherTooltip = 'Ask AI about my work',
  storageKey,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [hasOpenedOnce, setHasOpenedOnce] = useState(defaultOpen);
  const [inputValue, setInputValue] = useState('');
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const messagesAreaRef = useRef(null);
  const launcherRef = useRef(null);
  const lastSignalIdRef = useRef(null);

  const {
    messages,
    isLoading,
    isTyping,
    typingMessageId,
    errorState,
    assistantMeta,
    sendMessage,
    retryLast,
    clearChat,
    finishTyping,
  } = useChat({
    apiBaseUrl,
    storageKey,
    initialAssistantName: assistantName,
    initialWelcomeMessage: welcomeMessage,
    initialSuggestedPrompts: suggestedPrompts,
  });

  // Programmatic open / sample prompt trigger from host page
  useEffect(() => {
    if (!openSignal || openSignal.id === lastSignalIdRef.current) return;
    lastSignalIdRef.current = openSignal.id;
    setIsOpen(true);
    setHasOpenedOnce(true);
    if (openSignal.prompt && typeof openSignal.prompt === 'string') {
      sendMessage(openSignal.prompt);
    }
  }, [openSignal, sendMessage]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Smart auto-scroll to newest message unless user scrolled up
  useEffect(() => {
    const el = messagesAreaRef.current;
    if (!el || !isOpen) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 140) {
      el.scrollTop = el.scrollHeight;
      setShowScrollBottom(false);
    }
  }, [messages, isLoading, errorState, isOpen]);

  const handleScroll = () => {
    const el = messagesAreaRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 140);
  };

  const scrollToBottom = () => {
    const el = messagesAreaRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setShowScrollBottom(false);
  };

  const toggleOpen = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) setHasOpenedOnce(true);
      return next;
    });
  };

  const handleSend = () => {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    setInputValue('');
    sendMessage(text);
    window.requestAnimationFrame(scrollToBottom);
  };

  const handlePromptSelect = (prompt) => {
    if (isLoading) return;
    sendMessage(prompt);
    window.requestAnimationFrame(scrollToBottom);
  };

  const hasMessages = messages.length > 0;
  const welcomeMsg = {
    id: 'welcome-intro',
    role: 'assistant',
    content: assistantMeta.welcomeMessage,
    timestamp: null,
  };

  const statusModifier =
    !assistantMeta.backendReachable || !assistantMeta.geminiConfigured
      ? 'is-warn'
      : 'is-online';

  return (
    <div className="pcb-root">
      {/* Mobile backdrop dimmer */}
      <div
        className={`pcb-backdrop ${isOpen ? 'is-open' : ''}`}
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      {/* Chat Window */}
      <section
        className={`pcb-window ${isOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-label={`${assistantMeta.assistantName} chat window`}
        aria-hidden={!isOpen}
      >
        <ChatHeader
          assistantName={assistantMeta.assistantName}
          headline={assistantMeta.headline}
          isLoading={isLoading}
          isTyping={isTyping}
          geminiConfigured={assistantMeta.geminiConfigured}
          backendReachable={assistantMeta.backendReachable}
          hasMessages={hasMessages}
          onClear={clearChat}
          onClose={() => {
            setIsOpen(false);
            launcherRef.current?.focus();
          }}
        />

        <div
          ref={messagesAreaRef}
          className="pcb-messages"
          onScroll={handleScroll}
        >
          {!hasMessages && (
            <div className="pcb-welcome">
              <div className="pcb-welcome__emblem" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.75L14.2 8.65L20.1 10.85L14.2 13.05L12 18.95L9.8 13.05L3.9 10.85L9.8 8.65L12 2.75Z" />
                  <path d="M18.6 15.6L19.45 17.85L21.7 18.7L19.45 19.55L18.6 21.8L17.75 19.55L15.5 18.7L17.75 17.85L18.6 15.6Z" opacity="0.72" />
                </svg>
              </div>
              <span className="pcb-welcome__badge">Personal AI Assistant</span>
              <ChatMessage message={welcomeMsg} />
              <SuggestedPrompts
                prompts={assistantMeta.suggestedPrompts}
                disabled={isLoading}
                onSelect={handlePromptSelect}
              />
            </div>
          )}

          {hasMessages && (
            <>
              <ChatMessage message={welcomeMsg} />
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  isTypingActive={message.id === typingMessageId}
                />
              ))}
            </>
          )}

          {isLoading && <TypingIndicator />}

          {errorState && (
            <div className="pcb-error-card" role="alert">
              <div className="pcb-error-card__head">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>Couldn't complete request</span>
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

        {showScrollBottom && isOpen && (
          <button
            type="button"
            className="pcb-scroll-btn"
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        )}

        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSend}
          onSkipTyping={finishTyping}
          disabled={isLoading}
          isTyping={isTyping}
          autoFocus={isOpen}
        />
      </section>

      {/* Launcher Area */}
      <div className="pcb-launcher-wrap">
        {!isOpen && !hasOpenedOnce && launcherTooltip && (
          <button
            type="button"
            className="pcb-launcher-tooltip"
            onClick={toggleOpen}
            aria-label={launcherTooltip}
          >
            <span className={`pcb-subtitle-dot ${statusModifier}`} aria-hidden="true" />
            <span>{launcherTooltip}</span>
          </button>
        )}

        <button
          ref={launcherRef}
          type="button"
          className={`pcb-launcher ${isOpen ? 'is-open' : ''}`}
          onClick={toggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close AI portfolio assistant' : 'Open AI portfolio assistant'}
        >
          <span className="pcb-launcher__glow" aria-hidden="true" />
          <span className="pcb-launcher__icon pcb-launcher__icon--chat" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3.2L13.95 8.55L19.3 10.5L13.95 12.45L12 17.8L10.05 12.45L4.7 10.5L10.05 8.55L12 3.2Z"
                fill="currentColor"
              />
              <path
                d="M18.4 15.2L19.2 17.2L21.2 18L19.2 18.8L18.4 20.8L17.6 18.8L15.6 18L17.6 17.2L18.4 15.2Z"
                fill="currentColor"
                opacity="0.8"
              />
            </svg>
          </span>
          <span className="pcb-launcher__icon pcb-launcher__icon--close" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </span>
          {!isOpen && (
            <span className={`pcb-launcher__badge ${statusModifier}`} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

export default PortfolioChatbot;
