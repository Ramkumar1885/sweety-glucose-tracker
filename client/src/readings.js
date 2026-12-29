export const TIME_SLOTS = [
  { id: 'morning_fasting', label: 'Morning fasting' },
  { id: 'after_breakfast', label: 'After breakfast' },
  { id: 'after_lunch', label: 'After lunch' },
  { id: 'after_dinner', label: 'After dinner' },
];

export function slotLabel(id) {
  return TIME_SLOTS.find((slot) => slot.id === id)?.label ?? id;
}

// The user's local date as 'YYYY-MM-DD'.
export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// The server checks these rules again, plus the one-per-slot and four-per-day rules.
export function validateReading({ date, value }) {
  if (!date) return 'Date is required.';
  if (date > today()) return 'Date cannot be in the future.';
  if (!value.trim()) return 'Glucose value is required.';
  if (!/^-?\d+$/.test(value.trim())) return 'Glucose value must be a whole number.';
  if (Number(value) < 40 || Number(value) > 600) {
    return 'Glucose value must be between 40 and 600 mg/dl.';
  }
  return null;
}
