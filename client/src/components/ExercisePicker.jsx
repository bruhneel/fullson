import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { exercisesApi } from '../api/exercisesApi.js';
import { useFetch } from '../hooks/useFetch.js';
import { cn } from '../utils/cn.js';
import { Button, Input, Loader } from './ui/index.js';

// Searchable exercise library (loaded once, filtered locally). `onPick({ name, muscles, exerciseId? })`.
// Typing a name that isn't in the library still allows adding it as a custom exercise.
export default function ExercisePicker({ onPick, onClose }) {
  const { data, loading, error } = useFetch(() => exercisesApi.list(), []);
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState('');

  const all = useMemo(() => data || [], [data]);
  const muscles = useMemo(() => [...new Set(all.map((e) => e.primaryMuscle))].sort(), [all]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all.filter((e) => (!t || e.name.toLowerCase().includes(t) || e.muscles.some((m) => m.toLowerCase().includes(t)) || e.equipment.toLowerCase().includes(t))
      && (!muscle || e.primaryMuscle === muscle));
  }, [all, q, muscle]);
  const exact = all.some((e) => e.name.toLowerCase() === q.trim().toLowerCase());

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <Input
            autoFocus
            className="pl-10"
            placeholder="Search exercises (bench press, deadlift, curl…)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && shown[0]) onPick(shown[0]); if (e.key === 'Escape') onClose(); }}
          />
        </div>
        <select value={muscle} onChange={(e) => setMuscle(e.target.value)} className="h-11 rounded-full bg-sage-mist px-4 text-body-md text-ink focus:outline-none">
          <option value="">All muscles</option>
          {muscles.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="max-h-72 overflow-y-auto rounded-card border border-ink/[0.06]">
        {loading ? (
          <Loader block label="Loading exercise library…" />
        ) : error ? (
          <p className="p-4 text-body-sm text-danger">Could not load the exercise library.</p>
        ) : shown.length === 0 ? (
          <p className="p-4 text-body-sm text-muted">No matches.</p>
        ) : (
          <ul className="divide-y divide-ink/[0.05]">
            {shown.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => onPick(e)} className={cn('flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-sage-mist')}>
                  <span className="min-w-0">
                    <span className="block truncate text-label-md text-ink">{e.name}</span>
                    <span className="block text-label-xs text-muted">{e.primaryMuscle} · {e.equipment}</span>
                  </span>
                  <Plus size={16} className="shrink-0 text-accent" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-label-xs text-muted">{loading ? '' : `${shown.length} of ${all.length} exercises`}</span>
        <div className="flex gap-2">
          {q.trim() && !exact && (
            <Button size="sm" variant="secondary" onClick={() => onPick({ name: q.trim(), muscles: [] })}>
              <Plus size={14} /> Add “{q.trim()}” as custom
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}
