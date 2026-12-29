// Runs against the database in .env. It creates its own users and removes them afterwards.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db.js';
import { app } from '../src/app.js';
import { monthToDateRange, previousMonthRange, toDateString, today } from '../src/dates.js';

const PASSWORD = 'test-password';
const runId = Date.now();
const emails = [`test-a-${runId}@example.com`, `test-b-${runId}@example.com`];
let server;
let tokenA;
let tokenB;

async function api(method, path, { token, body } = {}) {
  const res = await fetch(`http://localhost:${server.address().port}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
}

const add = (token, date, timeSlot, value) =>
  api('POST', '/readings', { token, body: { date, timeSlot, value } });

before(async () => {
  await new Promise((resolve) => (server = app.listen(0, resolve)));
  const signups = [];
  for (const email of emails) {
    signups.push(await api('POST', '/auth/signup', { body: { name: 'Test', email, password: PASSWORD } }));
  }
  assert.deepEqual(signups.map((s) => s.status), [201, 201]);
  [tokenA, tokenB] = signups.map((s) => s.data.token);
});

after(async () => {
  await pool.query('DELETE FROM users WHERE email = ANY($1)', [emails]);
  await pool.end();
  server.close();
});

test('passwords are stored as bcrypt hashes', async () => {
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE email = $1', [emails[0]]);
  assert.match(rows[0].password_hash, /^\$2b\$10\$/);
});

test('sign up rejects a used email, login rejects a wrong password', async () => {
  const duplicate = await api('POST', '/auth/signup', {
    body: { name: 'Test', email: emails[0].toUpperCase(), password: PASSWORD },
  });
  assert.equal(duplicate.status, 409);

  const login = (password) => api('POST', '/auth/login', { body: { email: emails[0], password } });
  assert.equal((await login('wrong-password')).status, 401);
  assert.equal((await login(PASSWORD)).status, 200);
});

test('readings and reports need a valid token', async () => {
  assert.equal((await api('GET', '/readings')).status, 401);
  assert.equal((await api('GET', '/readings', { token: 'fake' })).status, 401);
  assert.equal((await api('GET', '/reports/daily')).status, 401);
});

test('add, edit and delete, with one reading per slot and four per day', async () => {
  const date = '2020-01-10';
  const first = await add(tokenA, date, 'morning_fasting', 100);
  assert.equal(first.status, 201);
  assert.equal(first.data.date, date);

  const sameSlot = await add(tokenA, date, 'morning_fasting', 110);
  assert.equal(sameSlot.status, 409);
  assert.match(sameSlot.data.error, /already have a reading for Morning fasting/);

  const second = await add(tokenA, date, 'after_breakfast', 120);
  const path = `/readings/${second.data.id}`;
  const edit = (timeSlot, value) =>
    api('PUT', path, { token: tokenA, body: { date, timeSlot, value } });
  assert.equal((await edit('after_breakfast', 125)).data.value, 125);
  assert.equal((await edit('morning_fasting', 125)).status, 409);
  assert.equal((await edit('after_breakfast', 601)).status, 400);

  await add(tokenA, date, 'after_lunch', 130);
  await add(tokenA, date, 'after_dinner', 140);
  const fifth = await add(tokenA, date, 'after_dinner', 150);
  assert.equal(fifth.status, 409);
  assert.match(fifth.data.error, /maximum of 4/);

  assert.equal((await api('DELETE', path, { token: tokenA })).status, 204);
  assert.equal((await api('DELETE', path, { token: tokenA })).status, 404);
});

test('two identical requests at once save only one reading', async () => {
  const results = await Promise.all([
    add(tokenA, '2020-02-01', 'after_lunch', 100),
    add(tokenA, '2020-02-01', 'after_lunch', 100),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test("users cannot see, edit or delete each other's readings", async () => {
  const { data } = await add(tokenA, '2020-03-01', 'after_lunch', 100);
  const body = { date: '2020-03-01', timeSlot: 'after_lunch', value: 200 };

  assert.deepEqual((await api('GET', '/readings', { token: tokenB })).data, []);
  assert.equal((await api('PUT', `/readings/${data.id}`, { token: tokenB, body })).status, 404);
  assert.equal((await api('DELETE', `/readings/${data.id}`, { token: tokenB })).status, 404);

  const mine = (await api('GET', '/readings', { token: tokenA })).data;
  assert.equal(mine.find((r) => r.id === data.id).value, 100);
});

test('reports use the right dates and round the average to 1 decimal', async () => {
  const report = async (path) => (await api('GET', `/reports/${path}`, { token: tokenB })).data;

  assert.deepEqual(await report('month-to-date'), {
    ...monthToDateRange(), count: 0, highest: null, lowest: null, average: null,
  });

  const previous = previousMonthRange();
  const [year, month] = previous.from.split('-').map(Number);
  await add(tokenB, toDateString(new Date(year, month - 1, 0)), 'after_lunch', 600); // two months ago
  await add(tokenB, previous.from, 'after_lunch', 80);
  await add(tokenB, previous.to, 'after_lunch', 91);
  await add(tokenB, today(), 'morning_fasting', 100);
  await add(tokenB, today(), 'after_breakfast', 101);
  await add(tokenB, today(), 'after_lunch', 101);

  const current = { count: 3, highest: 101, lowest: 100, average: 100.7 };
  assert.deepEqual(await report('daily'), { from: today(), to: today(), ...current });
  assert.deepEqual(await report('month-to-date'), { ...monthToDateRange(), ...current });
  assert.deepEqual(await report('previous-month'), {
    ...previous, count: 2, highest: 91, lowest: 80, average: 85.5,
  });
});
