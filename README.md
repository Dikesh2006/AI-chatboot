# Portfolio AI Chatbot (React + Express + Gemini API)

A sleek, drop-in AI assistant widget built for developer portfolios using **React**, **Node.js + Express**, and Google's official **`@google/genai`** SDK.

Because the workspace started empty, this project provides:
1. A self-contained, reusable React widget (`client/src/components/PortfolioChatbot/`).
2. A secure Express backend (`server/`) that stores your `GEMINI_API_KEY` safely in `.env` and grounds responses in `server/data/portfolioData.json`.
3. A minimal dark-theme preview sandbox (`client/src/App.jsx`) to test and theme the widget before dropping it into your existing portfolio.

---

## Quick Start

### 1. Install dependencies
```powershell
npm run install:all
```

### 2. Configure your Gemini API key
Copy the example environment file and add your key from [Google AI Studio](https://aistudio.google.com/apikey):
```powershell
Copy-Item server/.env.example server/.env
```
Edit `server/.env`:
```env
GEMINI_API_KEY=your_actual_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5000
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

### 3. Add your real portfolio data
Update `server/data/portfolioData.json` with your:
- Name, headline, location, bio, availability
- Education details
- Technical skills (pre-populated with Java, JavaScript, React, Node.js, Express, MongoDB)
- Projects & GitHub repositories
- Work / internship interests
- Contact links (email, LinkedIn, GitHub)

### 4. Run backend & preview frontend
Open two terminals:
```powershell
# Terminal 1 — Express backend (http://localhost:5000)
npm run dev:server

# Terminal 2 — React preview (http://localhost:5173)
npm run dev:client
```

---

## Dropping Into Your Existing React Portfolio

1. Copy `client/src/components/PortfolioChatbot/` into your portfolio's `src/components/` directory.
2. Mount it once at the bottom of your `App.jsx` (no changes needed to your existing sections):
   ```jsx
   import { PortfolioChatbot } from './components/PortfolioChatbot';

   function App() {
     return (
       <>
         {/* Your existing portfolio sections */}
         <PortfolioChatbot apiBaseUrl="http://localhost:5000" />
       </>
     );
   }
   ```
3. In production, deploy `server/` (e.g. Render, Railway, Fly.io), set `GEMINI_API_KEY` and `CLIENT_ORIGIN` in the host's environment variables, and pass your deployed backend URL as `apiBaseUrl` (or `VITE_API_BASE_URL`).

### Matching Your Portfolio's Theme
Override any `--pcb-*` custom property in your portfolio CSS:
```css
:root {
  --pcb-accent: #6366f1;
  --pcb-accent-secondary: #8b5cf6;
  --pcb-bg-window: rgba(11, 11, 16, 0.96);
  --pcb-font-sans: 'Inter', sans-serif;
}
```

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server & Gemini API key configuration status |
| `GET` | `/api/chat/config` | Safe public metadata (assistant name, welcome message, starter prompts) |
| `POST` | `/api/chat` | Sends `{ message, history }` to Gemini and returns `{ reply, model, timestamp }` |

---

## Verification

```powershell
# Run backend unit & integration tests (uses Node's built-in test runner)
npm run test:server

# Build frontend production bundle
npm run build:client
```
