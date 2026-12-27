import React from 'react';

export function TypingIndicator({ variant = 'widget' }) {
  return (
    <div
      className={`pcb-msg pcb-msg--assistant ${variant === 'workspace' ? 'pcb-msg--workspace' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Assistant is thinking"
    >
      <div className="pcb-msg__avatar pcb-msg__avatar--pulse" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.75L14.2 8.65L20.1 10.85L14.2 13.05L12 18.95L9.8 13.05L3.9 10.85L9.8 8.65L12 2.75Z" />
        </svg>
      </div>
      <div className="pcb-bubble pcb-bubble--assistant pcb-bubble--typing">
        <span className="pcb-dot" />
        <span className="pcb-dot" />
        <span className="pcb-dot" />
        <span className="pcb-typing-label">Thinking</span>
      </div>
    </div>
  );
}
