require('dotenv').config();
const express = require('express'), cors = require('cors');
const connect = require('./config/db');
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use('/api', require('./routes/api'));
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((e, req, res, next) => {
  if (e.name === 'ValidationError') return res.status(400).json({ message: Object.values(e.errors).map(x => x.message).join(', ') });
  if (e.code === 11000) return res.status(409).json({ message: 'Already exists' });
  if (e.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  console.error(e); res.status(e.status || 500).json({ message: e.status ? e.message : 'Server error' });
});
connect().then(() => app.listen(process.env.PORT || 5000, () => console.log('API on port ' + (process.env.PORT || 5000))))
  .catch(e => { console.error('DB error', e.message); process.exit(1); });
