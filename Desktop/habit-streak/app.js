const express = require('express');
require('./db');

const authRoutes = require('./routes/auth');
const habitRoutes = require('./routes/habits');

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/habits', habitRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }

  return res.status(statusCode).json({
    error: err.message || 'Request failed',
    ...(err.fields ? { fields: err.fields } : {}),
  });
});

module.exports = app;
