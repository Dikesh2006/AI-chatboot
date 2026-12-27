<div align="center">

<img src="./assets/hero-banner.svg" alt="AI Personal Assistant Banner" width="100%" />

<br />

<p>
  <strong>A sleek, general-purpose AI Personal Assistant &amp; drop-in developer portfolio chatbot</strong><br />
  Built with <b>React 18</b>, <b>Node.js + Express</b>, and Google's official <b><code>@google/genai</code></b> SDK.
</p>

<p>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18.3-0b1224?style=for-the-badge&logo=react&logoColor=38bdf8" alt="React 18" /></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-6.2-0b1224?style=for-the-badge&logo=vite&logoColor=a78bfa" alt="Vite 6" /></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22+-0b1224?style=for-the-badge&logo=nodedotjs&logoColor=10b981" alt="Node.js" /></a>
  <a href="https://expressjs.com/"><img src="https://img.shields.io/badge/Express-4.21-0b1224?style=for-the-badge&logo=express&logoColor=e2e8f0" alt="Express" /></a>
  <a href="https://ai.google.dev/"><img src="https://img.shields.io/badge/Gemini_API-@google/genai-0b1224?style=for-the-badge&logo=googlegemini&logoColor=60a5fa" alt="Google Gemini API" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Tests-8%20Passing-10b981?style=flat-square&logo=checkmarx&logoColor=white" alt="Tests Passing" />
  <img src="https://img.shields.io/badge/Theme-Obsidian%20Dark-0f172a?style=flat-square" alt="Dark Theme" />
  <img src="https://img.shields.io/badge/Languages-English%20%7C%20Hinglish-38bdf8?style=flat-square" alt="English and Hinglish" />
  <img src="https://img.shields.io/badge/API%20Key-Server--Side%20Only-f59e0b?style=flat-square&logo=shield&logoColor=white" alt="Secure API Key" />
</p>

<p>
  <a href="#-key-features">Features</a> &nbsp;·&nbsp;
  <a href="#-screenshots">Screenshots</a> &nbsp;·&nbsp;
  <a href="#-architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#-getting-started">Setup</a> &nbsp;·&nbsp;
  <a href="#-api-reference">API</a> &nbsp;·&nbsp;
  <a href="#-drop-in-portfolio-widget">Widget Integration</a>
</p>

</div>

<img src="./assets/section-divider.svg" alt="" width="100%" />

## ✦ Overview

This project combines a **ChatGPT-inspired full-screen dark AI workspace** with a **reusable floating `<PortfolioChatbot />` React widget**, backed by a secure Express API powered by Google Gemini (`gemini-3.5-flash-lite` by default).

Unlike rigid portfolio-only FAQ bots, it works as an everyday **AI Personal Assistant** — answering questions on **Java, JavaScript, React, MERN, DSA, SQL, Cryptography, RGPV exam prep**, and general topics in **English or Hinglish** — while keeping your `portfolioData.json` loaded as extra reference context whenever someone asks about you.

> **Security first:** Your `GEMINI_API_KEY` stays strictly in `server/.env`. The React frontend communicates only with your Express backend and never touches API credentials.

<img src="./assets/section-divider.svg" alt="" width="100%" />

## ⚡ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>💬 ChatGPT-Style Dark Workspace</h3>
      <ul>
        <li>Clean obsidian &amp; charcoal UI with subtle radial gradients</li>
        <li>Centered welcome screen with quick starter prompt cards</li>
        <li>Collapsible sidebar with <b>New chat</b> (<code>Ctrl+K</code>) &amp; grouped history (<b>Today / Earlier</b>)</li>
        <li>Auto-migrates legacy single-thread history in <code>localStorage</code></li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🧠 General AI + Portfolio Knowledge</h3>
      <ul>
        <li>Answers coding, CS, DSA, Cryptography &amp; <b>RGPV exam</b> questions</li>
        <li>Automatic <b>English &amp; Hinglish</b> response matching</li>
        <li>Java code examples with explanations &amp; step-by-step dry runs</li>
        <li>Uses <code>server/data/portfolioData.json</code> as extra context without blocking general queries</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎨 Rich Markdown &amp; UX Polish</h3>
      <ul>
        <li>XSS-safe Markdown renderer (zero <code>dangerouslySetInnerHTML</code>)</li>
        <li>Custom syntax-highlighted code blocks (JS/TS, Java, Python, JSON, HTML/CSS, Shell) with <b>Copy code</b> button</li>
        <li>Adaptive typewriter animation (skippable) &amp; thinking indicator</li>
        <li>Client-side text/code file attachment chip (up to 512 KB)</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Production-Ready Backend &amp; Widget</h3>
      <ul>
        <li>Official <code>@google/genai</code> SDK with configurable model &amp; timeout</li>
        <li><code>helmet</code> headers, CORS allowlist, <code>express-rate-limit</code> &amp; 32 KB JSON limit</li>
        <li>Input validation &amp; alternating <code>user</code>/<code>model</code> history sanitization</li>
        <li>Reusable <code>&lt;PortfolioChatbot /&gt;</code> floating widget + themeable <code>--pcb-*</code> CSS variables</li>
      </ul>
    </td>
  </tr>
