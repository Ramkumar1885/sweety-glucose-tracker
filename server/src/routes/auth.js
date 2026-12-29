import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { validateSignup } from '../validation.js';

const router = Router();

function sendSession(res, status, user) {
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.status(status).json({ token, user: { name: user.name, email: user.email } });
}

router.post('/signup', async (req, res) => {
  const input = req.body ?? {};
  const error = validateSignup(input);
  if (error) return res.status(400).json({ error });

  const passwordHash = await bcrypt.hash(input.password, 10);
  // A duplicate email is caught by the unique constraint, see the error handler in app.js.
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
    [input.name.trim(), input.email.trim().toLowerCase(), passwordHash]
  );
  sendSession(res, 201, rows[0]);
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [
    email.trim().toLowerCase(),
  ]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  sendSession(res, 200, user);
});

export default router;
