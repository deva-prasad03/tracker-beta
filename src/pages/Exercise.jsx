import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Dumbbell, Plus } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import RowActions from '../components/RowActions.jsx';
import ChartCard from '../components/dashboard/ChartCard.jsx';
import WeeklyBarChart from '../components/dashboard/WeeklyBarChart.jsx';
import ExerciseForm from '../components/forms/ExerciseForm.jsx';
import useUserData from '../hooks/useUserData.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getSettings } from '../services/settingsService.js';
import { listExercises, createExercise, updateExercise, deleteExercise } from '../services/exerciseService.js';
import { EXERCISE_TYPES } from '../utils/constants.js';
import { formatDate, formatMinutes } from '../utils/format.js';
import { parseDateKey } from '../utils/date.js';
import {
  computeStreak,
  groupByDate,
  lastNDays,
  periodBounds,
  sumBy,
  sumInRange,
  totalsByDay,
} from '../utils/stats.js';

const loadExerciseData = async (uid) => {
  const [exercises, settings] = await Promise.all([listExercises(uid), getSettings(uid)]);
  return { exercises, settings };
};

export default function Exercise() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useUserData(loadExerciseData);
  const [searchParams, setSearchParams] = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const stats = useMemo(() => {
    if (!data) return null;
    const now = new Date();
    const { today, weekStart, weekEnd, monthStart, monthEnd } = periodBounds(now);
    const goal = data.settings.dailyExerciseTarget;
    const totals = totalsByDay(data.exercises, 'durationMinutes');
    const monthItems = data.exercises.filter((e) => e.date >= monthStart && e.date <= monthEnd);
    const monthMinutes = sumBy(monthItems, (e) => e.durationMinutes);
    const activeDays = new Set(monthItems.map((e) => e.date)).size;
    const todayMinutes = totals[today] || 0;
    return {
      goal,
      todayMinutes,
      weekMinutes: sumInRange(data.exercises, weekStart, weekEnd, 'durationMinutes'),
      monthMinutes,
      avgPerActiveDay: activeDays ? Math.round(monthMinutes / activeDays) : 0,
      streak: computeStreak(totals, goal, now),
      series: lastNDays(totals, 30, now),
      goalMet: goal > 0 && todayMinutes >= goal,
    };
  }, [data]);

  const visible = useMemo(() => {
    if (!data) return [];
    return typeFilter === 'all' ? data.exercises : data.exercises.filter((e) => e.type === typeFilter);
  }, [data, typeFilter]);
  const groups = useMemo(() => groupByDate(visible), [visible]);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (record) => {
    setEditing(record);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const handleSave = async (payload) => {
    if (editing) {
      await updateExercise(user.uid, editing.id, payload);
      toast.success('Exercise updated');
    } else {
      await createExercise(user.uid, payload);
      toast.success('Exercise logged');
    }
    closeForm();
    reload();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteExercise(user.uid, pendingDelete.id);
      toast.success('Exercise deleted');
      setPendingDelete(null);
      reload();
    } catch (err) {
      console.error(err);
      toast.error('Could not delete the exercise. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const header = (
    <PageHeader
      title="Exercise"
      subtitle="Log workouts and build your streak"
      actions={
        <button type="button" className="btn-primary" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Log exercise
        </button>
      }
    />
  );

  if (loading && !data) {
    return (
      <>
        {header}
        <Spinner label="Loading workouts…" />
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        {header}
        <div className="space-y-4">
          <Alert>{error}</Alert>
          <button type="button" onClick={reload} className="btn-primary">Try again</button>
        </div>
      </>
    );
  }

  const progress = stats.goal > 0 ? (stats.todayMinutes / stats.goal) * 100 : 0;

  return (
    <>
      {header}
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Today"
          value={formatMinutes(stats.todayMinutes)}
          icon={Dumbbell}
          accent="emerald"
          footer={
            <div className="mt-4 space-y-1.5">
              <ProgressBar value={progress} tone="emerald" />
              <p className="text-xs text-slate-400">
                {stats.goal > 0 ? `${Math.min(100, Math.round(progress))}% of ${formatMinutes(stats.goal)} goal` : 'No daily goal set'}
              </p>
            </div>
          }
        />
        <StatCard label="This week" value={formatMinutes(stats.weekMinutes)} accent="indigo" hint="Monday to Sunday" />
        <StatCard label="This month" value={formatMinutes(stats.monthMinutes)} accent="amber" hint="Total workout time" />
        <StatCard label="Average per active day" value={formatMinutes(stats.avgPerActiveDay)} accent="rose" hint="This month" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Workout status"
          subtitle={stats.goalMet ? 'Goal completed today' : stats.goal > 0 ? `${formatMinutes(Math.max(0, stats.goal - stats.todayMinutes))} to go today` : 'Set a daily goal in Settings'}
          action={
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              stats.goalMet
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}>
              {stats.goalMet ? 'Completed' : 'In progress'}
            </span>
          }
        >
          <ProgressBar value={progress} tone="emerald" />
          <p className="mt-4 text-sm text-slate-500">
            Current streak: <span className="font-semibold text-slate-900 dark:text-slate-100">{stats.streak} {stats.streak === 1 ? 'day' : 'days'}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">A streak counts consecutive days where you reached your daily goal.</p>
        </ChartCard>

        <ChartCard title="Last 30 days" subtitle="Minutes per day" className="lg:col-span-2">
          <WeeklyBarChart data={stats.series} dataKey="value" color="#10b981" goal={stats.goal} interval="preserveStartEnd" />
        </ChartCard>
      </div>

      <section className="card mt-6">
        <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold">History</h2>
          <select aria-label="Filter by type" className="input sm:w-48" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All types</option>
            {EXERCISE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {data.exercises.length === 0 ? (
          <EmptyState
            icon={Dumbbell}
            title="No workouts logged yet"
            description="Log your first workout to start your streak."
            action={<button type="button" className="btn-primary" onClick={openNew}>Log exercise</button>}
          />
        ) : groups.length === 0 ? (
          <EmptyState title="No workouts of this type" description="Choose a different type to see more history." />
        ) : (
          groups.map((group) => (
            <div key={group.date}>
              <div className="flex items-center justify-between px-1 pb-1 pt-4 text-xs font-medium uppercase tracking-wide text-slate-400">
                <span>{formatDate(parseDateKey(group.date))}</span>
                <span>{formatMinutes(sumBy(group.items, (e) => e.durationMinutes))} total</span>
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {group.items.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                      <Dumbbell className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{e.name}</p>
                      <p className="truncate text-xs text-slate-500">{[e.type, e.notes].filter(Boolean).join(' · ')}</p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold">{formatMinutes(e.durationMinutes)}</span>
                    <RowActions label={e.name} onEdit={() => openEdit(e)} onDelete={() => setPendingDelete(e)} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <Modal open={formOpen} onClose={closeForm} title={editing ? 'Edit exercise' : 'Log exercise'}>
        <ExerciseForm record={editing} onSubmit={handleSave} onCancel={closeForm} />
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete exercise?"
        message={pendingDelete ? `"${pendingDelete.name}" will be removed permanently.` : ''}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
