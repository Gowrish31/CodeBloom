const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { startApp } = require('./helpers');

let app;
before(async () => { app = await startApp(); });
after(() => app.stop());

const ada = { username: 'Ada', email: 'Ada@Example.com', password: 'correct-horse' };

test('signs up, stores a hash, and never returns the password', async () => {
  const { status, data } = await app.call('POST', '/user/signup', { body: ada });
  assert.equal(status, 201);
  assert.ok(data.token);
  assert.deepEqual(Object.keys(data.user).sort(), ['email', 'id', 'username']);
  const saved = await require('../models/UserModel').findOne({ email: 'ada@example.com' });
  assert.match(saved.password, /^\$2[aby]\$10\$/);
});

test('refuses a duplicate email in any letter case', async () => {
  const { status, data } = await app.call('POST', '/user/signup', { body: { ...ada, email: 'ADA@example.com' } });
  assert.equal(status, 409);
  assert.equal(data.code, 'EMAIL_TAKEN');
});

test('reports each invalid sign-up field', async () => {
  const { status, data } = await app.call('POST', '/user/signup', { body: { username: 'A', email: 'nope', password: 'short' } });
  assert.equal(status, 400);
  assert.deepEqual(Object.keys(data.fields), ['username', 'email', 'password']);
});

test('logs in, and gives the same answer for a wrong password and an unknown email', async () => {
  const good = await app.call('POST', '/user/login', { body: { email: ada.email, password: ada.password } });
  assert.equal(good.status, 200);
  const wrong = await app.call('POST', '/user/login', { body: { email: ada.email, password: 'incorrect' } });
  const unknown = await app.call('POST', '/user/login', { body: { email: 'nobody@example.com', password: 'incorrect' } });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.data, unknown.data);
});

test('an account saved earlier with capitals in its email can still log in', async () => {
  const bcrypt = require('bcryptjs');
  await require('../models/UserModel').create({ username: 'Old', email: 'Old.User@Example.com', password: await bcrypt.hash('short', 4) });
  const { status } = await app.call('POST', '/user/login', { body: { email: 'Old.User@Example.com', password: 'short' } });
  assert.equal(status, 200);
});

test('rejects MongoDB operators in place of text', async () => {
  const login = await app.call('POST', '/user/login', { body: { email: { $ne: null }, password: 'correct-horse' } });
  assert.equal(login.status, 400);
  const signup = await app.call('POST', '/user/signup', { body: { ...ada, email: { $gt: '' } } });
  assert.equal(signup.status, 400);
});

test('protects the profile with a valid token', async () => {
  const { token } = await app.signup('grace');
  assert.equal((await app.call('GET', '/user', { token })).data.email, 'grace@example.com');
  assert.equal((await app.call('GET', '/user')).status, 401);
  assert.equal((await app.call('GET', '/user', { token: 'junk' })).status, 401);
  const forged = jwt.sign({ id: 'x' }, 'another-secret');
  assert.equal((await app.call('GET', '/user', { token: forged })).status, 401);
  const unsigned = jwt.sign({ id: 'x' }, '', { algorithm: 'none' });
  assert.equal((await app.call('GET', '/user', { token: unsigned })).status, 401);
  const expired = jwt.sign({ id: 'x' }, process.env.SECRET, { expiresIn: -10 });
  assert.equal((await app.call('GET', '/user', { token: expired })).data.code, 'SESSION_EXPIRED');
});

test('learners can change and delete only their own account', async () => {
  const one = await app.signup('one');
  const two = await app.signup('two');
  assert.equal((await app.call('PUT', `/user/${two.user.id}`, { token: one.token, body: { username: 'hacked' } })).status, 403);
  assert.equal((await app.call('DELETE', `/user/${two.user.id}`, { token: one.token })).status, 403);

  const taken = await app.call('PUT', `/user/${one.user.id}`, { token: one.token, body: { email: 'two@example.com' } });
  assert.equal(taken.status, 409);
  const renamed = await app.call('PUT', `/user/${one.user.id}`, { token: one.token, body: { username: 'Renamed', password: 'a-new-password' } });
  assert.equal(renamed.data.user.username, 'Renamed');
  assert.equal((await app.call('POST', '/user/login', { body: { email: 'one@example.com', password: 'a-new-password' } })).status, 200);

  assert.equal((await app.call('DELETE', `/user/${one.user.id}`, { token: one.token })).status, 200);
  assert.equal((await app.call('GET', '/user', { token: one.token })).status, 401);
});

test('handles malformed requests and unknown routes, with security headers', async () => {
  const malformed = await app.call('POST', '/user/login', { body: '{oops' });
  assert.equal(malformed.data.code, 'INVALID_JSON');
  assert.equal((await app.call('POST', '/user/login')).status, 400);
  const missing = await app.call('GET', '/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(missing.headers.get('x-powered-by'), null);
});

test('allows only known websites to read responses', async () => {
  const allowed = await app.call('GET', '/health', { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const other = await app.call('GET', '/health', { headers: { Origin: 'https://evil.example' } });
  assert.equal(other.headers.get('access-control-allow-origin'), null);
});

test('limits repeated login attempts', async () => {
  process.env.TEST_RATE_LIMITS = 'on';
  let last;
  for (let i = 0; i < 31; i += 1) last = await app.call('POST', '/user/login', { body: {} });
  delete process.env.TEST_RATE_LIMITS;
  assert.equal(last.status, 429);
  assert.equal(last.data.code, 'RATE_LIMITED');
});
