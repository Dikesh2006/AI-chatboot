import React, { useEffect, useState } from 'react';

const ACCENT_OPTIONS = [
  { id: 'emerald', label: 'Emerald', swatch: '#10a37f' },
  { id: 'indigo', label: 'Indigo', swatch: '#6366f1' },
  { id: 'cyan', label: 'Sky', swatch: '#0ea5e9' },
  { id: 'neutral', label: 'Mono', swatch: '#e5e5e5' },
];

export function ChatSettingsModal({
  isOpen,
  settings,
  conversationCount = 0,
  backendReachable = true,
  geminiConfigured = true,
  onUpdateSettings,
  onClearAllHistory,
  onClose,
}) {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      return;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="cg-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Chat settings"
      onClick={onClose}
    >
      <div className="cg-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cg-modal__header">
          <div>
            <h2 className="cg-modal__title">Settings</h2>
            <p className="cg-modal__sub">Customize your assistant experience</p>
          </div>
          <button
            type="button"
            className="cg-icon-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="cg-modal__body">
          <div className="cg-setting-row cg-setting-row--stack">
            <div>
              <div className="cg-setting-label">Accent theme</div>
              <div className="cg-setting-desc">Highlight color used for buttons and active accents</div>
            </div>
            <div className="cg-accent-grid" role="group" aria-label="Accent color theme">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`cg-accent-chip ${settings.accentTheme === opt.id ? 'is-active' : ''}`}
                  onClick={() => onUpdateSettings({ accentTheme: opt.id })}
                >
                  <span className="cg-accent-chip__dot" style={{ background: opt.swatch }} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="cg-setting-row">
            <div>
              <div className="cg-setting-label">Typing animation</div>
              <div className="cg-setting-desc">Smoothly stream replies into view as they arrive</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.typingAnimation}
              className={`cg-switch ${settings.typingAnimation ? 'is-on' : ''}`}
              onClick={() => onUpdateSettings({ typingAnimation: !settings.typingAnimation })}
            >
              <span className="cg-switch__thumb" />
            </button>
          </div>

          <div className="cg-setting-row">
            <div>
              <div className="cg-setting-label">Press Enter to send</div>
              <div className="cg-setting-desc">Use Shift+Enter for a new line</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.enterToSend}
              className={`cg-switch ${settings.enterToSend ? 'is-on' : ''}`}
              onClick={() => onUpdateSettings({ enterToSend: !settings.enterToSend })}
            >
              <span className="cg-switch__thumb" />
            </button>
          </div>

          <div className="cg-setting-row">
            <div>
              <div className="cg-setting-label">API connection</div>
              <div className="cg-setting-desc">Live status of your Express + Gemini backend</div>
            </div>
            <span
              className={`cg-status-badge ${
                backendReachable && geminiConfigured ? 'is-online' : 'is-warn'
              }`}
            >
              <span className={`cg-dot-status ${backendReachable && geminiConfigured ? 'is-online' : 'is-warn'}`} />
              {!backendReachable
                ? 'Offline'
                : !geminiConfigured
                  ? 'Key missing'
                  : 'Connected'}
            </span>
          </div>

          <div className="cg-setting-row cg-setting-row--danger">
            <div>
              <div className="cg-setting-label">Clear chat history</div>
              <div className="cg-setting-desc">
                {conversationCount === 0
                  ? 'No saved conversations'
                  : `Remove all ${conversationCount} saved conversation${conversationCount === 1 ? '' : 's'} from this browser`}
              </div>
            </div>

            {!confirmClear ? (
              <button
                type="button"
                className="cg-danger-btn"
                disabled={conversationCount === 0}
                onClick={() => setConfirmClear(true)}
              >
                Clear all
              </button>
            ) : (
              <div className="cg-danger-confirm">
                <button
                  type="button"
                  className="cg-ghost-btn"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="cg-danger-btn is-solid"
                  onClick={() => {
                    onClearAllHistory();
                    setConfirmClear(false);
                    onClose();
                  }}
                >
                  Confirm
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
