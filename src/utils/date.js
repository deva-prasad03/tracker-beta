// Dates are stored in Firestore as local "YYYY-MM-DD" strings. This keeps day
// boundaries correct for the user's timezone and makes range queries simple.
const pad = (n) => String(n).padStart(2, '0');

export const toDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseDateKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

export const startOfMonth = (date = new Date()) => new Date(date.getFullYear(), date.getMonth(), 1);

export const endOfMonth = (date = new Date()) => new Date(date.getFullYear(), date.getMonth() + 1, 0);

// Weeks start on Monday.
export const startOfWeek = (date = new Date()) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
};

export const endOfWeek = (date = new Date()) => addDays(startOfWeek(date), 6);

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const isValidDateKey = (key) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return false;
  return toDateKey(parseDateKey(key)) === key;
};
