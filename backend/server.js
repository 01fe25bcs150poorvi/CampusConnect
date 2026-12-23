
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connect = require('./config/db');

const app = express();

// Validate required secrets early
if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET environment variable.');
  process.exit(1);
}

// Allowed CORS origins (production Vercel frontend + local dev + optional CLIENT_URL list)
const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');

const allowedOrigins = new Set([
  'https://campusconnect-lime-omega.vercel.app',
  'http://localhost:5173',
  ...(process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean)
]);

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (health checks, curl, server-to-server)
    if (!origin) return callback(null, true);

    if (allowedOrigins.has(normalizeOrigin(origin))) {
      return callback(null, true);
    }

    return callback(Object.assign(new Error('Not allowed by CORS'), { status: 403 }));
  }
}));

app.use(express.json());

// Health-check endpoint (no secrets exposed)
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;

  res.status(dbConnected ? 200 : 503).json({
    status: 'ok',
    database: dbConnected ? 'connected' : 'disconnected'
  });
});

// API routes
app.use('/api', require('./routes/api'));

// Error handling
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: Object.values(err.errors).map(x => x.message).join(', ')
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'Already exists' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    message: err.status ? err.message : 'Server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Start server after database connection
const PORT = process.env.PORT || 5000;

connect()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`API running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });
