import { WEEKDAY_LABELS, addDays, endOfMonth, startOfMonth, startOfWeek, toDateKey } from './date.js';
import { formatCurrency, formatMinutes } from './format.js';

const sum = (items, pick) => items.reduce((total, item) => total + (Number(pick(item)) || 0), 0);
const sumMinutes = (items) => sum(items, (item) => item.durationMinutes);

const timestampMs = (value) => value?.toMillis?.() ?? 0;

function buildRecentActivity({ transactions = [], exercises = [], sessions = [] }, currency, limit = 6) {
  const items = [
    ...transactions.map((t) => ({
      id: `tx-${t.id}`,
      kind: t.type === 'income' ? 'income' : 'expense',
      title: t.title || 'Untitled',
      subtitle: t.category || '',
      value: formatCurrency(t.amount, currency),
      date: t.date,
      sort: timestampMs(t.createdAt),
    })),
    ...exercises.map((e) => ({
      id: `ex-${e.id}`,
      kind: 'exercise',
      title: e.name || 'Exercise',
      subtitle: e.type || '',
      value: formatMinutes(e.durationMinutes),
      date: e.date,
      sort: timestampMs(e.createdAt),
    })),
    ...sessions.map((s) => ({
      id: `st-${s.id}`,
      kind: 'study',
      title: s.topic || 'Study session',
      subtitle: s.subjectName || '',
      value: formatMinutes(s.durationMinutes),
      date: s.date,
      sort: timestampMs(s.createdAt),
    })),
  ];
  return items.sort((a, b) => b.sort - a.sort).slice(0, limit);
}

export function buildDashboardStats({ settings, transactions, exercises, sessions, recent }, now = new Date()) {
  const today = toDateKey(now);
  const monthStart = toDateKey(startOfMonth(now));
  const monthEnd = toDateKey(endOfMonth(now));
  const weekStart = startOfWeek(now);

  const todayTx = transactions.filter((t) => t.date === today);
  const monthTx = transactions.filter((t) => t.date >= monthStart && t.date <= monthEnd);
  const monthExpenses = monthTx.filter((t) => t.type === 'expense');
  const monthIncome = monthTx.filter((t) => t.type === 'income');

  const income = sum(monthIncome, (t) => t.amount);
  const expense = sum(monthExpenses, (t) => t.amount);

  const week = Array.from({ length: 7 }, (_, i) => {
    const key = toDateKey(addDays(weekStart, i));
    return {
      label: WEEKDAY_LABELS[i],
      key,
      exercise: sumMinutes(exercises.filter((e) => e.date === key)),
      study: sumMinutes(sessions.filter((s) => s.date === key)),
    };
  });

  const totalsByCategory = {};
  monthExpenses.forEach((t) => {
    const name = t.category || 'Other';
    totalsByCategory[name] = (totalsByCategory[name] || 0) + (Number(t.amount) || 0);
  });
  const categories = Object.entries(totalsByCategory)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  const budget = Number(settings.monthlyBudget) || 0;

  return {
    today: {
      expense: sum(todayTx.filter((t) => t.type === 'expense'), (t) => t.amount),
      exerciseMinutes: sumMinutes(exercises.filter((e) => e.date === today)),
      studyMinutes: sumMinutes(sessions.filter((s) => s.date === today)),
    },
    month: {
      income,
      expense,
      net: income - expense,
      budget,
      hasBudget: budget > 0,
      budgetUsedPercent: budget > 0 ? Math.round((expense / budget) * 100) : 0,
    },
    week,
    weekExerciseMinutes: sum(week, (d) => d.exercise),
    weekStudyMinutes: sum(week, (d) => d.study),
    categories,
    recent: buildRecentActivity(recent, settings.currency || 'INR'),
  };
}
