import { useCallback, useEffect, useRef, useState } from 'react';
import { DATA_CHANGED } from '../api/client.js';

// Minimal data hook: runs `fetcher` on mount and when `deps` change; exposes
// { data, loading, error, refetch, refresh }. Only the newest request may update state, so a slow
// older response can't overwrite fresher data (and nothing lands after unmount).
// It also re-runs quietly whenever the API client reports a write, so every mounted screen
// picks up changes made elsewhere (e.g. water logged on the dashboard).
export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fetcher, deps);

  // `silent` keeps current data on screen (no spinner) and ignores failures.
  const load = useCallback((silent = false) => {
    const id = ++latest.current;
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(run)
      .then((data) => {
        if (id === latest.current) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (id === latest.current && !silent) setState({ data: null, loading: false, error });
      });
  }, [run]);

  useEffect(() => {
    load();
    return () => {
      latest.current += 1; // invalidate anything in flight
    };
  }, [load]);

  useEffect(() => {
    const onChange = () => load(true);
    window.addEventListener(DATA_CHANGED, onChange);
    return () => window.removeEventListener(DATA_CHANGED, onChange);
  }, [load]);

  const refetch = useCallback(() => load(), [load]);
  const refresh = useCallback(() => load(true), [load]);
  return { ...state, refetch, refresh };
}
