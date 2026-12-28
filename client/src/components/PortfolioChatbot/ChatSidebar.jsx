import React, { useEffect, useRef, useState } from 'react';

function groupConversations(conversations) {
  const today = [];
  const earlier = [];
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  conversations.forEach((conv) => {
    const dt = new Date(conv.updatedAt || conv.createdAt || 0);
    if (dt >= startOfToday) {
      today.push(conv);
    } else {
      earlier.push(conv);
    }
  });

  return { today, earlier };
}

export function ChatSidebar({
  assistantName = 'AI Chatbot',
  conversations = [],
  activeConversationId,
  user = null,
  conversationsLoading = false,
  historyError = '',
  isOpen = true,
  isMobileOpen = false,
  backendReachable = true,
  geminiConfigured = true,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onRefreshConversations,
  onOpenAuth,
  onLogout,
  onOpenSettings,
  onToggleSidebar,
  onCloseMobile,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const editInputRef = useRef(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const beginRename = (conv, e) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitRename = async (conv) => {
    const trimmed = draftTitle.trim();
    setEditingId(null);
    if (!trimmed || trimmed === conv.title) return;
    await onRenameConversation?.(conv.id, trimmed);
  };

  const cancelRename = () => {
    setEditingId(null);
    setDraftTitle('');
  };

  const { today, earlier } = groupConversations(conversations);
  const isHealthy = backendReachable && geminiConfigured;

  const renderGroup = (label, items) => {
    if (!items.length) return null;
    return (
      <div className="cg-history-group">
        <div className="cg-history-group__label">{label}</div>
        <ul className="cg-history-list">
          {items.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isEditing = editingId === conv.id;
            return (
              <li key={conv.id} className="cg-history-item-wrap">
                {isEditing ? (
                  <input
                    ref={editInputRef}
                    type="text"
                    className="cg-history-rename-input"
                    value={draftTitle}
                    maxLength={100}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onBlur={() => commitRename(conv)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitRename(conv);
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelRename();
                      }
                    }}
                    aria-label="Rename conversation"
                  />
                ) : (
                  <>
                    <button
                      type="button"
                      className={`cg-history-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        onSelectConversation(conv.id);
                        onCloseMobile?.();
                      }}
                      title={conv.title}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="cg-history-item__icon"
                        aria-hidden="true"
                      >
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                      <span className="cg-history-item__title">{conv.title}</span>
                    </button>

                    <div className="cg-history-actions">
                      {onRenameConversation && (
                        <button
                          type="button"
                          className="cg-history-action-btn"
                          onClick={(e) => beginRename(conv, e)}
                          aria-label={`Rename ${conv.title}`}
                          title="Rename chat"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>
                      )}
                      <button
                        type="button"
                        className="cg-history-action-btn is-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        aria-label={`Delete ${conv.title}`}
                        title="Delete chat"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        </svg>
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <>
      <div
        className={`cg-sidebar-backdrop ${isMobileOpen ? 'is-visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`cg-sidebar ${isOpen ? '' : 'is-collapsed'} ${isMobileOpen ? 'is-mobile-open' : ''}`}
        aria-label="Chat navigation"
      >
        <div className="cg-sidebar__inner">
          <div className="cg-sidebar__top">
            <div className="cg-brand">
              <div className="cg-brand__logo" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.75L14.2 8.65L20.1 10.85L14.2 13.05L12 18.95L9.8 13.05L3.9 10.85L9.8 8.65L12 2.75Z" />
                  <path d="M18.6 15.6L19.45 17.85L21.7 18.7L19.45 19.55L18.6 21.8L17.75 19.55L15.5 18.7L17.75 17.85L18.6 15.6Z" opacity="0.72" />
                </svg>
              </div>
              <span className="cg-brand__name">{assistantName}</span>
            </div>

            <button
              type="button"
              className="cg-icon-btn"
              onClick={() => {
                if (isMobileOpen) {
                  onCloseMobile?.();
                } else {
                  onToggleSidebar?.();
                }
              }}
              aria-label="Toggle sidebar"
              title="Close sidebar"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="cg-new-chat-btn"
            onClick={() => {
              onNewChat();
              onCloseMobile?.();
            }}
          >
            <span className="cg-new-chat-btn__left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              <span>New chat</span>
            </span>
            <kbd className="cg-kbd">Ctrl+K</kbd>
          </button>

          <nav className="cg-sidebar__scroll" aria-label="Chat history">
            {conversationsLoading ? (
              <div className="cg-history-skeleton" aria-label="Loading conversations">
                <span />
                <span />
                <span />
              </div>
            ) : historyError ? (
              <div className="cg-history-error">
                <p>{historyError}</p>
                {onRefreshConversations && (
                  <button type="button" onClick={onRefreshConversations}>
                    Retry
                  </button>
                )}
              </div>
            ) : conversations.length === 0 ? (
              <div className="cg-history-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <p>No conversations yet</p>
                <span>
                  {user
                    ? 'Your chats will be saved to your account.'
                    : 'Sign in to sync chats across sessions.'}
                </span>
              </div>
            ) : (
              <>
                {renderGroup('Today', today)}
                {renderGroup('Earlier', earlier)}
              </>
            )}
          </nav>

          <div className="cg-sidebar__footer">
            {user ? (
              <div className="cg-account-card">
                <div className="cg-account-avatar" aria-hidden="true">
                  {(user.name || user.email || 'U').slice(0, 1).toUpperCase()}
                </div>
                <div className="cg-account-meta">
                  <span className="cg-account-name" title={user.name}>{user.name}</span>
                  <span className="cg-account-email" title={user.email}>{user.email}</span>
                </div>
                <button
                  type="button"
                  className="cg-icon-btn cg-logout-btn"
                  onClick={onLogout}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            ) : (
              onOpenAuth && (
                <button
                  type="button"
                  className="cg-signin-sidebar-btn"
                  onClick={() => {
                    onOpenAuth();
                    onCloseMobile?.();
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <polyline points="10 17 15 12 10 7" />
                    <line x1="15" y1="12" x2="3" y2="12" />
                  </svg>
                  <span>Sign in to save history</span>
                </button>
              )
            )}

            <button
              type="button"
              className="cg-settings-btn"
              onClick={() => {
                onOpenSettings();
                onCloseMobile?.();
              }}
            >
              <div className="cg-settings-btn__left">
                <div className="cg-settings-btn__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </div>
                <div className="cg-settings-btn__meta">
                  <span className="cg-settings-btn__title">Settings</span>
                  <span className="cg-settings-btn__sub">
                    <span className={`cg-dot-status ${isHealthy ? 'is-online' : 'is-warn'}`} />
                    {!backendReachable
                      ? 'Backend offline'
                      : !geminiConfigured
                        ? 'Setup needed'
                        : user
                          ? 'Cloud synced'
                          : 'AI ready'}
                  </span>
                </div>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="cg-chevron" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
