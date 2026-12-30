// Runs the real app against a temporary MongoDB and a local stand-in for the
// Gemini and YouTube APIs, so failures can be produced on demand.
const http = require('node:http');

const code = { language: 'javascript', source: 'const add = (a) => (b) => a + b;', caption: 'A closure over a.' };

const content = {
  guide: {
    isLearnable: true,
    interpretedTopic: 'JavaScript closures',
    title: 'Understanding JavaScript Closures',
    overview: 'A closure is a function that remembers the scope it was created in.',
    objectives: ['Explain closures'],
    sections: [
      { heading: 'Scope', paragraphs: ['A **closure** keeps `a` alive.'], points: ['x ∈ S → y ≤ 5'], code, keyIdea: 'Functions remember.' },
      { heading: 'State', paragraphs: ['JavaScript closures hold private state.'], keyIdea: 'State persists.' }
    ],
    terminology: [{ term: 'Scope', definition: 'Where a name is visible.' }],
    mistakes: [{ mistake: 'Using var in loops', fix: 'Use let.' }],
    applications: ['Event handlers'],
    practice: [{ task: 'Write a counter.', hint: 'Return a function.' }]
  },
  revision: {
    interpretedTopic: 'JavaScript closures',
    summary: 'JavaScript closures remember their scope.',
    essentials: ['Created with the function', 'Hold references'],
    cheatSheet: [{ label: 'Counter', detail: '() => count++' }],
    code,
    checklist: ['I can explain a closure'],
    bonusTip: 'Trace closures in the debugger.'
  },
  quiz: {
    interpretedTopic: 'JavaScript closures',
    questions: [1, 2, 3, 4, 5].map((n) => ({
      concept: `Closure idea ${n}`,
      question: `JavaScript closures question ${n}?`,
      correctOption: 'right',
      wrongOptions: ['wrong a', 'wrong b', 'wrong c'],
      explanation: 'Because closures keep scope.'
    }))
  }
};

const partOf = (prompt) =>
  prompt.includes('You write quizzes') ? 'quiz' : prompt.includes('revision sheets') ? 'revision' : 'guide';

// Set `fake.gemini` to (part, model) => { status, body, delay } to change its behaviour.
const fake = { gemini: null, youtube: null, calls: [] };

const answer = (value) => ({
  status: 200,
  body: { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: typeof value === 'string' ? value : JSON.stringify(value) }] } }] }
});

function startFakeApis() {
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      let reply;
      if (req.url.startsWith('/youtube')) {
        reply = fake.youtube ? fake.youtube() : { status: 200, body: { items: [] } };
      } else {
        const model = req.url.match(/models\/([^:]+):/)[1];
        const part = partOf(JSON.parse(raw).contents[0].parts[0].text);
        fake.calls.push({ part, model, key: req.headers['x-goog-api-key'], url: req.url });
        reply = fake.gemini?.(part, model) || answer(content[part]);
      }
      setTimeout(() => {
        res.writeHead(reply.status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(reply.body));
      }, reply.delay || 0);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function startApp({ database = true } = {}) {
  const apis = await startFakeApis();
  const base = `http://127.0.0.1:${apis.address().port}`;
  Object.assign(process.env, {
    NODE_ENV: 'test',
    SECRET: 'test-secret-that-is-long-enough-for-hs256',
    GEMINI_API_KEY: 'test-gemini-key',
    GEMINI_BASE_URL: base,
    GEMINI_MODELS: 'primary,backup',
    GEMINI_ATTEMPT_TIMEOUT_MS: '1000',
    GEMINI_TOTAL_TIMEOUT_MS: '9000',
    YOUTUBE_API_KEY: 'test-youtube-key',
    YOUTUBE_BASE_URL: `${base}/youtube`,
    MONGO_URI: ''
  });

  const mongoose = require('mongoose');
  let mongo;
  if (database) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await require('../models/UserModel').init();
  }

  const server = await new Promise((resolve) => {
    const listening = require('../app').listen(0, '127.0.0.1', () => resolve(listening));
  });
  const url = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, path, { body, token, headers } = {}) => {
    const response = await fetch(url + path, {
      method,
      headers: { ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...headers },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
    });
    const isJson = (response.headers.get('content-type') || '').includes('json');
    return { status: response.status, headers: response.headers, data: isJson ? await response.json() : Buffer.from(await response.arrayBuffer()) };
  };

  const stop = async () => {
    server.closeAllConnections();
    server.close();
    apis.closeAllConnections();
    apis.close();
    await mongoose.disconnect();
    await mongo?.stop();
  };

  const signup = async (name) => {
    const { data } = await call('POST', '/user/signup', { body: { username: name, email: `${name}@example.com`, password: 'correct-horse' } });
    return data;
  };

  return { call, stop, signup };
}

module.exports = { startApp, fake, answer, content };
