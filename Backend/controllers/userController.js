const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/UserModel');
const Course = require('../models/CourseModel');
const AppError = require('../utils/AppError');
const { text, assertFields } = require('../utils/validate');

const HASH_ROUNDS = 10;
// Compared against when no account matches, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('codebloom-no-such-account', HASH_ROUNDS);

const publicUser = (user) => ({ id: user._id, username: user.username, email: user.email });

const signToken = (user) =>
  jwt.sign({ id: user._id, email: user.email }, env.jwt.secret, { expiresIn: env.jwt.expiresIn });

// New accounts store lowercase emails; older ones may have been saved as typed.
const findByEmail = async (email) =>
  (await User.findOne({ email: email.toLowerCase() })) || User.findOne({ email });

const assertOwnAccount = (req) => {
  if (String(req.user._id) !== req.params.id) {
    throw new AppError(403, 'FORBIDDEN', 'You can only manage your own account.');
  }
};

async function signup(req, res) {
  assertFields(req.body, ['username', 'email', 'password']);
  const email = text(req.body.email);
  if (await findByEmail(email)) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', {
      email: 'This email is already registered.'
    });
  }
  const user = await User.create({
    username: text(req.body.username),
    email: email.toLowerCase(),
    password: await bcrypt.hash(req.body.password, HASH_ROUNDS)
  });
  res.status(201).json({ message: 'Account created', token: signToken(user), user: publicUser(user) });
}

async function login(req, res) {
  const email = text(req.body?.email);
  const password = req.body?.password;
  if (!email || typeof password !== 'string' || !password) {
    throw new AppError(400, 'VALIDATION_FAILED', 'Enter your email and password.');
  }
  const user = await findByEmail(email);
  const matches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'That email and password do not match.');
  }
  res.json({ message: 'Login successful', token: signToken(user), user: publicUser(user) });
}

const getProfile = (req, res) => res.json(publicUser(req.user));

async function updateUser(req, res) {
  assertOwnAccount(req);
  const provided = ['username', 'email', 'password'].filter((name) => req.body?.[name] !== undefined);
  if (provided.length === 0) throw new AppError(400, 'VALIDATION_FAILED', 'Nothing to update.');
  assertFields(req.body, provided);

  const updates = {};
  if (provided.includes('username')) updates.username = text(req.body.username);
  if (provided.includes('email')) updates.email = text(req.body.email).toLowerCase();
  if (provided.includes('password')) updates.password = await bcrypt.hash(req.body.password, HASH_ROUNDS);

  const user = await User.findByIdAndUpdate(req.user._id, updates, { returnDocument: 'after', runValidators: true });
  res.json({ message: 'Account updated', user: publicUser(user) });
}

async function deleteUser(req, res) {
  assertOwnAccount(req);
  await Course.deleteMany({ user: req.user._id });
  await User.deleteOne({ _id: req.user._id });
  res.json({ message: 'Account deleted' });
}

module.exports = { signup, login, getProfile, updateUser, deleteUser };
