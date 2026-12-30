const mongoose = require('mongoose');

const RETRY_DELAY_MS = 15000;

// Fail straight away when disconnected instead of queueing queries for 10s.
mongoose.set('bufferCommands', false);

const isConnected = () => mongoose.connection.readyState === 1;

// Keeps retrying the first connection, so the API recovers without a restart
// once the database becomes reachable. Mongoose handles later reconnects itself.
async function connectDatabase(uri) {
  if (!uri) {
    console.warn('[db] MONGO_URI is not set. Accounts and saved courses are unavailable.');
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log('[db] Connected to MongoDB');
  } catch (err) {
    console.error(`[db] Connection failed: ${err.message.replace(/\/\/[^@\s]+@/g, '//***@')}`);
    console.error(`[db] Retrying in ${RETRY_DELAY_MS / 1000}s`);
    setTimeout(() => connectDatabase(uri), RETRY_DELAY_MS).unref();
  }
}

module.exports = { connectDatabase, isConnected };
