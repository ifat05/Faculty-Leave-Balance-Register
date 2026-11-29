const mongoose = require('mongoose');

let lastConnectionError = null;
let retryCount = 0;
const MAX_RETRIES = 5;
const RETRY_INTERVAL_MS = 5000;

/**
 * Connect to MongoDB database
 * Handles missing URI, successful connection, and connection errors gracefully
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri || uri.trim() === '' || uri === 'mongodb_connection_string') {
    lastConnectionError = new Error('MONGODB_URI environment variable is not configured.');
    console.warn('\n⚠️ [Database Warning] MONGODB_URI is not configured in environment variables.');
    console.warn('ℹ️  Express server is running, but database features remain disconnected until a valid URI is provided.\n');
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    });
    lastConnectionError = null;
    retryCount = 0;
    console.log(`\n✅ [MongoDB Connected] Host: ${conn.connection.host}`);
    return true;
  } catch (error) {
    lastConnectionError = error;
    console.error('\n❌ [MongoDB Connection Error]', error.message);
    console.error('ℹ️  Check MONGODB_URI, credentials, and ensure MongoDB Atlas Network Access has 0.0.0.0/0 allowed.\n');

    // Auto-retry in background if initial startup connection failed
    if (retryCount < MAX_RETRIES) {
      retryCount++;
      console.log(`🔄 [MongoDB Reconnect] Scheduling retry attempt ${retryCount}/${MAX_RETRIES} in ${RETRY_INTERVAL_MS / 1000}s...`);
      setTimeout(() => {
        if (mongoose.connection.readyState !== 1) {
          connectDB();
        }
      }, RETRY_INTERVAL_MS);
    }

    return false;
  }
};

/**
 * Get current database connection status
 * @returns {object} Status details of the connection
 */
const getDatabaseStatus = () => {
  const uri = process.env.MONGODB_URI;
  const isConfigured = Boolean(uri && uri.trim() !== '' && uri !== 'mongodb_connection_string');

  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return {
    status: isConfigured ? (states[mongoose.connection.readyState] || 'disconnected') : 'not configured',
    readyState: mongoose.connection.readyState,
    configured: isConfigured,
    host: mongoose.connection.host || null,
    lastError: lastConnectionError ? (lastConnectionError.message || String(lastConnectionError)) : null,
  };
};

module.exports = {
  connectDB,
  getDatabaseStatus,
};
