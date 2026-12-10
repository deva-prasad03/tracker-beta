import { addDays, endOfMonth, endOfWeek, startOfMonth, startOfWeek, toDateKey } from './date.js';

export const sumBy = (items, pick) => items.reduce((total, item) => total + (Number(pick(item)) || 0), 0);

export function totalsByDay(items, valueKey) {
  return items.reduce((map, item) => {
    if (item.date) map[item.date] = (map[item.date] || 0) + (Number(item[valueKey]) || 0);
    return map;
  }, {});
}

export function sumInRange(items, start, end, valueKey) {
  return sumBy(items.filter((i) => i.date >= start && i.date <= end), (i) => i[valueKey]);
}

export function periodBounds(now = new Date()) {
  return {
    today: toDateKey(now),
    weekStart: toDateKey(startOfWeek(now)),
    weekEnd: toDateKey(endOfWeek(now)),
    monthStart: toDateKey(startOfMonth(now)),
    monthEnd: toDateKey(endOfMonth(now)),
  };
}

// Counts consecutive days, ending today, that meet the goal. If today's goal is
// not yet met, the streak is counted from yesterday so it isn't broken mid-day.
export function computeStreak(totals, goal, now = new Date()) {
  const threshold = goal > 0 ? goal : 1;
  const meets = (date) => (totals[toDateKey(date)] || 0) >= threshold;
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!meets(cursor)) cursor = addDays(cursor, -1);
  let streak = 0;
  while (streak < 3650 && meets(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function lastNDays(totals, days, now = new Date()) {
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(now, i - (days - 1));
    const key = toDateKey(date);
    return { key, label: String(date.getDate()), value: totals[key] || 0 };
  });
}

export function filterTransactions(items, { query, type, category, from, to }) {
  const q = query.trim().toLowerCase();
  return items.filter((t) => {
    if (type !== 'all' && t.type !== type) return false;
    if (category !== 'all' && t.category !== category) return false;
    if (from && t.date < from) return false;
    if (to && t.date > to) return false;
    if (!q) return true;
    return [t.title, t.category, t.description, t.paymentMethod].some((v) => (v || '').toLowerCase().includes(q));
  });
}

// Expects items already sorted by date (descending), as returned by Firestore.
export function groupByDate(items) {
  const groups = [];
  const index = {};
  items.forEach((item) => {
    if (!(item.date in index)) {
      index[item.date] = groups.length;
      groups.push({ date: item.date, items: [] });
    }
    groups[index[item.date]].items.push(item);
  });
  return groups;
}

export function monthlyIncomeExpense(transactions, now = new Date(), months = 6) {
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const prefix = toDateKey(d).slice(0, 7);
    const inMonth = transactions.filter((t) => t.date?.startsWith(prefix));
    return {
      label: d.toLocaleDateString('en-IN', { month: 'short' }),
      income: sumBy(inMonth.filter((t) => t.type === 'income'), (t) => t.amount),
      expense: sumBy(inMonth.filter((t) => t.type === 'expense'), (t) => t.amount),
    };
  });
}
