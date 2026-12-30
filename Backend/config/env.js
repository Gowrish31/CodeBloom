const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const value = (name) => (process.env[name] || '').trim();

// Treats the sample values from .env.example as "not configured", so a copied
// placeholder is reported clearly instead of failing later as a bad API key.
const secretValue = (name) => {
  const raw = value(name);
  return /^your_.*_here$/i.test(raw) ? '' : raw;
};

const list = (name, fallback) => {
  const items = value(name).split(',').map((item) => item.trim()).filter(Boolean);
  return items.length > 0 ? items : fallback;
};

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);

module.exports = {
  isProduction,
  port: Number(value('PORT')) || 8080,
  mongoUri: value('MONGO_URI'),
  jwt: {
    secret: secretValue('SECRET'),
    expiresIn: value('JWT_EXPIRES_IN') || '1d'
  },
  corsOrigins: list('CORS_ORIGINS', []),
  gemini: {
    apiKey: secretValue('GEMINI_API_KEY'),
    baseUrl: value('GEMINI_BASE_URL') || 'https://generativelanguage.googleapis.com/v1beta',
    // Tried in order. Later models are used only when an earlier one is unavailable.
    models: list('GEMINI_MODELS', ['gemini-3.5-flash', 'gemini-3.5-flash-lite']),
    attemptTimeoutMs: Number(value('GEMINI_ATTEMPT_TIMEOUT_MS')) || 22000,
    totalTimeoutMs: Number(value('GEMINI_TOTAL_TIMEOUT_MS')) || 80000
  },
  youtube: {
    apiKey: secretValue('YOUTUBE_API_KEY'),
    baseUrl: value('YOUTUBE_BASE_URL') || 'https://www.googleapis.com/youtube/v3'
  }
};
