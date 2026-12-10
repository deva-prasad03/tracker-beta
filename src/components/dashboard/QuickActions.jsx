import { Link } from 'react-router-dom';
import { BookOpen, Dumbbell, Plus, Wallet } from 'lucide-react';

const ACTIONS = [
  { to: '/expenses?new=1', label: 'Add expense', icon: Wallet, tone: 'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400' },
  { to: '/exercise?new=1', label: 'Log exercise', icon: Dumbbell, tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400' },
  { to: '/study?new=1', label: 'Log study session', icon: BookOpen, tone: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 dark:text-indigo-400' },
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {ACTIONS.map(({ to, label, icon: Icon, tone }) => (
        <Link
          key={to}
          to={to}
          className="card flex items-center gap-3 py-4 hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
            <Icon className="h-4 w-4" />
          </span>
          <span className="flex-1 text-sm font-medium">{label}</span>
          <Plus className="h-4 w-4 text-slate-400" />
        </Link>
      ))}
    </div>
  );
}
