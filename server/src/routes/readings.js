import { Router } from 'express';
import { pool } from '../db.js';
import { MAX_READINGS_PER_DAY, TIME_SLOTS, validateReading } from '../validation.js';

const router = Router();

const COLUMNS = 'id, reading_date AS "date", time_slot AS "timeSlot", value';

// Checks the user's other readings on that day. Returns an error message or null.
async function findDayConflict(userId, { date, timeSlot }, ignoreId = 0) {
  const { rows } = await pool.query(
    'SELECT time_slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
    [userId, date, ignoreId]
  );
  if (rows.length >= MAX_READINGS_PER_DAY) {
    return `This date already has the maximum of ${MAX_READINGS_PER_DAY} readings.`;
  }
  if (rows.some((row) => row.time_slot === timeSlot)) {
    return `You already have a reading for ${TIME_SLOTS[timeSlot]} on this date.`;
  }
  return null;
}

router.param('id', (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) return res.status(404).json({ error: 'Reading not found.' });
  next();
});

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM readings WHERE user_id = $1
     ORDER BY reading_date DESC,
       array_position(ARRAY['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'], time_slot::text)`,
    [req.userId]
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const input = req.body ?? {};
  const error = validateReading(input);
  if (error) return res.status(400).json({ error });

  const conflict = await findDayConflict(req.userId, input);
  if (conflict) return res.status(409).json({ error: conflict });

  const { rows } = await pool.query(
    `INSERT INTO readings (user_id, reading_date, time_slot, value)
     VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
    [req.userId, input.date, input.timeSlot, input.value]
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', async (req, res) => {
  const input = req.body ?? {};
  const error = validateReading(input);
  if (error) return res.status(400).json({ error });

  const conflict = await findDayConflict(req.userId, input, req.params.id);
  if (conflict) return res.status(409).json({ error: conflict });

  const { rows } = await pool.query(
    `UPDATE readings SET reading_date = $1, time_slot = $2, value = $3
     WHERE id = $4 AND user_id = $5 RETURNING ${COLUMNS}`,
    [input.date, input.timeSlot, input.value, req.params.id, req.userId]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Reading not found.' });
  res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.userId,
  ]);
  if (!rowCount) return res.status(404).json({ error: 'Reading not found.' });
  res.status(204).end();
});

export default router;
