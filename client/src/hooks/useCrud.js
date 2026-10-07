import { useState } from 'react';
import toast from 'react-hot-toast';
import { useFetch } from './useFetch.js';

const msg = (e, fallback) => e?.response?.data?.message || e?.message || fallback;

// Wraps a resource API (list/create/update/remove) with list state + toasts.
// Returns items, loading/error, and async mutators that refetch and report success/failure.
export function useCrud(api) {
  const { data, loading, error, refetch, refresh } = useFetch(api.list, []);
  const [saving, setSaving] = useState(false);

  const wrap = (fn, ok, fail) => async (...args) => {
    setSaving(true);
    try {
      await fn(...args);
      toast.success(ok);
      refresh(); // quiet: keep the list on screen (mock mode has no API write signal)
      return true;
    } catch (e) {
      toast.error(msg(e, fail));
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    items: data || [],
    loading,
    error,
    refetch,
    saving,
    create: wrap(api.create, 'Added', 'Could not add'),
    update: wrap(api.update, 'Updated', 'Could not update'),
    remove: wrap(api.remove, 'Deleted', 'Could not delete'),
  };
}
