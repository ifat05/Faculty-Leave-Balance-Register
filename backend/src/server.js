const dotenv = require('dotenv');

// Load environment variables from .env file
dotenv.config();

const app = require('./app');
const { connectDB } = require('./config/db');
const { startScheduler, stopScheduler } = require('./jobs/reminderScheduler');

const PORT = process.env.PORT || 5000;

// Initialize Server
const startServer = async () => {
  // Connect to MongoDB (handles missing URI and errors gracefully)
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`\n=================================================`);
    console.log(`🚀 Faculty Leave Balance Register API`);
    console.log(`📡 Server running on http://localhost:${PORT}`);
    console.log(`🩺 Health check:   http://localhost:${PORT}/api/health`);
    console.log(`🌍 Environment:    ${process.env.NODE_ENV || 'development'}`);
    console.log(`✉️  Email Service:  Gmail SMTP (${process.env.EMAIL_USER ? 'Configured' : 'Not Configured'})`);
    console.log(`=================================================\n`);

    // Start Phase 5 background reminder scheduler and reconciliation worker
    startScheduler();
  });

  // Graceful shutdown handling
  const shutdown = () => {
    console.log('\n🛑 Shutting down server gracefully...');
    stopScheduler();
    server.close(() => {
      console.log('✅ Server terminated.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer();
