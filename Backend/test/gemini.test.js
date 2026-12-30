const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, fake, answer, content } = require('./helpers');

// No database here, which also proves that guests can learn without one.
let app;
before(async () => { app = await startApp({ database: false }); });
after(() => app.stop());
beforeEach(() => { fake.gemini = null; fake.calls = []; });

const generate = (keyword = 'JavaScript closures', token) => app.call('POST', '/api/generate-course', { body: { keyword }, token });
const overloaded = { status: 503, body: { error: { message: 'This model is currently experiencing high demand.' } } };

test('works without a database, and says when a course could not be saved', async () => {
  assert.equal((await generate()).data.saveFailed, false);
  const { status, data } = await generate('JavaScript closures', 'some-token');
  assert.equal(status, 200);
  assert.equal(data.saveFailed, true);
  assert.equal((await app.call('POST', '/user/login', { body: { email: 'a@b.co', password: 'x' } })).data.code, 'DATABASE_UNAVAILABLE');
});

test('retries unusable JSON', async () => {
  let first = true;
  fake.gemini = (part) => {
    if (part !== 'guide' || !first) return null;
    first = false;
    return answer('{"title": "cut o');
  };
  assert.equal((await generate()).status, 200);
  assert.equal(fake.calls.filter(({ part }) => part === 'guide').length, 2);
});

test('rejects content about a different topic', async () => {
  fake.gemini = (part) => (part === 'guide' ? answer({ ...content.guide, interpretedTopic: 'Kubernetes networking' }) : null);
  const { status, data } = await generate('Kubernetes networking');
  assert.equal(status, 503);
  assert.equal(data.code, 'AI_UNAVAILABLE');
  assert.equal(data.course, undefined);
});

test('rejects quizzes with duplicate options', async () => {
  fake.gemini = (part) => (part === 'quiz'
    ? answer({ ...content.quiz, questions: content.quiz.questions.map((q) => ({ ...q, wrongOptions: ['Right', 'b', 'c'] })) })
    : null);
  const { status, data } = await generate();
  assert.equal(status, 200);
  assert.equal(data.course.quiz, null);
});

test('explains when the topic cannot be taught, without retrying', async () => {
  fake.gemini = (part) => (part === 'guide' ? answer({ isLearnable: false }) : null);
  const { status, data } = await generate('asdfghjkl');
  assert.equal(status, 422);
  assert.equal(data.code, 'TOPIC_UNCLEAR');
  assert.equal(fake.calls.filter(({ part }) => part === 'guide').length, 1);
});

test('a refused topic answers at once instead of waiting for the other parts', async () => {
  fake.gemini = (part) => (part === 'guide' ? answer({ isLearnable: false }) : { ...answer(content[part]), delay: 900 });
  const startedAt = Date.now();
  assert.equal((await generate('asdfghjkl')).status, 422);
  assert.ok(Date.now() - startedAt < 600);
});

test('falls back to the second model when the first is overloaded, then prefers it', async () => {
  fake.gemini = (part, model) => (model === 'primary' ? overloaded : null);
  const { status, data } = await generate();
  assert.equal(status, 200);
  assert.equal(data.course.guide.model, 'backup');
  fake.calls = [];
  await generate();
  assert.ok(fake.calls.every(({ model }) => model === 'backup'));
});

test('a model that is out of quota is not asked again', async () => {
  fake.gemini = (part, model) => (model === 'backup' ? { status: 429, body: { error: { message: 'You exceeded your current quota.' } } } : null);
  assert.equal((await generate()).data.course.guide.model, 'primary');
  assert.ok(fake.calls.filter(({ model, part }) => model === 'backup' && part === 'guide').length <= 1);
});

test('moves on when a model hangs', async () => {
  fake.gemini = (part, model) => (model === 'backup' ? { ...answer(content[part]), delay: 1500 } : null);
  assert.equal((await generate()).data.course.guide.model, 'primary');
});

test('a total outage is an honest error, with no substitute content', async () => {
  fake.gemini = () => overloaded;
  const { status, data } = await generate();
  assert.equal(status, 503);
  assert.deepEqual(Object.keys(data).sort(), ['code', 'message']);
  assert.equal(data.code, 'AI_UNAVAILABLE');
});

test('a rejected key is not retried or leaked', async () => {
  fake.gemini = () => ({ status: 400, body: { error: { message: 'API key not valid: test-gemini-key' } } });
  const { data } = await generate();
  assert.equal(data.code, 'AI_REJECTED');
  assert.ok(!JSON.stringify(data).includes('test-gemini-key'));
  const parts = fake.calls.map(({ part }) => part);
  assert.equal(new Set(parts).size, parts.length);
});
