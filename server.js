const path = require('path');
const express = require('express');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Middleware for static assets and future API payloads
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Homepage route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Planned module route slugs (redirecting cleanly to homepage preview until built)
const plannedModuleSlugs = [
  'login',
  'register',
  'dashboard',
  'clubs',
  'study-partners',
  'mentorship',
  'support',
  'feedback',
  'admin',
];

plannedModuleSlugs.forEach((slug) => {
  app.get(`/${slug}`, (req, res) => {
    res.redirect(`/?module=${encodeURIComponent(slug)}`);
  });
});

// Health endpoint for server verification
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'CampusConnect', phase: 'homepage' });
});

app.listen(PORT, () => {
  console.log(`CampusConnect server running at http://localhost:${PORT}`);
});
