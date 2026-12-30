const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { isConnected } = require('../config/db');
const User = require('../models/UserModel');
const AppError = require('../utils/AppError');

const readToken = (req) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
};

async function loadUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'SESSION_EXPIRED', 'Your session has expired. Please log in again.');
  }
  const user = await User.findById(payload.id).select('-password');
  if (!user) throw new AppError(401, 'SESSION_EXPIRED', 'This account no longer exists.');
  return user;
}

const requireDatabase = (req, res, next) => {
  if (!isConnected()) {
    throw new AppError(503, 'DATABASE_UNAVAILABLE', 'Accounts are temporarily unavailable because the database cannot be reached. Please try again shortly.');
  }
  next();
};

const requireAuth = async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new AppError(401, 'AUTH_REQUIRED', 'Please log in to continue.');
  req.user = await loadUser(token);
  next();
};

// Lets guests through. Signed-in users are attached so their work can be saved.
const optionalAuth = async (req, res, next) => {
  const token = readToken(req);
  if (token && isConnected()) req.user = await loadUser(token);
  req.saveUnavailable = Boolean(token) && !isConnected();
  next();
};

module.exports = { requireDatabase, requireAuth, optionalAuth };
