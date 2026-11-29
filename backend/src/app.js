const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const leavePolicyRoutes = require('./routes/leavePolicy.routes');
const leaveBalanceRoutes = require('./routes/leaveBalance.routes');
const leaveApplicationRoutes = require('./routes/leaveApplication.routes');
const absenceRoutes = require('./routes/absence.routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Enable trust proxy for Render reverse proxies (enables correct HTTPS/req.secure detection)
app.set('trust proxy', 1);

// Allowed Origins for CORS credentials
const configuredClientUrl = process.env.CLIENT_URL ? process.env.CLIENT_URL.trim().replace(/\/+$/, '') : null;

const allowedOrigins = [
  'https://faculty-leave-balance-register.onrender.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

if (configuredClientUrl && !allowedOrigins.includes(configuredClientUrl)) {
  allowedOrigins.push(configuredClientUrl);
}

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, curl, Postman, health check monitoring)
    if (!origin) {
      return callback(null, true);
    }
    const cleanOrigin = origin.trim().replace(/\/+$/, '');
    if (allowedOrigins.includes(cleanOrigin) || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // In local development, allow any localhost port
    if (process.env.NODE_ENV !== 'production' && origin.startsWith('http://localhost:')) {
      return callback(null, true);
    }
    return callback(new Error(`CORS Error: Origin ${origin} not allowed by Access-Control-Allow-Origin.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Middleware for parsing cookies
app.use(cookieParser());

// Middleware for parsing JSON bodies
app.use(express.json());

// Middleware for parsing URL-encoded bodies
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/leave-policy', leavePolicyRoutes);
app.use('/api/leave-balances', leaveBalanceRoutes);
app.use('/api/leave-applications', leaveApplicationRoutes);
app.use('/api/absences', absenceRoutes);

// Root greeting / fallback
app.get('/', (req, res) => {
  res.json({
    message: 'Faculty Leave Balance Register API. Use /api/health for system status.',
  });
});

// 404 Handler
app.use(notFoundHandler);

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
