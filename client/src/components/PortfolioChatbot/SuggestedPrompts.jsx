import React from 'react';

export function SuggestedPrompts({ prompts = [], disabled = false, onSelect }) {
  if (!prompts.length) return null;

  return (
    <div className="pcb-prompts" role="group" aria-label="Suggested questions">
      <p className="pcb-prompts__label">Quick questions</p>
      <div className="pcb-prompts__list">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="pcb-prompt-chip"
            disabled={disabled}
            onClick={() => onSelect(prompt)}
          >
            <span>{prompt}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M13 6l6 6-6 6" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
