<div align="center">

<img src="./assets/hero-banner.svg" alt="AI Chatbot Banner" width="100%" />

<br />

<p>
  <strong>AI Chatbot — A modern, full-stack intelligent assistant with persistent user-wise chat history</strong><br />
  Built with <b>React 18</b>, <b>Node.js + Express</b>, <b>MongoDB</b>, and JWT authentication.
</p>

<p>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18.3-0b1224?style=for-the-badge&logo=react&logoColor=38bdf8" alt="React 18" /></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-6.2-0b1224?style=for-the-badge&logo=vite&logoColor=a78bfa" alt="Vite 6" /></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22+-0b1224?style=for-the-badge&logo=nodedotjs&logoColor=10b981" alt="Node.js" /></a>
  <a href="https://expressjs.com/"><img src="https://img.shields.io/badge/Express-4.21-0b1224?style=for-the-badge&logo=express&logoColor=e2e8f0" alt="Express" /></a>
  <a href="https://www.mongodb.com/"><img src="https://img.shields.io/badge/MongoDB-Mongoose-0b1224?style=for-the-badge&logo=mongodb&logoColor=10b981" alt="MongoDB" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Tests-10%20Passing-10b981?style=flat-square&logo=checkmarx&logoColor=white" alt="Tests Passing" />
  <img src="https://img.shields.io/badge/Theme-Obsidian%20Dark-0f172a?style=flat-square" alt="Dark Theme" />
  <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20HttpOnly-38bdf8?style=flat-square" alt="JWT Authentication" />
  <img src="https://img.shields.io/badge/Languages-English%20%7C%20Hinglish-60a5fa?style=flat-square" alt="English and Hinglish" />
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

**AI Chatbot** is a modern, ChatGPT-inspired full-stack web application paired with a **reusable floating `<PortfolioChatbot />` React widget**.

It answers general-purpose questions — **Java, JavaScript, React, MERN, DSA, SQL, Cryptography, RGPV exam prep**, and everyday topics in **English or Hinglish** — while keeping optional portfolio knowledge loaded from `server/data/portfolioData.json`. Signed-in users get **permanent, user-isolated MongoDB chat history** that persists across browser refreshes and logouts.

> **Security first:** Database credentials, `JWT_SECRET`, and AI API keys stay strictly inside `server/.env`. The frontend communicates only with the Express API and never touches secrets.

<img src="./assets/section-divider.svg" alt="" width="100%" />

