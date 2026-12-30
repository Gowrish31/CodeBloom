const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const MAX_TOPIC_LENGTH = 120;

// Only strings are accepted. Without this, a body such as
// { "email": { "$ne": null } } would reach MongoDB as a query operator.
const text = (input) => (typeof input === 'string' ? input.trim() : '');

const checks = {
  username: (input) => {
    const name = text(input);
    return name.length < 2 || name.length > 40 ? 'Use between 2 and 40 characters.' : null;
  },
  email: (input) => {
    const email = text(input);
    return !EMAIL.test(email) || email.length > 254 ? 'Enter a valid email address.' : null;
  },
  password: (input) => {
    if (typeof input !== 'string' || input.length < 8) return 'Use at least 8 characters.';
    // bcrypt ignores everything after 72 bytes.
    return Buffer.byteLength(input) > 72 ? 'Use at most 72 characters.' : null;
  }
};

function assertFields(body, names) {
  const fields = {};
  for (const name of names) {
    const problem = checks[name](body?.[name]);
    if (problem) fields[name] = problem;
  }
  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_FAILED', 'Please check the highlighted fields.', fields);
  }
}

function readTopic(body) {
  const topic = text(body?.keyword).replace(/\s+/g, ' ');
  if (!topic) throw new AppError(400, 'TOPIC_REQUIRED', 'Enter a topic to learn about.');
  if (topic.length > MAX_TOPIC_LENGTH) {
    throw new AppError(400, 'TOPIC_TOO_LONG', `Keep the topic under ${MAX_TOPIC_LENGTH} characters.`);
  }
  const difficulty = text(body.difficulty) || 'beginner';
  if (!DIFFICULTIES.includes(difficulty)) {
    throw new AppError(400, 'INVALID_DIFFICULTY', `Difficulty must be one of: ${DIFFICULTIES.join(', ')}.`);
  }
  return { topic, difficulty };
}

function assertObjectId(id) {
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'COURSE_NOT_FOUND', 'This course could not be found.');
  }
}

module.exports = { text, assertFields, readTopic, assertObjectId };
