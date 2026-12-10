import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getTransactionsInRange, getRecentTransactions } from '../services/expenseService.js';
import { getExercisesInRange, getRecentExercises } from '../services/exerciseService.js';
import { getStudySessionsInRange, getRecentStudySessions } from '../services/studyService.js';
import { getSettings } from '../services/settingsService.js';
import {
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
  toDateKey,
} from '../utils/date.js';

// One-time fetches (not realtime listeners) keep Firestore reads low on the free plan.
export default function useDashboardData() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState({ data: null, loading: true, error: '' });

  const load = useCallback(async () => {
    if (!uid) return;
    setState((prev) => ({ ...prev, loading: true, error: '' }));

    try {
      const now = new Date();
      const monthStart = toDateKey(startOfMonth(now));
      const monthEnd = toDateKey(endOfMonth(now));
      const weekStart = toDateKey(startOfWeek(now));
      const weekEnd = toDateKey(endOfWeek(now));
      // The week can extend into the previous or next month, so query the union of both ranges.
      const rangeStart = weekStart < monthStart ? weekStart : monthStart;
      const rangeEnd = weekEnd > monthEnd ? weekEnd : monthEnd;

      const [
        settings,
        transactions,
        exercises,
        sessions,
        recentTransactions,
        recentExercises,
        recentSessions,
      ] = await Promise.all([
        getSettings(uid),
        getTransactionsInRange(uid, rangeStart, rangeEnd),
        getExercisesInRange(uid, rangeStart, rangeEnd),
        getStudySessionsInRange(uid, rangeStart, rangeEnd),
        getRecentTransactions(uid, 5),
        getRecentExercises(uid, 5),
        getRecentStudySessions(uid, 5),
      ]);

      setState({
        data: {
          settings,
          transactions,
          exercises,
          sessions,
          recent: {
            transactions: recentTransactions,
            exercises: recentExercises,
            sessions: recentSessions,
          },
        },
        loading: false,
        error: '',
      });
    } catch (error) {
      console.error('Dashboard load failed:', error);
      setState((prev) => ({
        ...prev,
        loading: false,
        error: 'Could not load your dashboard. Check your connection and try again.',
      }));
    }
  }, [uid]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
