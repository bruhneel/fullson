import { Link } from 'react-router-dom';
import { Play, Plus, Sparkles } from 'lucide-react';
import { routinesApi } from '../api/routinesApi.js';
import { useFetch } from '../hooks/useFetch.js';
import { useStartWorkout } from '../hooks/useStartWorkout.js';
import { Button, EmptyState, Loader, Modal } from './ui/index.js';

// Strength entry: Quick Start (empty) or start a saved routine day → Active Workout.
export default function RoutinePicker({ open, onClose }) {
  const { data, loading, error } = useFetch(() => (open ? routinesApi.list() : Promise.resolve(null)), [open]);
  const { start, starting } = useStartWorkout();
  const routines = data || [];

  return (
    <Modal open={open} onClose={onClose} title="Choose how to start" size="lg">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 rounded-card border-2 border-dashed border-sage bg-sage-mist/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-card bg-primary text-on-primary"><Plus size={22} /></span>
            <div>
              <p className="text-label-md font-semibold text-ink">Start Empty Workout</p>
              <p className="text-body-sm text-muted">Log an impromptu session — add exercises as you go, with set, rep, weight and rest-timer tracking.</p>
            </div>
          </div>
          <Button loading={starting} onClick={() => start(null, null)}><Play size={14} /> Quick Start</Button>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-label-xs uppercase tracking-wider text-muted">Your saved routines</p>
            <Link to="/log/workouts/routines/new" onClick={onClose} className="text-label-sm font-semibold text-accent hover:underline">+ New routine</Link>
          </div>
          {loading ? (
            <Loader block label="Loading routines…" />
          ) : error ? (
            <p className="text-body-sm text-danger">Could not load routines.</p>
          ) : routines.length === 0 ? (
            <EmptyState title="No routines yet" description="Build your own split or ask the AI Coach for one." className="py-6" />
          ) : (
            <div className="space-y-3">
              {routines.map((r) => (
                <div key={r.id} className="rounded-card border border-ink/[0.06] bg-card p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-label-md font-semibold text-ink">{r.name}</span>
                      {r.source === 'ai' && <span className="inline-flex items-center gap-1 rounded-sm bg-sage-soft px-2 py-0.5 text-label-xs text-accent"><Sparkles size={11} /> AI</span>}
                    </div>
                    <span className="text-label-xs text-muted">{r.daysPerWeek} days/wk{r.durationMin ? ` · ~${r.durationMin} min` : ''}</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {r.days.map((d, i) => (
                      <div key={d.id ?? i} className="flex items-center justify-between gap-2 rounded bg-sage-mist px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-label-sm font-semibold text-ink">{d.name}</p>
                          <p className="text-label-xs text-muted">{d.exercises.length} exercises · {d.exercises.reduce((a, e) => a + (e.sets || 0), 0)} sets</p>
                        </div>
                        <Button size="sm" loading={starting} onClick={() => start(r, d)}><Play size={12} /> Start</Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
