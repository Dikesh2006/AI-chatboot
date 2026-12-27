import React, { useState } from 'react';
import { CodeBlock } from './CodeBlock.jsx';

function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

/**
 * Safely renders lightweight inline Markdown (**bold**, *italic*, `code`, [label](url))
 * as React elements — zero dangerouslySetInnerHTML / XSS surface.
 */
function renderInline(text, keyPrefix) {
  const tokenRegex = /(\[[^\]]+\]\((?:https?:\/\/|mailto:)[^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const splitIdx = part.indexOf('](');
      const label = part.slice(1, splitIdx);
      const href = part.slice(splitIdx + 2, -1);
      if (isSafeUrl(href)) {
        return (
          <a
            key={key}
            href={href}
            target={href.startsWith('mailto:') ? undefined : '_blank'}
            rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
            className="pcb-link"
          >
            {label}
          </a>
        );
      }
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={key} className="pcb-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

/**
 * Splits fenced code blocks (```lang ... ```) from prose and renders both cleanly.
 */
function renderMarkdown(content) {
  const segments = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\r?\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) });
    }
    segments.push({ type: 'code', lang: match[1] || '', value: match[2] });
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    const tail = content.slice(lastIndex);
    // Support in-progress streamed/typed code fence cleanly before closing ```
    const openFenceMatch = tail.match(/^([\s\S]*?)```([a-zA-Z0-9_+-]*)\r?\n?([\s\S]*)$/);
    if (openFenceMatch) {
      if (openFenceMatch[1]) {
        segments.push({ type: 'text', value: openFenceMatch[1] });
      }
      segments.push({ type: 'code', lang: openFenceMatch[2] || '', value: openFenceMatch[3] });
    } else {
      segments.push({ type: 'text', value: tail });
    }
  }

  return segments.map((seg, segIdx) => {
    if (seg.type === 'code') {
      return <CodeBlock key={`code-${segIdx}`} language={seg.lang} code={seg.value} />;
    }
    return (
      <React.Fragment key={`txt-${segIdx}`}>
        {renderTextBlocks(seg.value, `seg-${segIdx}`)}
      </React.Fragment>
    );
  });
}

function renderTextBlocks(text, keyPrefix) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let listBuffer = null;

  const flushList = (keyIdx) => {
    if (!listBuffer) return;
    const ListTag = listBuffer.type === 'ol' ? 'ol' : 'ul';
    blocks.push(
      <ListTag key={`${keyPrefix}-list-${keyIdx}`} className="pcb-list">
        {listBuffer.items.map((item, idx) => (
          <li key={`${keyPrefix}-li-${keyIdx}-${idx}`}>
            {renderInline(item, `${keyPrefix}-li-${keyIdx}-${idx}`)}
          </li>
        ))}
      </ListTag>
    );
    listBuffer = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(index);
      return;
    }

    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flushList(index);
      blocks.push(<hr key={`${keyPrefix}-hr-${index}`} className="pcb-divider" />);
      return;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      flushList(index);
      const level = headingMatch[1].length;
      const HeadingTag = level === 1 ? 'h3' : level === 2 ? 'h4' : 'h5';
      blocks.push(
        <HeadingTag key={`${keyPrefix}-h-${index}`} className={`pcb-heading pcb-heading--${level}`}>
          {renderInline(headingMatch[2], `${keyPrefix}-h-${index}`)}
        </HeadingTag>
      );
      return;
    }

    const quoteMatch = line.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      flushList(index);
      blocks.push(
        <blockquote key={`${keyPrefix}-bq-${index}`} className="pcb-blockquote">
          {renderInline(quoteMatch[1], `${keyPrefix}-bq-${index}`)}
        </blockquote>
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (!listBuffer || listBuffer.type !== 'ul') {
        flushList(index);
        listBuffer = { type: 'ul', items: [] };
      }
      listBuffer.items.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (!listBuffer || listBuffer.type !== 'ol') {
        flushList(index);
        listBuffer = { type: 'ol', items: [] };
      }
      listBuffer.items.push(orderedMatch[1]);
      return;
    }

    flushList(index);
    blocks.push(
      <p key={`${keyPrefix}-p-${index}`} className="pcb-paragraph">
        {renderInline(line, `${keyPrefix}-p-${index}`)}
      </p>
    );
  });

  flushList(lines.length);
  return blocks;
}

function formatTime(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function ChatMessage({ message, isTypingActive = false, variant = 'widget' }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    if (!navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <article
      className={`pcb-msg ${isUser ? 'pcb-msg--user' : 'pcb-msg--assistant'} ${
        variant === 'workspace' ? 'pcb-msg--workspace' : ''
      }`}
    >
      {!isUser && (
        <div className="pcb-msg__avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2.75L14.2 8.65L20.1 10.85L14.2 13.05L12 18.95L9.8 13.05L3.9 10.85L9.8 8.65L12 2.75Z" />
            <path d="M18.6 15.6L19.45 17.85L21.7 18.7L19.45 19.55L18.6 21.8L17.75 19.55L15.5 18.7L17.75 17.85L18.6 15.6Z" opacity="0.7" />
          </svg>
        </div>
      )}

      <div className="pcb-msg__content-wrap">
        {message.attachment && isUser && (
          <div className="pcb-msg-attachment">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <span>{message.attachment.name}</span>
          </div>
        )}

        <div className={`pcb-bubble ${isUser ? 'pcb-bubble--user' : 'pcb-bubble--assistant'}`}>
          {isUser ? (
            <p className="pcb-paragraph">{message.content}</p>
          ) : (
            <div className="pcb-markdown">
              {renderMarkdown(message.content)}
              {isTypingActive && <span className="pcb-caret" aria-hidden="true" />}
            </div>
          )}
        </div>

        <div className="pcb-msg__meta">
          {message.timestamp && (
            <span className="pcb-msg__time">{formatTime(message.timestamp)}</span>
          )}

          {!isUser && !isTypingActive && message.content && (
            <button
              type="button"
              className={`pcb-copy-btn ${copied ? 'is-copied' : ''}`}
              onClick={handleCopy}
              aria-label={copied ? 'Copied message' : 'Copy message'}
              title={copied ? 'Copied!' : 'Copy'}
            >
              {copied ? (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
