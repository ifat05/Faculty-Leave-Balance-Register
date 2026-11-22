const mongoose = require('mongoose');

/**
 * Connect to MongoDB database
 * Handles missing URI, successful connection, and connection errors gracefully
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.trim() === '' || uri === 'mongodb_connection_string') {
    console.warn('\n⚠️ [Database Warning] MONGODB_URI is not configured in .env.');
    console.warn('ℹ️  Express server is running, but database features remain disconnected until a valid URI is provided.\n');
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`\n✅ [MongoDB Connected] Host: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error('\n❌ [MongoDB Connection Error]', error.message);
    console.error('ℹ️  The server will continue running. Check your MONGODB_URI and network access rules.\n');
    return false;
  }
};

/**
 * Get current database connection status
 * @returns {string} Status of the connection
 */
const getDatabaseStatus = () => {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.trim() === '' || uri === 'mongodb_connection_string') {
    return 'not configured';
  }

  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return states[mongoose.connection.readyState] || 'disconnected';
};

module.exports = {
  connectDB,
  getDatabaseStatus,
};
