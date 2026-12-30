const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { isConnected } = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const UserRoute = require('./routes/UserRoute');
const CourseRoute = require('./routes/CourseRoute');

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

const isAllowedOrigin = (origin) =>
  !origin || env.corsOrigins.includes(origin) || (!env.isProduction && LOCAL_ORIGIN.test(origin));

const app = express();

// Behind the host's proxy, use the real client address for rate limiting.
if (env.isProduction) app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
  exposedHeaders: ['Content-Disposition']
}));
app.use(express.json({ limit: '300kb' }));

app.get('/', (req, res) => res.json({ name: 'CodeBloom API', health: '/health' }));
app.get('/health', (req, res) =>
  res.json({ status: 'OK', message: 'CodeBloom API running', database: isConnected() ? 'connected' : 'disconnected' }));

app.use(apiLimiter);
app.use('/user', UserRoute);
app.use('/api', CourseRoute);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
