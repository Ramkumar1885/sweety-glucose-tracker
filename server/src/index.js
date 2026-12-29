import { pool } from './db.js';
import { app } from './app.js';

const PORT = process.env.PORT || 4000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

try {
  await pool.query('SELECT 1');
} catch (err) {
  console.error('Could not connect to PostgreSQL. Check DATABASE_URL.', err.message);
  process.exit(1);
}

app.listen(PORT, (err) => {
  if (err) {
    console.error(`Could not start the API: ${err.message}`);
    process.exit(1);
  }
  console.log(`API running on http://localhost:${PORT}`);
});
