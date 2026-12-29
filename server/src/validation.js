import { today } from './dates.js';

export const TIME_SLOTS = {
  morning_fasting: 'Morning fasting',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

export const MAX_READINGS_PER_DAY = 4;

// Each function returns an error message, or null when the input is valid.

export function validateDate(date) {
  if (!date) return 'Date is required.';
  if (!isRealDate(date)) return 'Date is not valid.';
  if (date > today()) return 'Date cannot be in the future.';
  return null;
}

function isRealDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  // The second check rejects dates such as 2026-02-30, and the year 0000.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date) && date >= '0001';
}

export function validateValue(value) {
  if (value === undefined || value === null || value === '') return 'Glucose value is required.';
  if (!Number.isInteger(value)) return 'Glucose value must be a whole number.';
  if (value < 40 || value > 600) return 'Glucose value must be between 40 and 600 mg/dl.';
  return null;
}

export function validateReading({ date, timeSlot, value }) {
  const dateError = validateDate(date);
  if (dateError) return dateError;
  if (!timeSlot) return 'Time slot is required.';
  if (!Object.hasOwn(TIME_SLOTS, timeSlot)) return 'Time slot is not valid.';
  return validateValue(value);
}

export function validateSignup({ name, email, password }) {
  if (typeof name !== 'string' || !name.trim()) return 'Name is required.';
  if (name.trim().length > 100) return 'Name must be 100 characters or less.';
  if (typeof email !== 'string' || !email.trim()) return 'Email is required.';
  if (email.trim().length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Enter a valid email address.';
  }
  if (typeof password !== 'string' || !password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  // bcrypt ignores everything after 72 bytes.
  if (Buffer.byteLength(password) > 72) return 'Password is too long (maximum 72 characters).';
  return null;
}
