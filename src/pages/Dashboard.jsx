import { useMemo } from 'react';
import { BookOpen, Dumbbell, Wallet } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ChartCard from '../components/dashboard/ChartCard.jsx';
import QuickActions from '../components/dashboard/QuickActions.jsx';
import WeeklyBarChart from '../components/dashboard/WeeklyBarChart.jsx';
import CategoryChart from '../components/dashboard/CategoryChart.jsx';
import RecentActivity from '../components/dashboard/RecentActivity.jsx';
import useDashboardData from '../hooks/useDashboardData.js';
import { useAuth } from '../context/AuthContext.jsx';
import { buildDashboardStats } from '../utils/dashboardStats.js';
import { formatCurrency, formatLongDate, formatMinutes } from '../utils/format.js';

function GoalFooter({ value, goal, tone }) {
  const pct = goal > 0 ? (value / goal) * 100 : 0;
  return (
    <div className="mt-4 space-y-1.5">
      <ProgressBar value={pct} tone={tone} />
      <p className="text-xs text-slate-400">
        {goal > 0 ? `${Math.round(pct)}% of ${formatMinutes(goal)} goal` : 'No goal set'}
      </p>
    </div>
  );
}

function Metric({ label, value, className = '' }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${className}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useDashboardData();
  const stats = useMemo(() => (data ? buildDashboardStats(data) : null), [data]);

  const firstName = (user?.displayName || user?.email || '').split(/[\s@]/)[0];
  const title = firstName ? `Welcome back, ${firstName}` : 'Welcome back';

  if (loading && !data) {
    return (
      <>
        <PageHeader title={title} subtitle={formatLongDate()} />
        <Spinner label="Loading your dashboard…" />
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        <PageHeader title={title} subtitle={formatLongDate()} />
        <div className="space-y-4">
          <Alert>{error}</Alert>
          <button onClick={reload} className="btn-primary">Try again</button>
        </div>
      </>
    );
  }

  const { settings } = data;
  const fmt = (value) => formatCurrency(value, settings.currency);
  const monthName = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <>
      <PageHeader
        title={title}
        subtitle={formatLongDate()}
        actions={
          <button onClick={reload} disabled={loading} className="btn-ghost">
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        }
      />

      {error && <div className="mb-4"><Alert>{error}</Alert></div>}

      <QuickActions />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Today's expenses" value={fmt(stats.today.expense)} icon={Wallet} accent="rose" hint="Spent today" />
        <StatCard
          label="Today's exercise"
          value={formatMinutes(stats.today.exerciseMinutes)}
          icon={Dumbbell}
          accent="emerald"
          footer={<GoalFooter value={stats.today.exerciseMinutes} goal={settings.dailyExerciseTarget} tone="emerald" />}
        />
        <StatCard
          label="Today's study"
          value={formatMinutes(stats.today.studyMinutes)}
          icon={BookOpen}
          accent="indigo"
          footer={<GoalFooter value={stats.today.studyMinutes} goal={settings.dailyStudyTarget} tone="indigo" />}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Monthly summary" subtitle={monthName}>
          <div className="grid grid-cols-3 gap-3">
            <Metric label="Income" value={fmt(stats.month.income)} className="text-emerald-600" />
            <Metric label="Expenses" value={fmt(stats.month.expense)} className="text-rose-600" />
            <Metric
              label="Net"
              value={fmt(stats.month.net)}
              className={stats.month.net >= 0 ? '' : 'text-rose-600'}
            />
          </div>

          <div className="mt-6">
            {stats.month.hasBudget ? (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">Budget used</span>
                  <span className="font-medium">
                    {fmt(stats.month.expense)} of {fmt(stats.month.budget)}
                  </span>
                </div>
                <div className="mt-2">
                  <ProgressBar
                    value={stats.month.budgetUsedPercent}
                    tone={stats.month.budgetUsedPercent > 100 ? 'rose' : 'indigo'}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {stats.month.budgetUsedPercent}% used
                  {stats.month.budgetUsedPercent > 100 && ' · over budget'}
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                No monthly budget set. You can add one in Settings.
              </p>
            )}
          </div>
        </ChartCard>

        <ChartCard title="Spending by category" subtitle="This month">
          {stats.categories.length ? (
            <CategoryChart categories={stats.categories} currency={settings.currency} />
          ) : (
            <EmptyState title="No expenses this month" description="Expenses you add will be grouped by category here." />
          )}
        </ChartCard>

        <ChartCard title="Exercise this week" subtitle={`${formatMinutes(stats.weekExerciseMinutes)} total`}>
          <WeeklyBarChart data={stats.week} dataKey="exercise" color="#10b981" goal={settings.dailyExerciseTarget} />
        </ChartCard>

        <ChartCard title="Study this week" subtitle={`${formatMinutes(stats.weekStudyMinutes)} total`}>
          <WeeklyBarChart data={stats.week} dataKey="study" color="#6366f1" goal={settings.dailyStudyTarget} />
        </ChartCard>

        <ChartCard title="Recent activity" className="lg:col-span-2">
          <RecentActivity items={stats.recent} />
        </ChartCard>
      </div>
    </>
  );
}
