require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { startCron } = require('./cron');

for (const k of ['MONGO_URI', 'JWT_SECRET', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'CLIENT_URL', 'SERVER_URL'])
  if (!process.env[k]) { console.error(`Missing env var ${k}. Copy .env.example to .env`); process.exit(1); }

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json({ limit: '50kb' }));
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'unavailable',
    database: connected ? 'connected' : 'disconnected',
  });
});
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 }), require('./auth'));
app.use('/api', require('./shop'));
app.use('/api/admin', require('./admin'));

app.use((err, req, res, next) => {
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid id' });
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side' });
});

mongoose.connect(process.env.MONGO_URI).then(() => {
  startCron();
  app.listen(process.env.PORT || 5000, () => console.log('API ready'));
}).catch((error) => {
  console.error(`MongoDB connection failed (${error.name || 'Error'}). Check MONGO_URI and database network access.`);
  process.exit(1);
});
