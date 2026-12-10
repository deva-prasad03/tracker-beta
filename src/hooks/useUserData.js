import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

// Runs a loader for the signed-in user. Pass a stable (module-level) loader function.
export default function useUserData(loader) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState({ data: null, loading: true, error: '' });

  const load = useCallback(async () => {
    if (!uid) return;
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await loader(uid);
      setState({ data, loading: false, error: '' });
    } catch (error) {
      console.error('Data load failed:', error);
      setState((prev) => ({
        ...prev,
        loading: false,
        error: 'Could not load your data. Check your connection and try again.',
      }));
    }
  }, [uid, loader]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
