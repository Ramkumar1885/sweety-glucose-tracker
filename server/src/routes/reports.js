import { Router } from 'express';
import { pool } from '../db.js';
import { monthToDateRange, previousMonthRange, today } from '../dates.js';
import { validateDate } from '../validation.js';

const router = Router();

async function sendReport(req, res, { from, to }) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count, MAX(value) AS highest, MIN(value) AS lowest,
            ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [req.userId, from, to]
  );
  // With no readings, count is 0 and the other three are null.
  res.json({ from, to, ...rows[0] });
}

router.get('/daily', async (req, res) => {
  const date = req.query.date ?? today();
  const error = validateDate(date);
  if (error) return res.status(400).json({ error });
  await sendReport(req, res, { from: date, to: date });
});

router.get('/month-to-date', (req, res) => sendReport(req, res, monthToDateRange()));

router.get('/previous-month', (req, res) => sendReport(req, res, previousMonthRange()));

export default router;
