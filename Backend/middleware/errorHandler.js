const AppError = require('../utils/AppError');

const notFound = (req, res, next) =>
  next(new AppError(404, 'NOT_FOUND', `No route matches ${req.method} ${req.path}.`));

// Every failure leaves the API as { message, code, fields? }.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return res.end();

  if (err instanceof AppError) {
    if (err.status >= 500) console.error(`[api] ${req.method} ${req.path} ${err.code}: ${err.message}`);
    return res.status(err.status).json({ message: err.message, code: err.code, fields: err.fields });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON.', code: 'INVALID_JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'The request is too large.', code: 'TOO_LARGE' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'An account with this email already exists.', code: 'EMAIL_TAKEN' });
  }

  console.error(`[api] ${req.method} ${req.path} failed:`, err.stack || err);
  return res.status(500).json({ message: 'Something went wrong on our side. Please try again.', code: 'INTERNAL_ERROR' });
};

module.exports = { notFound, errorHandler };
