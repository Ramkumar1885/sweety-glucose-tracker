import test from 'node:test';
import assert from 'node:assert/strict';
import { monthToDateRange, previousMonthRange, toDateString } from '../src/dates.js';
import { validateDate, validateSignup, validateValue } from '../src/validation.js';

test('glucose value must be a whole number from 40 to 600', () => {
  assert.match(validateValue(''), /required/);
  assert.match(validateValue(undefined), /required/);
  assert.match(validateValue(99.5), /whole number/);
  assert.match(validateValue('abc'), /whole number/);
  assert.match(validateValue(39), /between 40 and 600/);
  assert.match(validateValue(601), /between 40 and 600/);
  assert.equal(validateValue(40), null);
  assert.equal(validateValue(600), null);
});

test('date must be real and not in the future', () => {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  assert.match(validateDate(''), /required/);
  assert.match(validateDate('2026-02-30'), /not valid/);
  assert.match(validateDate('01/02/2026'), /not valid/);
  assert.match(validateDate(toDateString(tomorrow)), /future/);
  assert.equal(validateDate(toDateString(now)), null);
});

test('sign up details are checked', () => {
  const valid = { name: 'Asha', email: 'asha@example.com', password: 'longenough' };
  assert.equal(validateSignup(valid), null);
  assert.match(validateSignup({ ...valid, name: ' ' }), /Name is required/);
  assert.match(validateSignup({ ...valid, email: 'asha' }), /valid email/);
  assert.match(validateSignup({ ...valid, password: 'short' }), /at least 8/);
});

test('month ranges handle year ends and leap years', () => {
  const march = new Date(2028, 2, 15);
  assert.deepEqual(monthToDateRange(march), { from: '2028-03-01', to: '2028-03-15' });
  assert.deepEqual(previousMonthRange(march), { from: '2028-02-01', to: '2028-02-29' });
  assert.deepEqual(previousMonthRange(new Date(2027, 0, 31)), { from: '2026-12-01', to: '2026-12-31' });
});
