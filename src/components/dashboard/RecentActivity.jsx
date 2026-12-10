import { Activity, ArrowDownRight, ArrowUpRight, BookOpen, Dumbbell } from 'lucide-react';
import EmptyState from '../EmptyState.jsx';
import { formatDate } from '../../utils/format.js';
import { parseDateKey } from '../../utils/date.js';

const ICONS = {
  income: ArrowUpRight,
  expense: ArrowDownRight,
  exercise: Dumbbell,
  study: BookOpen,
};

const TONES = {
  income: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400',
  expense: 'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400',
  exercise: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400',
  study: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 dark:text-indigo-400',
};

export default function RecentActivity({ items }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity yet"
        description="Your expenses, workouts and study sessions will appear here."
      />
    );
  }

  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        const subtitle = [item.subtitle, item.date ? formatDate(parseDateKey(item.date)) : '']
          .filter(Boolean)
          .join(' · ');
        return (
          <li key={item.id} className="flex items-center gap-3 py-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONES[item.kind]}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item.title}</p>
              <p className="truncate text-xs text-slate-500">{subtitle}</p>
            </div>
            <span className="shrink-0 text-sm font-semibold">{item.value}</span>
          </li>
        );
      })}
    </ul>
  );
}
