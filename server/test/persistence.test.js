import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { Message } from '../src/models/Message.js';
import { Conversation } from '../src/models/Conversation.js';

const TEST_DB_URI = `mongodb://127.0.0.1:27017/ai_chatbot_test_${process.pid}`;

const samplePortfolioData = {
  owner: { name: 'Test Dev', headline: 'Full-Stack Developer' },
  assistantConfig: { assistantName: 'Test AI', suggestedPrompts: ['Hello'] },
};

let server;
let baseUrl;
let lastCapturedContents = null;

function makeMockGemini() {
  return {
    models: {
      async generateContent(params) {
        lastCapturedContents = params.contents;
        const userText = params.contents[params.contents.length - 1]?.parts?.[0]?.text || '';
        return {
          text: `Echo (${params.contents.length} turns): ${userText}`,
        };
      },
    },
  };
}

before(async () => {
  const conn1 = await connectDB(TEST_DB_URI);
  const conn2 = await connectDB(TEST_DB_URI);
  assert.equal(conn1, conn2, 'connectDB must reuse the singleton connection');

  const app = createApp({
    config: {
      nodeEnv: 'test',
      port: 0,
      geminiApiKey: 'mock-key',
      isGeminiConfigured: true,
      geminiModel: 'gemini-3.5-flash-lite',
      geminiTimeoutMs: 5000,
      jwtSecret: 'test-jwt-secret-at-least-32-chars-long-for-unit-tests',
      jwtExpiresIn: '1h',
      authCookieName: 'portfolio_ai_token',
      clientOrigins: ['http://localhost:5173'],
      rateLimitWindowMs: 60000,
      rateLimitMax: 100,
    },
    portfolioData: samplePortfolioData,
    geminiClient: makeMockGemini(),
  });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await disconnectDB();
});

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data, headers: res.headers };
}

test('protected routes reject unauthenticated requests', async () => {
  assert.equal((await api('/api/auth/me')).status, 401);
  assert.equal((await api('/api/conversations')).status, 401);
  assert.equal(
    (await api('/api/conversations', { method: 'POST', body: { title: 'Test' } })).status,
    401
  );
});

test('auth register/login/logout, MongoDB persistence, rename/delete, and strict user isolation', async () => {
  // 1. Register User A & verify passwordHash is never leaked
  const regA = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Alice Dev', email: 'alice@example.com', password: 'password123' },
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.data.user.email, 'alice@example.com');
  assert.equal(regA.data.user.passwordHash, undefined);
  assert.ok(regA.data.token);
  assert.match(regA.headers.get('set-cookie') || '', /HttpOnly/i);
  const tokenA = regA.data.token;

  // Duplicate email rejected
  const dup = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Alice 2', email: 'alice@example.com', password: 'password123' },
  });
  assert.equal(dup.status, 409);

  // Wrong password rejected
  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'wrongpassword' },
  });
  assert.equal(badLogin.status, 401);

  // 2. Register User B
  const regB = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Bob Dev', email: 'bob@example.com', password: 'password456' },
  });
  assert.equal(regB.status, 201);
  const tokenB = regB.data.token;

  // 3. User A sends first message -> auto-creates conversation + title + saves both messages
  const turn1 = await api('/api/chat', {
    method: 'POST',
    token: tokenA,
    body: { message: 'Explain Java OOP pillars briefly' },
  });
  assert.equal(turn1.status, 200);
  assert.ok(turn1.data.conversation.id);
  assert.equal(turn1.data.conversation.title, 'Explain Java OOP pillars briefly');
  assert.equal(turn1.data.userMessage.role, 'user');
  assert.equal(turn1.data.assistantMessage.role, 'assistant');
  const convAId = turn1.data.conversation.id;

  // 4. User A sends follow-up -> MongoDB history loaded as Gemini context (3 turns total!)
  const turn2 = await api('/api/chat', {
    method: 'POST',
    token: tokenA,
    body: {
      conversationId: convAId,
      message: 'Give a short example of encapsulation',
    },
  });
  assert.equal(turn2.status, 200);
  assert.equal(lastCapturedContents.length, 3);
  assert.equal(lastCapturedContents[0].role, 'user');
  assert.equal(lastCapturedContents[1].role, 'model');
  assert.equal(lastCapturedContents[2].role, 'user');
  assert.match(turn2.data.reply, /3 turns/);

  // 5. Simulate logout + re-login -> User A still sees full history from MongoDB
  const logoutRes = await api('/api/auth/logout', { method: 'POST', token: tokenA });
  assert.equal(logoutRes.status, 200);

  const reLoginA = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'password123' },
  });
  assert.equal(reLoginA.status, 200);
  const freshTokenA = reLoginA.data.token;

  const listA = await api('/api/conversations', { token: freshTokenA });
  assert.equal(listA.status, 200);
  assert.equal(listA.data.conversations.length, 1);
  assert.equal(listA.data.conversations[0].id, convAId);

  const loadedA = await api(`/api/conversations/${convAId}`, { token: freshTokenA });
  assert.equal(loadedA.status, 200);
  assert.equal(loadedA.data.messages.length, 4);

  // 6. Strict user isolation: User B cannot view, rename, continue, or delete User A's chat
  const listB = await api('/api/conversations', { token: tokenB });
  assert.equal(listB.status, 200);
  assert.equal(listB.data.conversations.length, 0);

  assert.equal((await api(`/api/conversations/${convAId}`, { token: tokenB })).status, 404);
  assert.equal(
    (
      await api(`/api/conversations/${convAId}`, {
        method: 'PATCH',
        token: tokenB,
        body: { title: 'Hacked title' },
      })
    ).status,
    404
  );
  assert.equal(
    (await api(`/api/conversations/${convAId}`, { method: 'DELETE', token: tokenB })).status,
    404
  );
  assert.equal(
    (
      await api('/api/chat', {
        method: 'POST',
        token: tokenB,
        body: { conversationId: convAId, message: 'Snooping' },
      })
    ).status,
    404
  );

  // User B clears all their own chats -> User A's conversation stays intact!
  await api('/api/chat', {
    method: 'POST',
    token: tokenB,
    body: { message: 'Bob private note' },
  });
  const clearB = await api('/api/conversations', { method: 'DELETE', token: tokenB });
  assert.equal(clearB.status, 200);
  assert.equal(clearB.data.deletedCount, 1);
  assert.equal((await Conversation.countDocuments({ _id: convAId })).valueOf(), 1);

  // 7. User A renames & deletes their conversation -> messages cascade-deleted
  const renamed = await api(`/api/conversations/${convAId}`, {
    method: 'PATCH',
    token: freshTokenA,
    body: { title: 'Java OOP Revision' },
  });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.data.conversation.title, 'Java OOP Revision');

  const delA = await api(`/api/conversations/${convAId}`, {
    method: 'DELETE',
    token: freshTokenA,
  });
  assert.equal(delA.status, 200);
  assert.equal(delA.data.deletedId, convAId);
  assert.equal(await Message.countDocuments({ conversationId: convAId }), 0);
});
