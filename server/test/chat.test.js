import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { validateChatInput, AppError } from '../src/utils/validateChatInput.js';
import {
  buildSystemInstruction,
  getPublicAssistantConfig,
} from '../src/services/promptBuilder.js';

const samplePortfolioData = {
  owner: {
    name: 'Alex Dev',
    headline: 'Full-Stack Developer',
    bio: 'Builds apps with Java, JavaScript, React, Node.js, Express, and MongoDB.',
  },
  skills: {
    languages: ['Java', 'JavaScript'],
    frontend: ['React'],
    backend: ['Node.js', 'Express'],
    database: ['MongoDB'],
  },
  projects: [
    {
      name: 'TaskFlow API',
      description: 'REST API for team task tracking.',
      techStack: ['Node.js', 'Express', 'MongoDB'],
      githubUrl: 'https://github.com/example/taskflow',
    },
  ],
  assistantConfig: {
    assistantName: 'Alex AI',
    tone: 'Concise and professional.',
    suggestedPrompts: ['What is Alex known for?'],
  },
};

function makeConfig(overrides = {}) {
  return {
    nodeEnv: 'test',
    port: 0,
    geminiApiKey: 'test-key',
    isGeminiConfigured: true,
    geminiModel: 'gemini-3.5-flash-lite',
    geminiTimeoutMs: 500,
    clientOrigins: ['http://localhost:5173'],
    rateLimitWindowMs: 60000,
    rateLimitMax: 20,
    ...overrides,
  };
}

async function startTestServer(app) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('validateChatInput trims message and sanitizes alternating history', () => {
  const result = validateChatInput({
    message: '  Tell me about projects  ',
    history: [
      { role: 'assistant', text: 'Welcome (should be dropped since leading)' },
      { role: 'user', text: 'Hi' },
      { role: 'user', text: 'Anyone there?' },
      { role: 'assistant', text: 'Hello! How can I help?' },
      { role: 'user', text: 'Trailing user turn (should be dropped)' },
    ],
  });

  assert.equal(result.message, 'Tell me about projects');
  assert.deepEqual(result.history, [
    { role: 'user', parts: [{ text: 'Hi\nAnyone there?' }] },
    { role: 'model', parts: [{ text: 'Hello! How can I help?' }] },
  ]);
});

test('validateChatInput rejects empty or oversized messages', () => {
  assert.throws(() => validateChatInput({ message: '   ' }), (err) => {
    return err instanceof AppError && err.statusCode === 400;
  });

  assert.throws(
    () => validateChatInput({ message: 'a'.repeat(1001) }),
    (err) => err instanceof AppError && err.code === 'MESSAGE_TOO_LONG'
  );
});

test('promptBuilder configures general assistant with portfolio context and hides secrets', () => {
  const instruction = buildSystemInstruction(samplePortfolioData);
  assert.match(instruction, /Alex Dev/);
  assert.match(instruction, /TaskFlow API/);
  assert.match(instruction, /Answer ALL types of questions/);
  assert.match(instruction, /RGPV/);
  assert.match(instruction, /Hinglish/);
  assert.match(instruction, /ADDITIONAL CONTEXT — NOT A RESTRICTION/);

  const pub = getPublicAssistantConfig(samplePortfolioData);
  assert.equal(pub.assistantName, 'Alex AI');
  assert.equal(pub.ownerName, 'Alex Dev');
  assert.deepEqual(pub.suggestedPrompts, ['What is Alex known for?']);
});

test('GET /api/health and /api/chat/config respond cleanly', async () => {
  const app = createApp({
    config: makeConfig({ isGeminiConfigured: false, geminiApiKey: '' }),
    portfolioData: samplePortfolioData,
  });
  const srv = await startTestServer(app);
  try {
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.geminiConfigured, false);

    const cfgRes = await fetch(`${srv.baseUrl}/api/chat/config`);
    assert.equal(cfgRes.status, 200);
    const cfg = await cfgRes.json();
    assert.equal(cfg.assistantName, 'Alex AI');
    assert.equal(cfg.geminiConfigured, false);
    assert.equal(cfg.geminiApiKey, undefined);
  } finally {
    await srv.close();
  }
});

