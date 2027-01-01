import React, { useMemo, useState } from 'react';

const JS_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'default', 'delete', 'do', 'else', 'export', 'extends', 'false', 'finally',
  'for', 'from', 'function', 'if', 'import', 'in', 'instanceof', 'let', 'new',
  'null', 'of', 'return', 'static', 'super', 'switch', 'this', 'throw', 'true',
  'try', 'typeof', 'undefined', 'var', 'void', 'while', 'yield',
]);



const JAVA_KEYWORDS = new Set([
  'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class',
  'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'false',
  'final', 'finally', 'float', 'for', 'if', 'implements', 'import', 'instanceof',
  'int', 'interface', 'long', 'new', 'null', 'package', 'private', 'protected',
  'public', 'return', 'short', 'static', 'super', 'switch', 'this', 'throw',
  'throws', 'true', 'try', 'void', 'while', 'String', 'List', 'Map', 'Set',
  'Integer', 'Boolean', 'Object', 'Override',
]);

const PY_KEYWORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
  'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass',
  'raise', 'return', 'True', 'try', 'while', 'with', 'yield', 'self',
]);

const SHELL_KEYWORDS = new Set([
  'npm', 'npx', 'node', 'git', 'cd', 'ls', 'dir', 'mkdir', 'cp', 'mv', 'rm',
  'echo', 'curl', 'Copy-Item', 'Get-ChildItem', 'export', 'set', 'sudo', 'pip',
  'python', 'java', 'javac',
]);

function getKeywords(lang) {
  const normalized = (lang || '').toLowerCase();
  if (normalized === 'java') return JAVA_KEYWORDS;
  if (normalized === 'python' || normalized === 'py') return PY_KEYWORDS;
  if (normalized === 'bash' || normalized === 'sh' || normalized === 'shell' || normalized === 'powershell' || normalized === 'ps1') {
    return SHELL_KEYWORDS;
  }
  return JS_KEYWORDS;
}

/**
 * Lightweight, XSS-safe tokenizer that returns React elements with semantic
 * token classes (no dangerouslySetInnerHTML, zero extra dependencies).
 */
function highlightLine(line, lang, lineIdx) {
  const normalized = (lang || '').toLowerCase();
  const isHashCommentLang = ['python', 'py', 'bash', 'sh', 'shell', 'powershell', 'ps1', 'yaml', 'yml', 'env'].includes(normalized);
  const keywords = getKeywords(normalized);

  const tokens = [];
  let i = 0;

  const pushText = (text, cls = null) => {
    if (!text) return;
    const key = `${lineIdx}-${i}-${tokens.length}`;
    if (cls) {
      tokens.push(
        <span key={key} className={`pcb-tok-${cls}`}>
          {text}
        </span>
      );
    } else {
      tokens.push(<React.Fragment key={key}>{text}</React.Fragment>);
    }
  };

  while (i < line.length) {
    const rest = line.slice(i);

    // Line comments
    if (rest.startsWith('//') || (isHashCommentLang && rest.startsWith('#') && !rest.startsWith('#!'))) {
      pushText(rest, 'comment');
      break;
    }

    // Block comment inline segment
    if (rest.startsWith('/*')) {
      const endIdx = rest.indexOf('*/');
      if (endIdx !== -1) {
        pushText(rest.slice(0, endIdx + 2), 'comment');
        i += endIdx + 2;
        continue;
      }
      pushText(rest, 'comment');
      break;
    }

    // Strings: double, single, backtick
    const ch = line[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j += 1;
          break;
        }
        j += 1;
      }
      pushText(line.slice(i, j), 'string');
      i = j;
      continue;
    }

    // JSON / object property highlight ("key": handled via string above) or CSS/HTML tags
    if (ch === '<' && (normalized === 'html' || normalized === 'xml' || normalized === 'jsx' || normalized === 'tsx')) {
      const tagMatch = rest.match(/^<\/?[A-Za-z][A-Za-z0-9.-]*/);
      if (tagMatch) {
        pushText(tagMatch[0], 'tag');
        i += tagMatch[0].length;
        continue;
      }
    }

    // Annotations / decorators
    if (ch === '@' && (normalized === 'java' || normalized === 'python' || normalized === 'py' || normalized === 'ts' || normalized === 'typescript')) {
      const annoMatch = rest.match(/^@[A-Za-z_][A-Za-z0-9_]*/);
      if (annoMatch) {
        pushText(annoMatch[0], 'fn');
        i += annoMatch[0].length;
        continue;
      }
    }

    // Numbers
    const numMatch = rest.match(/^\b\d+(?:\.\d+)?\b/);
    if (numMatch && (i === 0 || !/[A-Za-z0-9_$]/.test(line[i - 1]))) {
      pushText(numMatch[0], 'number');
      i += numMatch[0].length;
      continue;
    }

    // Identifiers, keywords, and function calls
    const wordMatch = rest.match(/^[A-Za-z_$][A-Za-z0-9_$-]*/);
    if (wordMatch) {
      const word = wordMatch[0];
      const nextChar = line[i + word.length];
      if (keywords.has(word)) {
        pushText(word, 'keyword');
      } else if (nextChar === '(') {
        pushText(word, 'fn');
      } else if (normalized === 'json' && line.slice(i + word.length).trimStart().startsWith(':')) {
        pushText(word, 'prop');
      } else {
        pushText(word);
      }
      i += word.length;
      continue;
    }

    // Punctuation / operators
    if ('{}[]()=+-*/%!<>&|?:;,.'.includes(ch)) {
      pushText(ch, 'punct');
      i += 1;
      continue;
    }

    pushText(ch);
    i += 1;
  }

  return tokens;
}

export function CodeBlock({ code = '', language = '' }) {
  const [copied, setCopied] = useState(false);

  const displayLang = language ? language.toLowerCase() : 'code';
  const lines = useMemo(() => code.replace(/\n$/, '').split(/\r?\n/), [code]);

  const handleCopy = async () => {
    if (!navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(code.replace(/\n$/, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  return (
    <div className="pcb-codeblock">
      <div className="pcb-codeblock__header">
        <span className="pcb-codeblock__lang">{displayLang}</span>
        <button
          type="button"
          className={`pcb-codeblock__copy ${copied ? 'is-copied' : ''}`}
          onClick={handleCopy}
          aria-label={copied ? 'Code copied' : 'Copy code'}
        >
          {copied ? (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
              <span>Copied!</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="pcb-codeblock__pre">
        <code>
          {lines.map((line, idx) => (
            <span key={idx} className="pcb-codeblock__line">
              {line.length > 0 ? highlightLine(line, displayLang, idx) : ' '}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