## ⚡ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>💬 Modern Dark Workspace</h3>
      <ul>
        <li>Clean obsidian &amp; charcoal UI with subtle radial gradients</li>
        <li>Centered welcome screen with quick starter prompt cards</li>
        <li>Collapsible sidebar with <b>New chat</b> (<code>Ctrl+K</code>) &amp; grouped history (<b>Today / Earlier</b>)</li>
        <li>Inline <b>Rename Chat</b>, <b>Delete Chat</b>, loading skeletons &amp; error retry</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🔐 Auth &amp; User-Wise MongoDB History</h3>
      <ul>
        <li>Register, login, logout &amp; session check via JWT (<code>HttpOnly</code> cookie + Bearer support)</li>
        <li><code>User</code>, <code>Conversation</code> &amp; <code>Message</code> Mongoose models with singleton DB connection</li>
        <li>Auto-generated titles &amp; automatic saving of every user/AI turn</li>
        <li>Strict per-user isolation (<code>userId</code> scoping) — persists across logout &amp; refresh</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎨 Rich Markdown &amp; UX Polish</h3>
      <ul>
        <li>XSS-safe Markdown renderer (zero <code>dangerouslySetInnerHTML</code>)</li>
        <li>Syntax-highlighted code blocks (JS/TS, Java, Python, JSON, HTML/CSS, Shell) with <b>Copy code</b></li>
        <li>Adaptive typewriter animation (skippable) &amp; thinking indicator</li>
        <li>Client-side text/code file attachment chip (up to 512 KB)</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🧠 Versatile Assistant &amp; Widget</h3>
      <ul>
        <li>Answers coding, CS, DSA, Cryptography &amp; <b>RGPV exam</b> questions</li>
        <li>Automatic <b>English &amp; Hinglish</b> language matching</li>
        <li>Java code examples with explanations &amp; step-by-step dry runs</li>
        <li><code>helmet</code>, CORS allowlist, rate limiting &amp; reusable floating widget</li>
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
| **Database & Auth** | ![MongoDB](https://img.shields.io/badge/MongoDB-0b1224?style=flat-square&logo=mongodb&logoColor=10b981) ![Mongoose](https://img.shields.io/badge/Mongoose-0b1224?style=flat-square&logo=mongoose&logoColor=ef4444) ![JWT](https://img.shields.io/badge/JWT-0b1224?style=flat-square&logo=jsonwebtokens&logoColor=38bdf8) ![bcryptjs](https://img.shields.io/badge/bcryptjs-0b1224?style=flat-square) |
| **AI SDK** | ![SDK](https://img.shields.io/badge/@google/genai-0b1224?style=flat-square&logo=google&logoColor=38bdf8) |
| **Security** | ![Helmet](https://img.shields.io/badge/Helmet-0b1224?style=flat-square&logo=shield&logoColor=10b981) ![CORS](https://img.shields.io/badge/CORS_Credentials-0b1224?style=flat-square) ![Rate Limit](https://img.shields.io/badge/express--rate--limit-0b1224?style=flat-square) |
| **Testing** | ![Node Test](https://img.shields.io/badge/node:--test_(Built--in)-0b1224?style=flat-square&logo=node.js&logoColor=10b981) |

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 📸 Screenshots

> Replace the placeholders below with real captures inside `assets/screenshots/` once you're ready to showcase them on GitHub.

| Welcome Screen (Desktop) | Active Chat &amp; Syntax Highlighting |
| :---: | :---: |
| ![Welcome screen placeholder](https://placehold.co/640x360/0b1120/94a3b8?text=AI+Chatbot+-+Welcome+Screen) | ![Chat view placeholder](https://placehold.co/640x360/0b1120/38bdf8?text=AI+Chatbot+-+Code+Blocks) |

| Sign In &amp; Settings Modal | Mobile Responsive Drawer |
| :---: | :---: |
| ![Settings modal placeholder](https://placehold.co/640x360/0b1120/10b981?text=AI+Chatbot+-+Auth+%26+Settings) | ![Mobile drawer placeholder](https://placehold.co/640x360/0b1120/a78bfa?text=AI+Chatbot+-+Mobile+UI) |

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🏗 Architecture

```mermaid
flowchart LR
    A["React Client\n(AI Chatbot Workspace / Widget)"] -->|"Auth + Chat + CRUD\n(/api/*)"| B["Express API\n(helmet · cors · rate-limit · JWT)"]
    B --> C["MongoDB (Singleton)\nUser · Conversation · Message"]
    B --> D["promptBuilder\n(general prompt + portfolioData.json)"]
    D --> E["AI Provider Service\n(@google/genai SDK + timeout)"]
    E --> F["Configured AI API"]
```

### Folder Structure

```text
Ai-studio/
├── assets/
│   ├── hero-banner.svg                 # Animated dark-navy README hero banner
│   └── section-divider.svg             # Animated section separator
├── client/
│   ├── .env.example                    # Optional VITE_API_BASE_URL for production
│   ├── public/
│   │   └── favicon.svg                 # AI Chatbot custom SVG favicon
│   ├── index.html                      # SEO metadata, title & fonts
│   ├── vite.config.js                  # Dev proxy (/api -> http://localhost:5000)
│   └── src/
│       ├── App.jsx / App.css           # Full-screen dark AI Chatbot workspace
│       └── components/PortfolioChatbot/
│           ├── AuthModal.jsx           # Sign In / Create Account modal
│           ├── ChatSidebar.jsx         # New Chat, Rename, Delete, History, Account & Settings
│           ├── ChatSettingsModal.jsx   # Theme switcher, toggles & history reset
│           ├── ChatInput.jsx           # Rounded composer with file attachment chip
│           ├── ChatMessage.jsx         # Safe Markdown renderer & copy button
│           ├── CodeBlock.jsx           # Syntax highlighting & copy code button
│           ├── ChatHeader.jsx          # Floating widget header & clear confirmation
│           ├── PortfolioChatbot.jsx    # Reusable floating launcher & chat window
│           ├── PortfolioChatbot.css    # Scoped --pcb-* dark theme & responsive CSS
│           ├── SuggestedPrompts.jsx    # Starter prompt chips
│           ├── TypingIndicator.jsx     # Animated thinking indicator
│           ├── useChat.js              # Auth + MongoDB sync + guest localStorage fallback
│           ├── chatApi.js              # Fetch wrapper (credentials: include)
│           └── index.js                # Barrel exports
├── server/
│   ├── .env.example                    # Backend environment template
│   ├── data/
│   │   └── portfolioData.json          # Optional personal/portfolio reference context
│   ├── src/
│   │   ├── index.js / app.js           # Express bootstrap, DB connection & middleware
│   │   ├── config/
│   │   │   ├── db.js                   # Singleton Mongoose connection helper
│   │   │   └── env.js                  # Environment validation & config
│   │   ├── models/
│   │   │   ├── User.js                 # User schema (hashed password, unique email)
│   │   │   ├── Conversation.js         # Conversation schema (userId, auto title)
│   │   │   └── Message.js              # Message schema (conversationId, userId, role)
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js       # JWT requireAuth / optionalAuth + HttpOnly cookie
│   │   │   ├── rateLimiter.js          # Per-IP chat & auth rate limiters
│   │   │   └── errorHandler.js         # Clean JSON error handling
│   │   ├── routes/
│   │   │   ├── authRoutes.js           # /api/auth/* (register, login, logout, me)
│   │   │   ├── conversationRoutes.js   # /api/conversations/* (user-isolated CRUD)
│   │   │   └── chatRoutes.js           # /api/health, /api/chat/config, /api/chat
│   │   ├── services/
│   │   │   ├── geminiService.js        # @google/genai client, timeout & error mapping
│   │   │   └── promptBuilder.js        # General assistant prompt + optional portfolio data
│   │   └── utils/validateChatInput.js  # Payload & history alternation validation
│   └── test/
│       ├── chat.test.js                # Core chat API & validation tests
│       └── persistence.test.js         # MongoDB persistence, auth & isolation tests
└── package.json                        # Root convenience scripts
```

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🚀 Getting Started

### Prerequisites
- **Node.js** `v18+` (`v22+` recommended for `--watch` and built-in `node:test`)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI
- An API key configured in `server/.env`

### 1. Install Dependencies
```powershell
npm run install:all
```

### 2. Configure Environment Variables
Copy the backend environment template:
```powershell
Copy-Item server/.env.example server/.env
```

`server/.env` (based on [server/.env.example](./server/.env.example)):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | *(required)* | Server-side AI API key (never exposed to frontend) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Fast, low-latency model identifier |
| `PORT` | `5000` | Express server port |
| `CLIENT_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated CORS allowlist |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate-limit window in milliseconds |
| `RATE_LIMIT_MAX` | `20` | Max `/api/chat` requests per IP per window |
| `GEMINI_TIMEOUT_MS` | `25000` | Upstream AI request timeout (ms) |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/ai_chatbot` | MongoDB connection string |
| `JWT_SECRET` | *(required for auth)* | Strong random secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration window |

*(Optional)* For separate-origin deployments, copy `client/.env.example` to `client/.env` and set `VITE_API_BASE_URL`.

### 3. Run Locally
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
| `npm run test:server` | Run all 10 backend, auth & MongoDB isolation tests |

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🔌 API Reference

### Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Public | Create user account, set `HttpOnly` cookie & return `{ user, token }` |
| `POST` | `/api/auth/login` | Public | Authenticate user, set cookie & return `{ user, token }` |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Required | Return current authenticated user profile |

### Conversations (`/api/conversations` — strictly isolated per user)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/conversations` | List current user's conversations (newest activity first) |
| `POST` | `/api/conversations` | Create a new empty conversation |
| `GET` | `/api/conversations/:id` | Load conversation and its saved messages |
| `PATCH` | `/api/conversations/:id` | Rename a conversation |
| `DELETE` | `/api/conversations/:id` | Delete a conversation and cascade-delete its messages |
| `DELETE` | `/api/conversations` | Clear all conversations belonging to the current user |

### Chat & Health (`/api`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status, `dbConnected`, `geminiConfigured` & configured model |
| `GET` | `/api/chat/config` | Returns safe public UI config (`assistantName`, `welcomeMessage`, `suggestedPrompts`) |
| `POST` | `/api/chat` | Sends prompt; when signed in, auto-creates/updates conversation & persists turns in MongoDB |

### Example Request (`POST /api/chat`)
```json
{
  "conversationId": "optional-mongodb-object-id",
  "message": "Write a Java method to check a palindrome with a dry run."
}
```

### Example Response (`200 OK`)
```json
{
  "reply": "Here is a beginner-friendly Java palindrome check with a dry run...",
  "model": "gemini-3.5-flash-lite",
  "timestamp": "2026-12-28T08:00:00.000Z",
  "conversation": {
    "id": "...",
    "title": "Write a Java method to check a palindrome with a…"
  }
}
```

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🧩 Drop-In Portfolio Widget

The floating `<PortfolioChatbot />` widget can also be mounted inside any React application:

```jsx
import { PortfolioChatbot } from './components/PortfolioChatbot';

export default function App() {
  return (
    <>
      {/* Your existing application sections */}
      <PortfolioChatbot apiBaseUrl="https://your-api-domain.com" />
    </>
  );
}
```

Customize colors or typography by overriding any `--pcb-*` variable:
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

- [ ] Real-time **SSE token streaming**
- [ ] **Markdown table & math (LaTeX)** rendering inside `ChatMessage.jsx`
- [ ] Conversation **search & export** (Markdown / PDF)
- [ ] Automatic **retry with backoff** for transient upstream errors
- [ ] Optional **voice input** using the browser Web Speech API

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 🤝 Contributing

1. Fork the repository and create a feature branch: `git checkout -b feat/your-feature`
2. Verify your changes:
   ```powershell
   npm run test:server
   npm run build:client
   ```
3. Commit with a clear message and open a Pull Request.

<img src="./assets/section-divider.svg" alt="" width="100%" />

## 👤 Developer Profile

- **Name:** **Dikesh Choure**
- **Role:** Full-Stack Developer (Java · JavaScript · React · Node.js · Express · MongoDB)
- **GitHub:** [github.com/Dikesh2006](https://github.com/Dikesh2006)
- **LinkedIn:** [linkedin.com/in/dikesh-choure-242b21301](https://www.linkedin.com/in/dikesh-choure-242b21301/)
- **Email:** [Dikeshchoure@gmail.com](mailto:Dikeshchoure@gmail.com)

<div align="center">
  <br />
  <img src="./assets/section-divider.svg" alt="" width="100%" />
  <sub>AI Chatbot · Clean architecture, dark aesthetics, and zero exposed secrets.</sub>
</div>