test('POST /api/chat returns 503 when Gemini API key is missing', async () => {
  const app = createApp({
    config: makeConfig({ isGeminiConfigured: false, geminiApiKey: '' }),
    portfolioData: samplePortfolioData,
  });
  const srv = await startTestServer(app);
  try {
    const res = await fetch(`${srv.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello' }),
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.code, 'GEMINI_NOT_CONFIGURED');
  } finally {
    await srv.close();
  }
});

test('POST /api/chat calls Gemini SDK client and returns formatted reply', async () => {
  let capturedParams = null;
  const mockClient = {
    models: {
      async generateContent(params) {
        capturedParams = params;
        return { text: '  Alex builds full-stack apps with **React** and **Node.js**.  ' };
      },
    },
  };

  const app = createApp({
    config: makeConfig(),
    portfolioData: samplePortfolioData,
    geminiClient: mockClient,
  });
  const srv = await startTestServer(app);
  try {
    const res = await fetch(`${srv.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'What stack does Alex use?',
        history: [
          { role: 'user', text: 'Hi' },
          { role: 'assistant', text: 'Hello!' },
        ],
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.reply, 'Alex builds full-stack apps with **React** and **Node.js**.');
    assert.equal(body.model, 'gemini-3.5-flash-lite');
    assert.ok(body.timestamp);

    assert.equal(capturedParams.model, 'gemini-3.5-flash-lite');
    assert.equal(capturedParams.contents.length, 3);
    assert.equal(capturedParams.contents[2].role, 'user');
    assert.equal(capturedParams.contents[2].parts[0].text, 'What stack does Alex use?');
    assert.match(capturedParams.config.systemInstruction, /TaskFlow API/);
  } finally {
    await srv.close();
  }
});

test('POST /api/chat maps auth, rate limit, and timeout errors cleanly', async () => {
  const cases = [
    {
      name: 'auth error',
      impl: async () => {
        const err = new Error('API key not valid');
        err.status = 401;
        throw err;
      },
      expectedStatus: 502,
      expectedCode: 'GEMINI_AUTH_ERROR',
    },
    {
      name: 'rate limit',
      impl: async () => {
        const err = new Error('RESOURCE_EXHAUSTED quota exceeded');
        err.status = 429;
        throw err;
      },
      expectedStatus: 429,
      expectedCode: 'GEMINI_RATE_LIMITED',
    },
    {
      name: 'timeout',
      impl: async () => new Promise((resolve) => setTimeout(() => resolve({ text: 'late' }), 1500)),
      expectedStatus: 504,
      expectedCode: 'UPSTREAM_TIMEOUT',
    },
  ];

  for (const tc of cases) {
    const app = createApp({
      config: makeConfig({ geminiTimeoutMs: 120 }),
      portfolioData: samplePortfolioData,
      geminiClient: { models: { generateContent: tc.impl } },
    });
    const srv = await startTestServer(app);
    try {
      const res = await fetch(`${srv.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Test' }),
      });
      assert.equal(res.status, tc.expectedStatus, tc.name);
      const body = await res.json();
      assert.equal(body.code, tc.expectedCode, tc.name);
    } finally {
      await srv.close();
    }
  }
});

test('POST /api/chat enforces Express rate limiting', async () => {
  const app = createApp({
    config: makeConfig({ rateLimitMax: 2 }),
    portfolioData: samplePortfolioData,
    geminiClient: {
      models: {
        async generateContent() {
          return { text: 'ok' };
        },
      },
    },
  });
  const srv = await startTestServer(app);
  try {
    const send = () =>
      fetch(`${srv.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Ping' }),
      });

    assert.equal((await send()).status, 200);
    assert.equal((await send()).status, 200);
    const blocked = await send();
    assert.equal(blocked.status, 429);
    const body = await blocked.json();
    assert.equal(body.code, 'RATE_LIMITED');
  } finally {
    await srv.close();
  }
});
