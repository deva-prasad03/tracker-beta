import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Circle, Plus } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import RowActions from '../components/RowActions.jsx';
import Segmented from '../components/Segmented.jsx';
import ChartCard from '../components/dashboard/ChartCard.jsx';
import WeeklyBarChart from '../components/dashboard/WeeklyBarChart.jsx';
import SubjectBars from '../components/charts/SubjectBars.jsx';
import SessionForm from '../components/forms/SessionForm.jsx';
import SubjectForm from '../components/forms/SubjectForm.jsx';
import useUserData from '../hooks/useUserData.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getSettings } from '../services/settingsService.js';
import {
  listStudySessions,
  createStudySession,
  updateStudySession,
  deleteStudySession,
} from '../services/studyService.js';
import { listSubjects, createSubject, updateSubject, deleteSubject } from '../services/subjectService.js';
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

const loadStudyData = async (uid) => {
  const [sessions, subjects, settings] = await Promise.all([
    listStudySessions(uid),
    listSubjects(uid),
    getSettings(uid),
  ]);
  return { sessions, subjects, settings };
};

const TABS = [
  { value: 'sessions', label: 'Sessions' },
  { value: 'subjects', label: 'Subjects' },
];

export default function Study() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useUserData(loadStudyData);
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState('sessions');
  const [sessionModal, setSessionModal] = useState({ open: false, record: null });
  const [subjectModal, setSubjectModal] = useState({ open: false, record: null });
  const [pendingDelete, setPendingDelete] = useState(null); // { kind: 'session' | 'subject', item }
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setSessionModal({ open: true, record: null });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const subjectById = useMemo(() => {
    const map = {};
    (data?.subjects ?? []).forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [data]);

  const subjectName = (session) => subjectById[session.subjectId]?.name ?? session.subjectName ?? 'Subject';
  const subjectColor = (session) => subjectById[session.subjectId]?.color ?? '#94a3b8';

  const stats = useMemo(() => {
    if (!data) return null;
    const now = new Date();
    const { today, weekStart, weekEnd, monthStart, monthEnd } = periodBounds(now);
    const { sessions, settings } = data;
    const goal = settings.dailyStudyTarget;
    const totals = totalsByDay(sessions, 'durationMinutes');
    const monthSessions = sessions.filter((s) => s.date >= monthStart && s.date <= monthEnd);

    const bySubject = {};
    monthSessions.forEach((s) => {
      const key = s.subjectId || s.subjectName;
      if (!bySubject[key]) {
        bySubject[key] = { key, name: subjectName(s), color: subjectColor(s), value: 0 };
      }
      bySubject[key].value += Number(s.durationMinutes) || 0;
    });

    const todayMinutes = totals[today] || 0;
    return {
      goal,
      todayMinutes,
      weekMinutes: sumInRange(sessions, weekStart, weekEnd, 'durationMinutes'),
      monthMinutes: sumBy(monthSessions, (s) => s.durationMinutes),
      completedMonth: monthSessions.filter((s) => s.completed).length,
      streak: computeStreak(totals, goal, now),
      series: lastNDays(totals, 30, now),
      subjectBars: Object.values(bySubject).sort((a, b) => b.value - a.value),
      subjectTotals: sessions.reduce((map, s) => {
        const key = s.subjectId || s.subjectName;
        map[key] = (map[key] || 0) + (Number(s.durationMinutes) || 0);
        return map;
      }, {}),
    };
  }, [data, subjectById]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => groupByDate(data?.sessions ?? []), [data]);

  const openSessionNew = () => setSessionModal({ open: true, record: null });
  const openSessionEdit = (record) => setSessionModal({ open: true, record });
  const closeSession = () => setSessionModal({ open: false, record: null });
  const openSubjectNew = () => setSubjectModal({ open: true, record: null });
  const openSubjectEdit = (record) => setSubjectModal({ open: true, record });
  const closeSubject = () => setSubjectModal({ open: false, record: null });

  const handleSaveSession = async (payload) => {
    const subject = subjectById[payload.subjectId];
    if (!subject) {
      toast.error('Choose a valid subject.');
      return;
    }
    const record = { ...payload, subjectName: subject.name };
    if (sessionModal.record) {
      await updateStudySession(user.uid, sessionModal.record.id, record);
      toast.success('Study session updated');
    } else {
      await createStudySession(user.uid, record);
      toast.success('Study session logged');
    }
    closeSession();
    reload();
  };

  const handleSaveSubject = async (payload) => {
    if (subjectModal.record) {
      await updateSubject(user.uid, subjectModal.record.id, payload);
      toast.success('Subject updated');
    } else {
      await createSubject(user.uid, payload);
      toast.success('Subject added');
    }
    closeSubject();
    reload();
  };

  const toggleCompleted = async (session) => {
    try {
      await updateStudySession(user.uid, session.id, { completed: !session.completed });
      reload();
    } catch (err) {
      console.error(err);
      toast.error('Could not update the session.');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'session') {
        await deleteStudySession(user.uid, pendingDelete.item.id);
        toast.success('Study session deleted');
      } else {
        await deleteSubject(user.uid, pendingDelete.item.id);
        toast.success('Subject deleted');
      }
      setPendingDelete(null);
      reload();
    } catch (err) {
      console.error(err);
      toast.error('Could not delete. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const header = (
    <PageHeader
      title="Study"
      subtitle="Log sessions by subject and build consistency"
      actions={
        <button type="button" className="btn-primary" onClick={tab === 'subjects' ? openSubjectNew : openSessionNew}>
          <Plus className="h-4 w-4" />
          {tab === 'subjects' ? 'Add subject' : 'Log session'}
        </button>
      }
    />
  );

  if (loading && !data) {
    return (
      <>
        {header}
        <Spinner label="Loading study data…" />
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

      <div className="mb-6">
        <Segmented ariaLabel="Study sections" options={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === 'sessions' ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Today"
              value={formatMinutes(stats.todayMinutes)}
              icon={BookOpen}
              accent="indigo"
              footer={
                <div className="mt-4 space-y-1.5">
                  <ProgressBar value={progress} tone="indigo" />
                  <p className="text-xs text-slate-400">
                    {stats.goal > 0 ? `${Math.min(100, Math.round(progress))}% of ${formatMinutes(stats.goal)} target` : 'No daily target set'}
                  </p>
                </div>
              }
            />
            <StatCard label="This week" value={formatMinutes(stats.weekMinutes)} accent="emerald" hint="Monday to Sunday" />
            <StatCard label="This month" value={formatMinutes(stats.monthMinutes)} accent="amber" hint="Total study time" />
            <StatCard label="Completed this month" value={stats.completedMonth} accent="rose" hint="Sessions marked complete" />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <ChartCard title="Consistency" subtitle="Current streak">
              <p className="text-3xl font-semibold tracking-tight">
                {stats.streak} <span className="text-base font-medium text-slate-500">{stats.streak === 1 ? 'day' : 'days'}</span>
              </p>
              <p className="mt-2 text-xs text-slate-400">Consecutive days where you reached your daily target.</p>
            </ChartCard>
            <ChartCard title="Study by subject" subtitle="This month" className="lg:col-span-2">
              {stats.subjectBars.length ? (
                <SubjectBars data={stats.subjectBars} />
              ) : (
                <EmptyState title="No sessions this month" description="Sessions you log will be grouped by subject here." />
              )}
            </ChartCard>
            <ChartCard title="Last 30 days" subtitle="Minutes per day" className="lg:col-span-3">
              <WeeklyBarChart data={stats.series} dataKey="value" color="#6366f1" goal={stats.goal} interval="preserveStartEnd" />
            </ChartCard>
          </div>

          <section className="card mt-6">
            <h2 className="mb-2 font-semibold">Session history</h2>
            {data.sessions.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No study sessions yet"
                description={data.subjects.length ? 'Log your first session to start tracking.' : 'Add a subject first, then log your sessions.'}
                action={
                  <button type="button" className="btn-primary" onClick={data.subjects.length ? openSessionNew : openSubjectNew}>
                    {data.subjects.length ? 'Log session' : 'Add subject'}
                  </button>
                }
              />
            ) : (
              groups.map((group) => (
                <div key={group.date}>
                  <div className="flex items-center justify-between px-1 pb-1 pt-4 text-xs font-medium uppercase tracking-wide text-slate-400">
                    <span>{formatDate(parseDateKey(group.date))}</span>
                    <span>{formatMinutes(sumBy(group.items, (s) => s.durationMinutes))} studied</span>
                  </div>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {group.items.map((s) => (
                      <li key={s.id} className="flex items-center gap-3 py-3">
                        <button
                          type="button"
                          onClick={() => toggleCompleted(s)}
                          aria-label={s.completed ? 'Mark as not completed' : 'Mark as completed'}
                          className={`shrink-0 transition ${s.completed ? 'text-emerald-600' : 'text-slate-300 hover:text-slate-400'}`}
                        >
                          {s.completed ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                        </button>
                        <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(s) }} />
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm font-medium ${s.completed ? '' : 'text-slate-500'}`}>{s.topic}</p>
                          <p className="truncate text-xs text-slate-500">{subjectName(s)}{s.notes ? ` · ${s.notes}` : ''}</p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold">{formatMinutes(s.durationMinutes)}</span>
                        <RowActions label={s.topic} onEdit={() => openSessionEdit(s)} onDelete={() => setPendingDelete({ kind: 'session', item: s })} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        </>
      ) : (
        <section className="card">
          <h2 className="mb-2 font-semibold">Your subjects</h2>
          {data.subjects.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No subjects yet"
              description="Create subjects such as Mathematics or Python, then log sessions under them."
              action={<button type="button" className="btn-primary" onClick={openSubjectNew}>Add subject</button>}
            />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.subjects.map((subject) => (
                <li key={subject.id} className="flex items-center gap-3 py-3">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{subject.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatMinutes(stats.subjectTotals[subject.id] || 0)} studied in total
                    </p>
                  </div>
                  <RowActions label={subject.name} onEdit={() => openSubjectEdit(subject)} onDelete={() => setPendingDelete({ kind: 'subject', item: subject })} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Modal
        open={sessionModal.open}
        onClose={closeSession}
        title={sessionModal.record ? 'Edit study session' : 'Log study session'}
      >
        <SessionForm
          record={sessionModal.record}
          subjects={data.subjects}
          onSubmit={handleSaveSession}
          onCancel={closeSession}
        />
      </Modal>

      <Modal open={subjectModal.open} onClose={closeSubject} title={subjectModal.record ? 'Edit subject' : 'New subject'}>
        <SubjectForm record={subjectModal.record} onSubmit={handleSaveSubject} onCancel={closeSubject} />
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'subject' ? 'Delete subject?' : 'Delete session?'}
        message={
          pendingDelete?.kind === 'subject'
            ? `"${pendingDelete.item.name}" will be removed. Existing sessions stay in your history under this name.`
            : pendingDelete
              ? `"${pendingDelete.item.topic}" will be removed permanently.`
              : ''
        }
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
