import React, { useState } from 'react';

export function ChatHeader({
  assistantName,
  headline,
  isLoading,
  isTyping,
  geminiConfigured,
  backendReachable,
  hasMessages,
  onClear,
  onClose,
}) {
  const [confirmClear, setConfirmClear] = useState(false);

  const statusText = isLoading
    ? 'Thinking...'
    : isTyping
      ? 'Typing...'
      : !backendReachable
        ? 'Backend offline'
        : !geminiConfigured
          ? 'API key needed'
          : headline || 'Online · Gemini AI';

  const statusModifier = isLoading || isTyping
    ? 'is-busy'
    : !backendReachable || !geminiConfigured
      ? 'is-warn'
      : 'is-online';

  const handleConfirmClear = () => {
    setConfirmClear(false);
    onClear();
  };

  return (
    <header className="pcb-header">
      <div className="pcb-header__top">
        <div className="pcb-header__identity">
          <div className="pcb-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" className="pcb-icon-sparkle">
              <path
                d="M12 2.75L14.2 8.65L20.1 10.85L14.2 13.05L12 18.95L9.8 13.05L3.9 10.85L9.8 8.65L12 2.75Z"
                fill="currentColor"
              />
              <path
                d="M18.6 15.6L19.45 17.85L21.7 18.7L19.45 19.55L18.6 21.8L17.75 19.55L15.5 18.7L17.75 17.85L18.6 15.6Z"
                fill="currentColor"
                opacity="0.75"
              />
            </svg>
            <span className={`pcb-status-dot ${statusModifier}`} />
          </div>

          <div className="pcb-header__text">
            <h2 className="pcb-header__title">{assistantName}</h2>
            <p className="pcb-header__subtitle">
              <span className={`pcb-subtitle-dot ${statusModifier}`} aria-hidden="true" />
              <span>{statusText}</span>
            </p>
          </div>
        </div>

        <div className="pcb-header__actions">
          {hasMessages && (
            <button
              type="button"
              className="pcb-icon-btn"
              onClick={() => setConfirmClear((prev) => !prev)}
              aria-label="Clear chat history"
              title="Clear chat"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" />
                <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
            </button>
          )}

          <button
            type="button"
            className="pcb-icon-btn"
            onClick={onClose}
            aria-label="Close chat window"
            title="Close (Esc)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {confirmClear && (
        <div className="pcb-confirm-bar" role="region" aria-label="Confirm clear chat">
          <span>Clear this conversation?</span>
          <div className="pcb-confirm-bar__btns">
            <button
              type="button"
              className="pcb-confirm-btn pcb-confirm-btn--ghost"
              onClick={() => setConfirmClear(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="pcb-confirm-btn pcb-confirm-btn--danger"
              onClick={handleConfirmClear}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
