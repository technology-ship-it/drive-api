// One shared copy of the analysis list for the whole app
// (sidebar badge, Drive page, Files page, Dashboard).
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import {
  getAnalysisList, addToAnalysis, removeFromAnalysis, clearAnalysis, refreshAnalysis,
} from '../services/analysisService.js';

const AnalysisQueueContext = createContext(null);
const OLD_LOCAL_KEY = 'company-ai.analysisQueue'; // list used to live in the browser

export function AnalysisQueueProvider({ children }) {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(null); // null = unknown yet

  const apply = useCallback((data) => {
    setItems(data.items);
    setStats(data.stats);
    setError('');
    return data;
  }, []);

  // Run an API call; on failure keep the old list and remember the error.
  const run = useCallback(async (call) => {
    try {
      return apply(await call());
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, [apply]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = apply(await getAnalysisList());
      setConnected(data.connected !== false);
      if (data.connected === false) return; // Drive not connected yet: nothing to load

      // One-time move of a list saved by the old browser-only version.
      const old = JSON.parse(localStorage.getItem(OLD_LOCAL_KEY) || '[]');
      if (old.length) {
        localStorage.removeItem(OLD_LOCAL_KEY);
        const ids = old.map((f) => f.id).filter((id) => !data.items.some((i) => i.id === id));
        if (ids.length) apply(await addToAnalysis(ids.slice(0, 100)));
      }
    } catch (err) {
      setItems([]);
      setStats(null);
      if (err.status === 401) {
        setConnected(false); // Google Drive not connected: not an error
        setError('');
      } else if (err.status === 404) {
        setError('The backend is running an older version without the analysis list. Restart it (Ctrl+C, then "npm run dev" in the server folder).');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    reload();
  }, [reload]);

  const ids = useMemo(() => new Set(items.map((i) => i.id)), [items]);
  const has = useCallback((id) => ids.has(id), [ids]);

  const add = useCallback((files) => run(() => addToAnalysis(files.map((f) => f.id))), [run]);
  const remove = useCallback(
    (idOrIds) => run(() => removeFromAnalysis(Array.isArray(idOrIds) ? idOrIds : [idOrIds])),
    [run]
  );
  const clear = useCallback(() => run(clearAnalysis), [run]);
  const refresh = useCallback(() => run(refreshAnalysis), [run]);

  const value = useMemo(() => ({
    queue: items, stats, loading, error, connected, has, add, remove, clear, refresh, reload,
  }), [items, stats, loading, error, connected, has, add, remove, clear, refresh, reload]);

  return <AnalysisQueueContext.Provider value={value}>{children}</AnalysisQueueContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAnalysisQueue() {
  const context = useContext(AnalysisQueueContext);
  if (!context) throw new Error('useAnalysisQueue must be used inside <AnalysisQueueProvider>');
  return context;
}
