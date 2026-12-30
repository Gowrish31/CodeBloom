const env = require('./config/env');
const { connectDatabase } = require('./config/db');
const app = require('./app');

if (!env.jwt.secret) {
  console.error('[config] SECRET is missing. Set it in Backend/.env before starting the server.');
  process.exit(1);
}
if (env.jwt.secret.length < 32) console.warn('[config] SECRET is short. Use at least 32 random characters.');
if (!env.gemini.apiKey) console.warn('[config] GEMINI_API_KEY is not set. Course generation is unavailable.');
if (!env.youtube.apiKey) console.warn('[config] YOUTUBE_API_KEY is not set. Video results are unavailable.');

connectDatabase(env.mongoUri);

app.listen(env.port, (err) => {
  if (err) {
    console.error(`[server] Could not start: ${err.message}`);
    process.exit(1);
  }
  console.log(`[server] Running on http://localhost:${env.port}`);
});
