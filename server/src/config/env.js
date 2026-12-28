import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(serverRoot, '.env') });

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseOrigins(rawOrigins) {
  const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  if (!rawOrigins || !rawOrigins.trim()) {
    return defaultOrigins;
  }
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const rawApiKey = (process.env.GEMINI_API_KEY || '').trim();
const isPlaceholderKey =
  !rawApiKey ||
  rawApiKey.toLowerCase().includes('your_gemini_api_key') ||
  rawApiKey.toLowerCase() === 'changeme';

const rawJwtSecret = (process.env.JWT_SECRET || '').trim();
const isPlaceholderJwt =
  !rawJwtSecret ||
  rawJwtSecret.toLowerCase().includes('your_jwt_secret') ||
  rawJwtSecret.toLowerCase() === 'changeme';

const nodeEnv = process.env.NODE_ENV || 'development';
const mongoUri = (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_chatbot').trim();

export const env = {
  nodeEnv,
  port: parsePositiveInt(process.env.PORT, 5000),
  geminiApiKey: isPlaceholderKey ? '' : rawApiKey,
  isGeminiConfigured: !isPlaceholderKey,
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  geminiTimeoutMs: parsePositiveInt(process.env.GEMINI_TIMEOUT_MS, 25000),
  mongoUri,
  jwtSecret: isPlaceholderJwt ? '' : rawJwtSecret,
  isJwtConfigured: !isPlaceholderJwt,
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '7d').trim(),
  authCookieName: 'portfolio_ai_token',
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60000),
  rateLimitMax: parsePositiveInt(process.env.RATE_LIMIT_MAX, 20),
  portfolioDataPath: path.join(serverRoot, 'data', 'portfolioData.json'),
};