</table>

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🧰 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | ![React](https://img.shields.io/badge/React_18-0b1224?style=flat-square&logo=react&logoColor=38bdf8) ![Vite](https://img.shields.io/badge/Vite_6-0b1224?style=flat-square&logo=vite&logoColor=a78bfa) ![CSS3](https://img.shields.io/badge/CSS3_Custom_Properties-0b1224?style=flat-square&logo=css3&logoColor=60a5fa) ![Google Fonts](https://img.shields.io/badge/Inter_%26_JetBrains_Mono-0b1224?style=flat-square&logo=googlefonts&logoColor=cbd5e1) |
| **Backend** | ![Node.js](https://img.shields.io/badge/Node.js_(ESM)-0b1224?style=flat-square&logo=nodedotjs&logoColor=10b981) ![Express](https://img.shields.io/badge/Express_4-0b1224?style=flat-square&logo=express&logoColor=e2e8f0) ![dotenv](https://img.shields.io/badge/dotenv-0b1224?style=flat-square&logo=dotenv&logoColor=facc15) |
| **AI & SDK** | ![Gemini](https://img.shields.io/badge/Google_Gemini_API-0b1224?style=flat-square&logo=googlegemini&logoColor=60a5fa) ![SDK](https://img.shields.io/badge/@google/genai-0b1224?style=flat-square&logo=google&logoColor=38bdf8) |
| **Security & Middleware** | ![Helmet](https://img.shields.io/badge/Helmet-0b1224?style=flat-square&logo=shield&logoColor=10b981) ![CORS](https://img.shields.io/badge/CORS_Allowlist-0b1224?style=flat-square) ![Rate Limit](https://img.shields.io/badge/express--rate--limit-0b1224?style=flat-square) |
| **Testing** | ![Node Test](https://img.shields.io/badge/node:--test_(Built--in)-0b1224?style=flat-square&logo=node.js&logoColor=10b981) |

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 📸 Screenshots

> Replace the placeholders below with real captures inside `assets/screenshots/` once you're ready to showcase them on GitHub.

| Welcome Screen (Desktop) | Active Chat &amp; Syntax Highlighting |
| :---: | :---: |
| ![Welcome screen placeholder](https://placehold.co/640x360/0b1120/94a3b8?text=Welcome+Screen+%28Desktop%29) | ![Chat view placeholder](https://placehold.co/640x360/0b1120/38bdf8?text=Chat+%26+Code+Blocks) |

| Settings Modal &amp; Themes | Mobile Responsive Drawer |
| :---: | :---: |
| ![Settings modal placeholder](https://placehold.co/640x360/0b1120/10b981?text=Settings+%26+Accent+Themes) | ![Mobile drawer placeholder](https://placehold.co/640x360/0b1120/a78bfa?text=Mobile+Responsive+UI) |

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🏗 Architecture

```mermaid
flowchart LR
    A["React Client\n(Workspace / Floating Widget)"] -->|"POST /api/chat\nGET /api/chat/config"| B["Express API\n(helmet · cors · rate-limit)"]
    B --> C["validateChatInput\n(sanitize & alternate turns)"]
    C --> D["promptBuilder\n(system prompt + portfolioData.json)"]
    D --> E["geminiService\n(@google/genai SDK + timeout)"]
    E --> F["Google Gemini API\n(gemini-3.5-flash-lite)"]
```

### Folder Structure

```text
Ai-studio/
├── assets/
│   ├── hero-banner.svg                 # Animated dark-navy README hero banner
│   └── section-divider.svg             # Animated section separator
├── client/
│   ├── .env.example                    # Optional VITE_API_BASE_URL for production
│   ├── index.html                      # Loads Inter & JetBrains Mono fonts
│   ├── vite.config.js                  # Dev proxy (/api -> http://localhost:5000)
│   └── src/
│       ├── App.jsx / App.css           # ChatGPT-inspired full-screen workspace
│       └── components/PortfolioChatbot/
│           ├── PortfolioChatbot.jsx    # Reusable floating launcher & chat window
│           ├── PortfolioChatbot.css    # Scoped --pcb-* dark theme & responsive CSS
│           ├── ChatSidebar.jsx         # New Chat, History (Today/Earlier), Settings trigger
│           ├── ChatSettingsModal.jsx   # Theme switcher, toggles & history reset
│           ├── ChatInput.jsx           # Rounded composer with file attachment chip
│           ├── ChatMessage.jsx         # Safe Markdown renderer & copy button
│           ├── CodeBlock.jsx           # Syntax highlighting & copy code button
│           ├── ChatHeader.jsx          # Widget header & inline clear confirmation
│           ├── SuggestedPrompts.jsx    # Starter prompt chips
│           ├── TypingIndicator.jsx     # Animated thinking indicator
│           ├── useChat.js              # Multi-thread state, persistence & typewriter
│           ├── chatApi.js              # Fetch wrapper for backend endpoints
│           └── index.js                # Barrel exports
├── server/
│   ├── .env.example                    # Backend environment template
│   ├── data/
│   │   └── portfolioData.json          # Personal bio, skills, projects & contact context
│   ├── src/
│   │   ├── index.js / app.js           # Express bootstrap & middleware stack
│   │   ├── config/env.js               # Env parsing & API key detection
│   │   ├── routes/chatRoutes.js        # /api/health, /api/chat/config, /api/chat
│   │   ├── services/geminiService.js   # @google/genai client, timeout & error mapping
│   │   ├── services/promptBuilder.js   # General assistant prompt + portfolio context
│   │   ├── middleware/
│   │   │   ├── rateLimiter.js          # Per-IP chat rate limiting
│   │   │   └── errorHandler.js         # Clean JSON error responses
│   │   └── utils/validateChatInput.js  # Payload & history alternation validation
│   └── test/
│       └── chat.test.js                # 8 unit & integration tests (node:test)
└── package.json                        # Root convenience scripts
```

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🚀 Getting Started

### Prerequisites
- **Node.js** `v18+` (`v22+` recommended — required for `--watch` and built-in `node:test`)
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Install Dependencies
```powershell
npm run install:all
```

### 2. Configure Environment Variables
Copy the backend environment template and add your API key:
```powershell
Copy-Item server/.env.example server/.env
```

`server/.env` (based on [server/.env.example](./server/.env.example)):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | *(required)* | Your Google AI Studio key (never exposed to frontend) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Fast, low-latency model (`gemini-flash-lite-latest`, `gemini-3.8-flash`, etc.) |
| `PORT` | `5000` | Express server port |
| `CLIENT_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated CORS allowlist |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate-limit window in milliseconds |
| `RATE_LIMIT_MAX` | `20` | Max `/api/chat` requests per IP per window |
| `GEMINI_TIMEOUT_MS` | `25000` | Upstream Gemini request timeout (ms) |

*(Optional)* If deploying frontend and backend on separate origins, copy `client/.env.example` to `client/.env` and set `VITE_API_BASE_URL`.

### 3. Add Your Portfolio Details
Edit [`server/data/portfolioData.json`](./server/data/portfolioData.json) to replace the bracketed placeholders with your name, education, projects, GitHub links, career interests, and contact details.

### 4. Run Locally
Open two terminals from the project root:

```powershell
# Terminal 1 — Express backend (http://localhost:5000)
npm run dev:server

# Terminal 2 — React frontend (http://localhost:5173)
npm run dev:client
```

### Available Root Scripts

| Command | Action |
| :--- | :--- |
| `npm run install:all` | Install dependencies for both `server/` and `client/` |
| `npm run dev:server` | Start backend in watch mode (`node --watch src/index.js`) |
| `npm run start:server` | Start backend for production |
| `npm run dev:client` | Start Vite dev server with `/api` proxy |
| `npm run build:client` | Build production frontend bundle (`client/dist/`) |
| `npm run test:server` | Run backend unit & integration test suite (`node --test`) |

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🔌 API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status, configured model, and `geminiConfigured` boolean |
| `GET` | `/api/chat/config` | Returns safe public metadata (`assistantName`, `welcomeMessage`, `suggestedPrompts`, `geminiConfigured`) |
| `POST` | `/api/chat` | Sends a prompt + optional conversation history to Gemini and returns a reply |

### Example Request (`POST /api/chat`)
```json
{
  "message": "Write a Java method to check a palindrome with a dry run.",
  "history": [
    { "role": "user", "text": "Hi!" },
    { "role": "model", "text": "Hello! How can I help you today?" }
  ]
}
```

### Example Response (`200 OK`)
```json
{
  "reply": "Here is a beginner-friendly Java palindrome check with a dry run...",
  "model": "gemini-3.5-flash-lite",
  "timestamp": "2026-12-27T10:15:00.000Z"
}
```

### Error Handling

| Status | Code | Meaning |
| :--- | :--- | :--- |
| `400` | `EMPTY_MESSAGE` / `MESSAGE_TOO_LONG` / `INVALID_JSON` | Invalid request payload or message over 1,000 characters |
| `429` | `RATE_LIMITED` / `GEMINI_RATE_LIMITED` | Express or Gemini API rate limit reached |
| `502` | `GEMINI_AUTH_ERROR` / `GEMINI_MODEL_NOT_FOUND` / `GEMINI_UPSTREAM_ERROR` | Invalid key, unknown model, or upstream error |
| `503` | `GEMINI_NOT_CONFIGURED` | Missing or placeholder `GEMINI_API_KEY` in `server/.env` |
| `504` | `UPSTREAM_TIMEOUT` | Gemini request exceeded `GEMINI_TIMEOUT_MS` |

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🧩 Drop-In Portfolio Widget

The floating `<PortfolioChatbot />` widget remains fully intact and can be dropped into any existing React portfolio:

1. Copy `client/src/components/PortfolioChatbot/` into your portfolio's `src/components/` folder.
2. Mount it once near the root of your app:
   ```jsx
   import { PortfolioChatbot } from './components/PortfolioChatbot';

   export default function App() {
     return (
       <>
         {/* Your existing portfolio sections */}
         <PortfolioChatbot apiBaseUrl="https://your-api-domain.com" />
       </>
     );
   }
   ```
3. Customize colors or typography by overriding any `--pcb-*` variable:
   ```css
   :root {
     --pcb-accent: #10a37f;
     --pcb-accent-secondary: #19c37d;
     --pcb-bg-window: rgba(11, 11, 16, 0.96);
     --pcb-font-sans: 'Inter', sans-serif;
   }
   ```

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🗺 Future Improvements

- [ ] Real-time **SSE token streaming** from Gemini (`generateContentStream`)
- [ ] **Markdown table & math (LaTeX)** rendering inside `ChatMessage.jsx` for comparison tables & DSA formulas
- [ ] Conversation **search, rename & export** (Markdown / PDF)
- [ ] Automatic **retry with backoff** for transient upstream `503` responses
- [ ] Optional **voice input** using the browser Web Speech API

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🤝 Contributing

Contributions, bug reports, and UI polish ideas are welcome:

1. Fork the repository and create a feature branch: `git checkout -b feat/your-feature`
2. Make your changes and run verification:
   ```powershell
   npm run test:server
   npm run build:client
   ```
3. Commit with a clear message and open a Pull Request describing what changed and why.

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 👤 Developer Profile

Replace the placeholders below with your real details:

- **Name:** `[Your Full Name]`
- **Role:** Full-Stack Developer (Java · JavaScript · React · Node.js · Express · MongoDB)
- **GitHub:** `https://github.com/[your-github-username]`
- **LinkedIn:** `https://linkedin.com/in/[your-linkedin-handle]`
- **Email:** `[you@example.com]`

<div align="center">
  <br />
  <img src="./assets/section-divider.svg" alt="" width="100%" />
  <sub>Built with clean architecture, dark aesthetics, and zero exposed secrets.</sub>
</div>
