import { env } from './config/env.js';
import { createApp } from './app.js';
import { loadPortfolioData } from './services/promptBuilder.js';

const portfolioData = loadPortfolioData(env.portfolioDataPath);
const app = createApp({ config: env, portfolioData });

const server = app.listen(env.port, () => {
  console.log(`\nPortfolio AI Chatbot backend running on http://localhost:${env.port}`);
  console.log(`Health check: http://localhost:${env.port}/api/health`);
  console.log(`Model: ${env.geminiModel}`);
  if (!env.isGeminiConfigured) {
    console.warn(
      'WARNING: GEMINI_API_KEY is not configured yet. Copy server/.env.example to server/.env and add your Google AI Studio API key.'
    );
  }
  console.log('');
});

function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
