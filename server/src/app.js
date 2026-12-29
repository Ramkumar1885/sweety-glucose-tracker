import express from 'express';
import authRoutes from './routes/auth.js';
import readingRoutes from './routes/readings.js';
import reportRoutes from './routes/reports.js';
import { requireAuth } from './requireAuth.js';

export const app = express();

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/readings', requireAuth, readingRoutes);
app.use('/api/reports', requireAuth, reportRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' });
  }
  if (err.constraint === 'users_email_unique') {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  // Two identical requests at the same moment can both pass the check in the route.
  if (err.constraint === 'readings_slot_unique') {
    return res.status(409).json({ error: 'You already have a reading for this time slot on this date.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});
