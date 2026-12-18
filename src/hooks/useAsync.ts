"use client";

import { useCallback, useEffect, useState, type DependencyList } from "react";

interface State<T> {
  key: string | null;
  data: T | null;
  error: Error | null;
}

export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList = []) {
  const [reloadCount, setReloadCount] = useState(0);
  const [state, setState] = useState<State<T>>({ key: null, data: null, error: null });

  const key = JSON.stringify([...deps, reloadCount]);

  useEffect(() => {
    let cancelled = false;
    fn()
      .then((data) => {
        if (!cancelled) setState({ key, data, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({ key, data: null, error: err instanceof Error ? err : new Error(String(err)) });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setReloadCount((c) => c + 1), []);

  const loading = state.key !== key;
  return {
    data: state.data,
    error: loading ? null : state.error,
    loading,
    reload,
  };
}