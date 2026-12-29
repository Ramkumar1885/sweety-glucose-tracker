import bcrypt from 'bcrypt';
import { pool } from '../src/db.js';
import { toDateString } from '../src/dates.js';
import { TIME_SLOTS } from '../src/validation.js';

const DEMO = { name: 'Demo User', email: 'demo@example.com', password: 'Demo@1234' };
const DAYS = 61; // always covers the whole previous month
const BASE_VALUES = {
  morning_fasting: 95,
  after_breakfast: 140,
  after_lunch: 150,
  after_dinner: 145,
};

const passwordHash = await bcrypt.hash(DEMO.password, 10);
const { rows } = await pool.query(
  `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
   ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
   RETURNING id`,
  [DEMO.name, DEMO.email, passwordHash]
);
const userId = rows[0].id;

// Start again from the sample data each time the script runs.
await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

const now = new Date();
let count = 0;
for (let daysAgo = 0; daysAgo <= DAYS; daysAgo++) {
  const date = toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo));
  // Today gets two readings, so there are free slots to try the form with.
  const slots = Object.keys(TIME_SLOTS).slice(0, daysAgo === 0 ? 2 : 4);
  for (const [index, slot] of slots.entries()) {
    const value = BASE_VALUES[slot] + ((daysAgo * 7 + index * 11) % 31) - 12;
    await pool.query(
      'INSERT INTO readings (user_id, reading_date, time_slot, value) VALUES ($1, $2, $3, $4)',
      [userId, date, slot, value]
    );
    count++;
  }
}

await pool.end();
console.log(`Added ${count} sample readings. Log in with ${DEMO.email} / ${DEMO.password}`);
