import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_MAX_CHARS } from './chatApi.js';

const ACCEPTED_EXTENSIONS =
  '.txt,.md,.json,.js,.jsx,.ts,.tsx,.java,.py,.css,.html,.xml,.yml,.yaml,.sql,.csv';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  onSkipTyping,
  disabled = false,
  isTyping = false,
  enterToSend = true,
  showAttachment = false,
  attachment = null,
  onAttachmentChange,
  maxLength = DEFAULT_MAX_CHARS,
  autoFocus = false,
  variant = 'widget', // 'widget' | 'workspace'
  placeholder = 'Message Portfolio AI...',
}) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const [attachError, setAttachError] = useState('');

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, variant === 'workspace' ? 168 : 112)}px`;
  }, [value, variant]);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      const timer = window.setTimeout(() => textareaRef.current?.focus(), 140);
      return () => window.clearTimeout(timer);
    }
  }, [autoFocus]);

  const canSend = !disabled && (value.trim().length > 0 || Boolean(attachment));
  const nearLimit = value.length >= Math.floor(maxLength * 0.75);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && enterToSend) {
      event.preventDefault();
      if (canSend) {
        onSubmit();
      }
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setAttachError('');
    if (file.size > 512 * 1024) {
      setAttachError('Please select a text/code file smaller than 512 KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onAttachmentChange?.({
        name: file.name,
        size: file.size,
        content,
        truncated: content.length > 850,
      });
    };
    reader.onerror = () => {
      setAttachError('Unable to read the selected file.');
    };
    reader.readAsText(file);
  };

  return (
    <div className={`pcb-composer-wrap ${variant === 'workspace' ? 'is-workspace' : ''}`}>
      {attachError && (
        <div className="pcb-attach-error" role="alert">
          <span>{attachError}</span>
          <button type="button" onClick={() => setAttachError('')} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      )}

      {attachment && (
        <div className="pcb-attachment-bar">
          <div className="pcb-attachment-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <span className="pcb-attachment-chip__name">{attachment.name}</span>
            <span className="pcb-attachment-chip__size">
              {formatBytes(attachment.size)}
              {attachment.truncated ? ' · excerpt sent' : ''}
            </span>
            <button
              type="button"
              className="pcb-attachment-chip__remove"
              onClick={() => onAttachmentChange?.(null)}
              aria-label={`Remove ${attachment.name}`}
              title="Remove attachment"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6L6 18" />
                <path d="M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <form
        className={`pcb-composer ${disabled ? 'is-disabled' : ''} ${
          variant === 'workspace' ? 'is-workspace' : ''
        }`}
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) onSubmit();
        }}
      >
        {showAttachment && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              className="pcb-file-input"
              onChange={handleFileChange}
              tabIndex={-1}
            />
            <button
              type="button"
              className="pcb-attach-btn"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach text or code file"
              title="Attach text or code file"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </button>
          </>
        )}

        <textarea
          ref={textareaRef}
          className="pcb-input"
          rows={1}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Message the portfolio AI assistant"
        />

        {isTyping && !disabled ? (
          <button
            type="button"
            className="pcb-send-btn pcb-send-btn--stop"
            onClick={onSkipTyping}
            aria-label="Show full response immediately"
            title="Stop typing animation"
          >
            <svg viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2.5" />
            </svg>
          </button>
        ) : (
          <button
            type="submit"
            className={`pcb-send-btn ${canSend ? 'is-ready' : ''}`}
            disabled={!canSend}
            aria-label="Send message"
            title={enterToSend ? 'Send (Enter)' : 'Send'}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5" />
              <path d="M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
      </form>

      <div className="pcb-footer-meta">
        <span>
          {assistantDisclaimer(variant)}
        </span>
        {nearLimit && (
          <span className={value.length >= maxLength ? 'is-limit' : ''}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}

function assistantDisclaimer(variant) {
  return variant === 'workspace'
    ? 'AI Personal Assistant · Powered by Google Gemini · Double-check important details'
    : 'AI Assistant · Powered by Google Gemini';
}
