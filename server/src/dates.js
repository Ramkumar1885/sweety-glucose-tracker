// All dates are 'YYYY-MM-DD' text, which also sorts and compares correctly.
export function toDateString(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function today() {
  return toDateString(new Date());
}

export function monthToDateRange(now = new Date()) {
  return {
    from: toDateString(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: toDateString(now),
  };
}

export function previousMonthRange(now = new Date()) {
  return {
    from: toDateString(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    // Day 0 of this month is the last day of the previous month.
    to: toDateString(new Date(now.getFullYear(), now.getMonth(), 0)),
  };
}
