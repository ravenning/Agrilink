require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const connectDB = require('../config/db');
const setupSocket = require('./socket');

// ── APP SETUP ──────────────────────────────────────────────────────────────
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || ['http://localhost:3000', 'http://localhost:5173'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// ── DATABASE ───────────────────────────────────────────────────────────────
connectDB();

// ── MIDDLEWARE ─────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Request logger (dev mode)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const color = res.statusCode >= 400 ? '\x1b[31m' : '\x1b[32m';
      console.log(`${color}${req.method} ${req.path} ${res.statusCode} — ${duration}ms\x1b[0m`);
    });
    next();
  });
}

// ── SOCKET.IO ──────────────────────────────────────────────────────────────
setupSocket(io);
app.set('io', io); // Make io accessible in route handlers

// ── ROUTES ─────────────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/lands', require('./routes/lands'));
app.use('/api/contracts', require('./routes/contracts'));
app.use('/api/gps', require('./routes/gps'));
app.use('/api/admin', require('./routes/admin'));

// ── HEALTH CHECK ───────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'AgriLink API',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date(),
    uptime: Math.round(process.uptime()) + 's'
  });
});

// API docs summary
app.get('/api', (req, res) => {
  res.json({
    name: '🌾 AgriLink REST API',
    version: '1.0.0',
    description: 'Land Marketplace API connecting Nigerian Farmers and Landowners',
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Register (farmer or landowner)',
        'POST /api/auth/login': 'Login & get JWT token',
        'GET  /api/auth/me': 'Get current user [auth]',
        'PUT  /api/auth/profile': 'Update profile [auth]',
        'PUT  /api/auth/change-password': 'Change password [auth]'
      },
      lands: {
        'GET  /api/lands': 'Browse lands (filters: status, soilType, state, price)',
        'GET  /api/lands/nearby?lat=&lng=&radius=': 'GPS-based nearby search',
        'GET  /api/lands/my': 'My land listings [landowner]',
        'GET  /api/lands/:id': 'Land details',
        'POST /api/lands': 'List new land [landowner]',
        'PUT  /api/lands/:id': 'Update land [owner]',
        'DEL  /api/lands/:id': 'Delete land [owner]'
      },
      contracts: {
        'GET  /api/contracts': 'My contracts [auth]',
        'GET  /api/contracts/:id': 'Contract details [auth]',
        'POST /api/contracts': 'Request land contract [farmer]',
        'PUT  /api/contracts/:id/approve': 'Approve contract [landowner]',
        'PUT  /api/contracts/:id/reject': 'Reject contract [landowner]',
        'PUT  /api/contracts/:id/complete': 'Complete contract [auth]',
        'POST /api/contracts/:id/dispute': 'File dispute [auth]',
        'PUT  /api/contracts/:id/resolve-dispute': 'Resolve dispute [admin]',
        'POST /api/contracts/:id/payment': 'Record payment [farmer]'
      },
      admin: {
        'GET  /api/admin/stats': 'Platform statistics [admin]',
        'GET  /api/admin/users': 'All users [admin]',
        'PUT  /api/admin/users/:id/suspend': 'Suspend/unsuspend user [admin]',
        'PUT  /api/admin/lands/:id/verify': 'Verify land listing [admin]',
        'GET  /api/admin/disputes': 'All disputes [admin]',
        'GET  /api/admin/activity': 'Recent activity [admin]'
      },
      socket: {
        'gps_update': 'Send GPS coordinates { landId, latitude, longitude, accuracy }',
        'send_message': 'Message { recipientId, contractId, message }',
        'watch_land': 'Subscribe to land updates { landId }',
        'join_contract': 'Join contract room { contractId }'
      }
    }
  });
});

// ── ERROR HANDLER ──────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server error:', err);

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ success: false, message: 'Validation error', errors: messages });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({ success: false, message: `${field} already exists.` });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid ID format.' });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error.',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` });
});

// ── START SERVER ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log('\n╔═══════════════════════════════════════════════╗');
  console.log(`║  🌾  AgriLink API  —  Port ${PORT}               ║`);
  console.log('╚═══════════════════════════════════════════════╝');
  console.log(`\n  📡  API:      http://localhost:${PORT}/api`);
  console.log(`  🏥  Health:   http://localhost:${PORT}/api/health`);
  console.log(`  🌍  Env:      ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = { app, server, io };
