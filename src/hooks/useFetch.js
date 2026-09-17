import { useCallback, useEffect, useState } from 'react';

// Minimal data hook: runs `fetcher` on mount and when `deps` change; exposes
// { data, loading, error, refetch }. Guards against setstate after unmount.
export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fetcher, deps);

  const load = useCallback(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(run)
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((error) => alive && setState({ data: null, loading: false, error }));
    return () => {
      alive = false;
    };
  }, [run]);

  useEffect(() => load(), [load]);

  return { ...state, refetch: load };
}
