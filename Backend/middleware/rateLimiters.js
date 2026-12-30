const { rateLimit } = require('express-rate-limit');

const limiter = (windowMinutes, limit, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test' && process.env.TEST_RATE_LIMITS !== 'on',
    message: { message, code: 'RATE_LIMITED' }
  });

module.exports = {
  authLimiter: limiter(15, 30, 'Too many attempts. Please wait a few minutes and try again.'),
  // Each generation costs several Gemini requests, so this one is stricter.
  generationLimiter: limiter(15, 20, 'You have generated a lot of material in a short time. Please wait a few minutes.'),
  apiLimiter: limiter(15, 600, 'Too many requests. Please slow down and try again shortly.')
};
