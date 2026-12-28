import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { loadPortfolioData } from './services/promptBuilder.js';

const portfolioData = loadPortfolioData(env.portfolioDataPath);
const app = createApp({ config: env, portfolioData });

let server;

async function startServer() {
  try {
    await connectDB(env.mongoUri);
    console.log('MongoDB connected successfully.');
  } catch (err) {
    console.error('WARNING: Could not connect to MongoDB:', err.message);
    console.error('Check MONGODB_URI in server/.env and ensure MongoDB is running.');
  }

  server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`\nAI Chatbot backend running on http://localhost:${env.port}`);
    console.log(`Health check: http://localhost:${env.port}/api/health`);
    console.log(`Environment: ${env.nodeEnv}`);
    console.log(`Model: ${env.geminiModel}`);
    if (!env.isGeminiConfigured) {
      console.warn(
        'WARNING: GEMINI_API_KEY is not configured yet. Add your API key in server/.env.'
      );
    }
    if (!env.isJwtConfigured) {
      console.warn(
        'WARNING: JWT_SECRET is not configured yet. Add JWT_SECRET in server/.env to enable authentication.'
      );
    }
    if (env.nodeEnv === 'production' && env.mongoUri.includes('127.0.0.1')) {
      console.warn(
        'WARNING: MONGODB_URI points to localhost in production. Set your MongoDB Atlas URI.'
      );
    }
    console.log('');
  });
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
