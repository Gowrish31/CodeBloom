import test from 'node:test';
import assert from 'node:assert/strict';
import { countCorrect, marks, conceptsToRevisit, bestAttempt } from '../src/lib/quiz.js';
import { validateSignup, validateLogin } from '../src/lib/validation.js';

const questions = [
  { correctAnswer: 0, concept: 'scope' },
  { correctAnswer: 2, concept: 'loops' },
  { correctAnswer: 1, concept: 'loops' }
];

test('scores answers, including option 0 and unanswered questions', () => {
  assert.equal(countCorrect(questions, [0, 2, 1]), 3);
  assert.equal(countCorrect(questions, [0, 1, null]), 1);
  assert.equal(countCorrect(questions, []), 0);
  assert.deepEqual(marks(questions, [0, 1, 1]), [true, false, true]);
});

test('lists each missed concept once', () => {
  assert.deepEqual(conceptsToRevisit(questions, [0, 0, 0]), ['loops']);
  assert.deepEqual(conceptsToRevisit(questions, [0, 2, 1]), []);
});

test('finds the best attempt', () => {
  assert.equal(bestAttempt([]), null);
  assert.equal(bestAttempt([{ score: 2 }, { score: 4 }, { score: 3 }]).score, 4);
});

test('validates the sign-up and login forms', () => {
  const valid = { username: 'Ada', email: 'ada@example.com', password: 'longenough', confirmPassword: 'longenough' };
  assert.deepEqual(validateSignup(valid), {});
  assert.deepEqual(Object.keys(validateSignup({ username: '', email: 'x', password: 'short', confirmPassword: '' })),
    ['username', 'email', 'password', 'confirmPassword']);
  assert.deepEqual(Object.keys(validateLogin({ email: 'nope', password: '' })), ['email', 'password']);
});
