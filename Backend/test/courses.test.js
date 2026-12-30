const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, fake, content } = require('./helpers');

let app;
before(async () => { app = await startApp(); });
after(() => app.stop());
beforeEach(() => { fake.gemini = null; fake.youtube = null; fake.calls = []; });

const generate = (token, body = { keyword: 'JavaScript closures', difficulty: 'intermediate' }) =>
  app.call('POST', '/api/generate-course', { token, body });

test('a guest gets a full course that is not saved', async () => {
  fake.youtube = () => ({ status: 200, body: { items: [{ id: { videoId: 'abc12345678' }, snippet: { title: 'Closures &amp; scope', channelTitle: 'Dev' } }] } });
  const { status, data } = await generate();
  assert.equal(status, 200);
  assert.equal(data.course.id, null);
  assert.equal(data.course.title, content.guide.title);
  assert.equal(data.course.quiz.questions.length, 5);
  assert.equal(data.course.videos.items[0].title, 'Closures & scope');
  for (const q of data.course.quiz.questions) assert.equal(q.options[q.correctAnswer], 'right');
  assert.ok(fake.calls.every(({ key, url }) => key === 'test-gemini-key' && !url.includes('key=')));
});

test('checks the topic and difficulty', async () => {
  assert.equal((await generate(null, {})).data.code, 'TOPIC_REQUIRED');
  assert.equal((await generate(null, { keyword: { a: 1 } })).data.code, 'TOPIC_REQUIRED');
  assert.equal((await generate(null, { keyword: 'x'.repeat(121) })).data.code, 'TOPIC_TOO_LONG');
  assert.equal((await generate(null, { keyword: 'SQL', difficulty: 'godlike' })).data.code, 'INVALID_DIFFICULTY');
  assert.equal(fake.calls.length, 0);
});

test('saves courses for the signed-in learner only, and scores quizzes itself', async () => {
  const ana = await app.signup('ana');
  const ben = await app.signup('ben');
  const { data } = await generate(ana.token);
  const { id, quiz } = data.course;
  assert.ok(id);

  const right = quiz.questions.map((q) => q.correctAnswer);
  const oneWrong = right.map((answer, i) => (i === 0 ? (answer + 1) % 4 : answer));
  const first = await app.call('POST', `/api/courses/${id}/attempts`, { token: ana.token, body: { answers: oneWrong, score: 5 } });
  assert.equal(first.data.attempt.score, 4);
  await app.call('POST', `/api/courses/${id}/attempts`, { token: ana.token, body: { answers: right } });
  for (const answers of [undefined, [], [9, 9, 9, 9, 9], ['0', 0, 0, 0, 0]]) {
    assert.equal((await app.call('POST', `/api/courses/${id}/attempts`, { token: ana.token, body: { answers } })).status, 400);
  }

  const list = await app.call('GET', '/api/courses', { token: ana.token });
  assert.deepEqual(list.data.courses[0].best, { score: 5, total: 5 });
  assert.equal((await app.call('GET', `/api/courses/${id}`, { token: ana.token })).data.course.attempts.length, 2);

  assert.equal((await app.call('GET', '/api/courses', { token: ben.token })).data.courses.length, 0);
  for (const [method, path] of [['GET', ''], ['DELETE', ''], ['POST', '/attempts']]) {
    assert.equal((await app.call(method, `/api/courses/${id}${path}`, { token: ben.token, body: method === 'POST' ? { answers: right } : undefined })).status, 404);
  }
  assert.equal((await app.call('GET', '/api/courses')).status, 401);
  assert.equal((await app.call('GET', '/api/courses/not-an-id', { token: ana.token })).status, 404);

  assert.equal((await app.call('DELETE', `/api/courses/${id}`, { token: ana.token })).status, 200);
  assert.equal((await app.call('GET', `/api/courses/${id}`, { token: ana.token })).status, 404);
});

test('a missing quiz is reported as missing, then can be generated and saved', async () => {
  const cat = await app.signup('cat');
  fake.gemini = (part) => (part === 'quiz' ? { status: 400, body: { error: { message: 'bad' } } } : null);
  const { status, data } = await generate(cat.token);
  assert.equal(status, 200);
  assert.equal(data.course.quiz, null);
  assert.ok(data.course.revision);

  fake.gemini = null;
  const body = { keyword: 'JavaScript closures', difficulty: 'intermediate', courseId: data.course.id };
  assert.equal((await app.call('POST', '/api/generate-quiz', { token: cat.token, body })).data.quiz.questions.length, 5);
  assert.ok((await app.call('GET', `/api/courses/${data.course.id}`, { token: cat.token })).data.course.quiz);

  const dan = await app.signup('dan');
  assert.equal((await app.call('POST', '/api/generate-quiz', { token: dan.token, body })).status, 404);
  assert.ok((await app.call('POST', '/api/generate-revision', { body })).data.revision);
});

test('a YouTube failure is reported, never replaced with invented videos', async () => {
  fake.youtube = () => ({ status: 400, body: { error: { message: 'API key not valid.' } } });
  const { data } = await generate();
  assert.equal(data.course.videos.status, 'error');
  assert.deepEqual(data.course.videos.items, []);
});

test('makes PDFs with a useful filename', async () => {
  for (const [type, name] of [['guide', 'JavaScript_closures_study_guide.pdf'], ['revision', 'JavaScript_closures_quick_revision.pdf']]) {
    const { status, headers, data } = await app.call('POST', '/api/generate-pdf', {
      body: { type, keyword: 'JavaScript closures', title: 'Closures', content: content[type] }
    });
    assert.equal(status, 200);
    assert.equal(headers.get('content-type'), 'application/pdf');
    assert.ok(headers.get('content-disposition').includes(name));
    assert.equal(data.subarray(0, 5).toString(), '%PDF-');
  }
});

test('long PDFs flow over several pages, and unusual text does not break them', async () => {
  const long = structuredClone(content.guide);
  long.sections = Array.from({ length: 10 }, (_, i) => ({
    heading: `Section ${i} => 🎉 C++`,
    paragraphs: ['Long `inline => code` text ** * ` 日本語 → ∈ '.repeat(40)],
    code: { language: 'js', source: Array.from({ length: 90 }, (_unused, n) => `\tif (a !== ${n} && b === c) { d ||= e => f; } // ${'x'.repeat(n)}`).join('\n'), caption: '' }
  }));
  const { status, data } = await app.call('POST', '/api/generate-pdf', { body: { type: 'guide', keyword: '日本語', content: long } });
  assert.equal(status, 200);
  assert.ok(Number(data.toString('latin1').match(/\/Type \/Pages\s+\/Count (\d+)/)[1]) > 10);
});

test('refuses to make an empty or unknown PDF', async () => {
  const pdf = (body) => app.call('POST', '/api/generate-pdf', { body });
  assert.equal((await pdf({ type: 'guide', keyword: 'SQL', content: {} })).data.code, 'INVALID_PDF_CONTENT');
  assert.equal((await pdf({ type: 'novel', keyword: 'SQL', content: content.guide })).data.code, 'INVALID_PDF_TYPE');
});
