import cors from 'cors';
import express from 'express';
import ratesRouter from './routes/rates.js';
import vesselsRouter from './routes/vessels.js';

const app = express();

const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
  : true;

app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/vessels', vesselsRouter);
app.use('/api/rates', ratesRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error.' });
});

export default app;
