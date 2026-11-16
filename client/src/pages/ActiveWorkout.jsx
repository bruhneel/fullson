import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Check, Dumbbell, MessageSquare, Plus, SkipForward, Timer, Trash2, Trophy, X,
} from 'lucide-react';
import { sessionsApi } from '../api/sessionsApi.js';
import { INTENSITIES, setSchema, localISO } from '../schemas/logSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { useFetch } from '../hooks/useFetch.js';
import {
  SET_TYPES, SET_TYPE_LABEL, UNITS, clearActive, countSets, estimateCalories, fmtElapsed, fmtWeight,
  fromKg, loadActive, localId, maxWeightKg, previousByExercise, saveActive, toKg, volumeKg,
} from '../utils/workout.js';
import { cn } from '../utils/cn.js';
import ExercisePicker from '../components/ExercisePicker.jsx';
import { Button, Card, ChoicePills, ConfirmDialog, EmptyState, Input, Modal, PillTabs } from '../components/ui/index.js';

const REST_DEFAULT = 90;
const unitTabs = UNITS.map((u) => ({ value: u, label: u }));
const NEXT_TYPE = { normal: 'warmup', warmup: 'drop', drop: 'normal' };

export default function ActiveWorkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [session, setSession] = useState(loadActive);
  const [now, setNow] = useState(Date.now());
  const [rest, setRest] = useState(null); // seconds remaining, null = hidden
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [summary, setSummary] = useState(null);
  const [addingEx, setAddingEx] = useState(false);
  const { data: sessions } = useFetch(sessionsApi.list, []);
  const previous = useMemo(() => previousByExercise(sessions || []), [sessions]);

  useEffect(() => { if (session) saveActive(session); }, [session]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (rest == null) return undefined;
    if (rest <= 0) { setRest(null); return undefined; }
    const t = setTimeout(() => setRest((r) => (r == null ? null : r - 1)), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  if (!session) {
    return (
      <Card className="mx-auto max-w-md">
        <EmptyState icon={Dumbbell} title="No workout in progress" description="Start a session from the Workouts page." action={<Button size="sm" onClick={() => navigate('/log/workouts/new')}>Start new session</Button>} />
      </Card>
    );
  }

  const unit = session.unit;
  const exUnit = (ex) => ex.unit || unit;
  const elapsed = Math.max(0, Math.floor((now - session.startedAt) / 1000));
  const totalSets = countSets(session.exercises);
  const doneSets = countSets(session.exercises, true);
  const volume = volumeKg(session.exercises);

  const patchEx = (exId, fn) => setSession((s) => ({ ...s, exercises: s.exercises.map((ex) => (ex.id === exId ? fn(ex) : ex)) }));
  const patchSet = (exId, setId, fn) => patchEx(exId, (ex) => ({ ...ex, sets: ex.sets.map((st) => (st.id === setId ? fn(st) : st)) }));

  const setGlobalUnit = (u) => setSession((s) => ({ ...s, unit: u, exercises: s.exercises.map((ex) => ({ ...ex, unit: null })) }));

  const toggleDone = (ex, st) => {
    if (!st.done) {
      const weightKg = st.weightKg ?? st.targetKg ?? 0;
      const reps = st.reps ?? st.targetReps ?? null;
      const check = setSchema.safeParse({ weightKg, reps });
      if (!check.success) { toast.error(check.error.issues[0].message); return; }
      patchSet(ex.id, st.id, (x) => ({ ...x, weightKg, reps, done: true }));
      setRest(REST_DEFAULT);
    } else {
      patchSet(ex.id, st.id, (x) => ({ ...x, done: false }));
    }
  };

  const addSet = (ex) => patchEx(ex.id, (x) => {
    const last = x.sets[x.sets.length - 1];
    return { ...x, sets: [...x.sets, { id: localId('set'), type: 'normal', targetKg: last?.weightKg ?? last?.targetKg ?? null, targetReps: last?.reps ?? last?.targetReps ?? 10, prev: last?.prev || null, weightKg: null, reps: null, done: false }] };
  });
  const removeSet = (ex, st) => patchEx(ex.id, (x) => ({ ...x, sets: x.sets.filter((s) => s.id !== st.id) }));

  // Picked from the exercise library (or typed as a custom name). "Previous" pre-fills from history.
  const addExercise = ({ name, muscles = [], id: exerciseId }) => {
    const prev = previous[name];
    setSession((s) => ({
      ...s,
      exercises: [...s.exercises, {
        id: localId('ex'), exerciseId: exerciseId || null, name, muscles, targetRpe: null, note: '', noteOpen: false, unit: null,
        sets: Array.from({ length: 3 }, (_, i) => ({ id: localId('set'), type: 'normal', targetKg: prev?.weightKg ?? null, targetReps: prev?.reps ?? 10, prev: prev?.sets[i] || null, weightKg: null, reps: null, done: false })),
      }],
    }));
    setAddingEx(false);
  };

  const finish = () => {
    if (doneSets === 0) { toast.error('Tick at least one set before finishing.'); return; }
    if (doneSets < totalSets) setConfirmFinish(true);
    else openSummary();
  };
  const openSummary = () => {
    setConfirmFinish(false);
    const durationMin = Math.max(1, Math.round(elapsed / 60));
    const prs = session.exercises
      .map((ex) => ({ name: ex.name, kg: maxWeightKg(ex), prevKg: previous[ex.name]?.weightKg ?? null }))
      .filter((p) => p.kg > 0 && (p.prevKg == null || p.kg > p.prevKg));
    setSummary({ durationMin, intensity: 'Medium', calories: estimateCalories(durationMin, 'Medium', user?.weightKg) ?? 0, prs, saving: false });
  };
  const save = async () => {
    const durationMin = Number(summary.durationMin);
    if (!(durationMin >= 1 && durationMin <= 600)) { toast.error('Duration must be between 1 and 600 minutes.'); return; }
    setSummary((s) => ({ ...s, saving: true }));
    const exercises = session.exercises
      .map((ex) => ({ name: ex.name, muscles: ex.muscles, note: ex.note || undefined, sets: ex.sets.filter((s) => s.done).map(({ type, weightKg, reps, done }) => ({ type, weightKg, reps, done })) }))
      .filter((ex) => ex.sets.length);
    try {
      await sessionsApi.create({
        // Dated by when it started, so a session that runs past midnight stays on its own day.
        date: localISO(new Date(session.startedAt)), startTime: new Date(session.startedAt).toTimeString().slice(0, 5), type: 'Strength', name: session.name,
        durationMin, intensity: summary.intensity, calories: Number(summary.calories) || 0,
        routineId: session.routineId || undefined, dayId: session.dayId || undefined, exercises, volumeKg: volume, totalSets: doneSets,
      });
      clearActive();
      toast.success('Workout saved');
      navigate('/log/workouts');
    } catch (e) {
      setSummary((s) => ({ ...s, saving: false }));
      toast.error(e?.response?.data?.message || e?.message || 'Could not save workout');
    }
  };
  const discard = () => { clearActive(); setSession(null); setConfirmDiscard(false); navigate('/log/workouts'); };

  const restPct = rest == null ? 0 : Math.min(100, (rest / REST_DEFAULT) * 100);

  return (
    <div className="space-y-gutter pb-24">
      {/* Sticky header */}
      <div className="sticky top-[72px] z-30 -mx-4 bg-canvas/95 px-4 pb-3 pt-1 backdrop-blur md:-mx-margin md:px-margin">
        <Card className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-0.5 text-label-xs uppercase tracking-wide text-accent"><span className="h-2 w-2 animate-pulse rounded-full bg-primary" /> Live tracking</span>
              {session.routineName && <span className="text-body-sm text-muted">{session.routineName}</span>}
            </div>
            <h1 className="font-display text-headline-md text-ink">{session.name}{session.muscles.length ? <span className="text-muted"> ({session.muscles.join(', ')})</span> : null}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-sage-mist px-4 py-2 text-accent"><Timer size={16} /><span className="tnum font-display text-headline-sm">{fmtElapsed(elapsed)}</span></span>
            <span className="inline-flex items-center gap-3 rounded-full bg-sage-mist px-4 py-2 text-body-sm text-muted">
              <span>Volume <strong className="tnum text-ink">{fmtWeight(volume, unit)}</strong></span>
              <span className="h-3 w-px bg-ink/10" />
              <span>Sets <strong className="tnum text-ink">{doneSets}/{totalSets}</strong></span>
            </span>
            <PillTabs size="sm" value={unit} onChange={setGlobalUnit} tabs={unitTabs} />
            <Button onClick={finish}><Check size={16} /> Finish Workout</Button>
            <button type="button" onClick={() => setConfirmDiscard(true)} aria-label="Discard workout" className="grid h-11 w-11 place-items-center rounded-full bg-sage-mist text-muted hover:text-danger"><Trash2 size={18} /></button>
          </div>
        </Card>
      </div>

      {session.exercises.length === 0 && !addingEx && (
        <Card><EmptyState icon={Dumbbell} title="Empty workout" description="Add your first exercise to start logging sets." action={<Button size="sm" onClick={() => setAddingEx(true)}><Plus size={14} /> Add exercise</Button>} /></Card>
      )}

      {session.exercises.map((ex) => {
        const u = exUnit(ex);
        return (
          <Card key={ex.id}>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap gap-1">
                  {ex.muscles.map((m) => <span key={m} className="rounded-full bg-sage-mist px-2.5 py-0.5 text-label-xs text-muted">{m}</span>)}
                </div>
                <h2 className="font-display text-headline-sm text-ink">{ex.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <PillTabs size="sm" value={u} onChange={(v) => patchEx(ex.id, (x) => ({ ...x, unit: v === unit ? null : v }))} tabs={unitTabs} />
                {ex.targetRpe != null && <span className="rounded-full bg-sage-mist px-3 py-1.5 text-label-sm text-muted">RPE {ex.targetRpe} target</span>}
              </div>
            </div>

            <div className="-mx-2 overflow-x-auto px-2">
              <table className="w-full min-w-[520px] text-body-sm">
                <thead>
                  <tr className="text-label-xs uppercase tracking-wider text-muted">
                    <th className="w-12 py-2 pl-3 text-left">Set</th>
                    <th className="w-14 py-2 text-center">Type</th>
                    <th className="py-2 px-3 text-left">Previous</th>
                    <th className="w-32 py-2 px-2 text-left">Weight ({u})</th>
                    <th className="w-24 py-2 px-2 text-left">Reps</th>
                    <th className="w-20 py-2 pr-3 text-right">Done</th>
                  </tr>
                </thead>
                <tbody>
                  {ex.sets.map((st, i) => {
                    const upcoming = !st.done && st.weightKg == null && st.reps == null;
                    return (
                      <tr key={st.id} className={cn('rounded transition-colors', st.done ? 'bg-sage-mist' : upcoming ? 'opacity-70' : 'bg-sage-mist/40')}>
                        <td className={cn('tnum rounded-l py-2.5 pl-3 text-label-md font-semibold', st.done ? 'text-accent' : 'text-ink')}>{i + 1}</td>
                        <td className="py-2.5 text-center">
                          <button type="button" title={SET_TYPE_LABEL[st.type]} onClick={() => patchSet(ex.id, st.id, (x) => ({ ...x, type: NEXT_TYPE[x.type] }))} className={cn('inline-grid h-6 w-6 place-items-center rounded-full text-label-xs font-bold', st.type === 'normal' ? 'text-muted' : st.type === 'warmup' ? 'bg-sage-soft text-accent' : 'bg-body/10 text-body')}>
                            {SET_TYPES[st.type]}
                          </button>
                        </td>
                        <td className="tnum py-2.5 px-3 text-muted">{st.prev ? `${fromKg(st.prev.weightKg, u)} ${u} × ${st.prev.reps}` : '—'}</td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number" step={u === 'lbs' ? 2.5 : 0.5} min="0" aria-label={`Set ${i + 1} weight`}
                            value={st.weightKg == null ? '' : fromKg(st.weightKg, u)}
                            placeholder={st.targetKg != null ? String(fromKg(st.targetKg, u)) : ''}
                            onChange={(e) => patchSet(ex.id, st.id, (x) => ({ ...x, weightKg: toKg(e.target.value, u) }))}
                            className={cn('tnum h-9 w-24 rounded-full border border-transparent px-3 text-center text-body-md focus:border-primary focus:outline-none', st.done ? 'bg-card text-ink' : 'bg-card text-ink placeholder:text-muted/70')}
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number" min="1" max="100" aria-label={`Set ${i + 1} reps`}
                            value={st.reps ?? ''}
                            placeholder={st.targetReps != null ? String(st.targetReps) : ''}
                            onChange={(e) => patchSet(ex.id, st.id, (x) => ({ ...x, reps: e.target.value === '' ? null : Number(e.target.value) }))}
                            className="tnum h-9 w-20 rounded-full border border-transparent bg-card px-3 text-center text-body-md text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className="rounded-r py-2.5 pr-3 text-right">
                          <span className="inline-flex items-center gap-1">
                            <button type="button" aria-label={st.done ? 'Mark set not done' : 'Mark set done'} aria-pressed={st.done} onClick={() => toggleDone(ex, st)} className={cn('grid h-8 w-8 place-items-center rounded-full transition-transform active:scale-90', st.done ? 'bg-primary text-on-primary' : 'bg-card text-muted hover:text-accent')}><Check size={16} /></button>
                            <button type="button" aria-label="Remove set" onClick={() => removeSet(ex, st)} className="grid h-8 w-8 place-items-center rounded-full text-muted/60 hover:text-danger"><X size={14} /></button>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => addSet(ex)} className="inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-4 py-2 text-label-md text-accent hover:bg-sage-soft"><Plus size={16} /> Add Set</button>
              <label className="inline-flex cursor-pointer items-center gap-2 text-label-sm text-muted">
                <input type="checkbox" className="h-4 w-4 accent-primary" checked={ex.noteOpen} onChange={(e) => patchEx(ex.id, (x) => ({ ...x, noteOpen: e.target.checked }))} />
                <MessageSquare size={14} /> Add Execution Note
              </label>
            </div>
            {ex.noteOpen && (
              <textarea rows={2} maxLength={280} value={ex.note} onChange={(e) => patchEx(ex.id, (x) => ({ ...x, note: e.target.value }))} placeholder="Form cues, how it felt…" className="mt-3 w-full rounded-card border border-transparent bg-sage-mist px-4 py-3 text-body-md text-ink placeholder:text-muted focus:border-primary focus:bg-card focus:outline-none" />
            )}
          </Card>
        );
      })}

      {addingEx ? (
        <Card title="Add exercise">
          <ExercisePicker onPick={addExercise} onClose={() => setAddingEx(false)} />
        </Card>
      ) : (
        <Button variant="secondary" size="lg" className="w-full" onClick={() => setAddingEx(true)}><Plus size={18} /> Add Exercise</Button>
      )}

      {/* Floating rest timer */}
      {rest != null && (
        <div className="fixed bottom-24 left-1/2 z-40 w-[92%] max-w-lg -translate-x-1/2 md:bottom-8">
          <div className="flex items-center justify-between gap-2 rounded-full bg-card p-2 pl-3 shadow-modal">
            <div className="flex items-center gap-3">
              <span className="relative grid h-10 w-10 place-items-center">
                <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgb(var(--c-sage-mist))" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="#0B6BCB" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${restPct} 100`} />
                </svg>
                <Timer size={16} className="text-accent" />
              </span>
              <span className="tnum font-display text-headline-sm text-accent">Rest {fmtElapsed(rest)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => setRest((r) => Math.max(0, r - 15))}>-15s</Button>
              <Button size="sm" variant="secondary" onClick={() => setRest((r) => r + 15)}>+15s</Button>
              <Button size="sm" onClick={() => setRest(null)}>Skip <SkipForward size={14} /></Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmFinish}
        onClose={() => setConfirmFinish(false)}
        title="Finish with unticked sets?"
        message={`${totalSets - doneSets} set${totalSets - doneSets === 1 ? '' : 's'} not marked done will be discarded.`}
        confirmLabel="Finish anyway"
        onConfirm={openSummary}
      />
      <ConfirmDialog
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Discard this workout?"
        message="Nothing from this session will be saved."
        confirmLabel="Discard"
        onConfirm={discard}
      />

      <Modal
        open={Boolean(summary)}
        onClose={() => !summary?.saving && setSummary(null)}
        title="Workout summary"
        footer={summary && (
          <>
            <Button variant="ghost" disabled={summary.saving} onClick={() => setSummary(null)}>Back</Button>
            <Button loading={summary.saving} onClick={save}><Check size={16} /> Save workout</Button>
          </>
        )}
      >
        {summary && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-card bg-sage-mist/60 p-3 text-center">
                <p className="text-label-xs uppercase tracking-wide text-muted">Duration</p>
                <div className="mt-0.5 flex items-baseline justify-center gap-1">
                  <input
                    type="number" min="1" max="600" aria-label="Duration in minutes"
                    value={summary.durationMin}
                    onChange={(e) => setSummary((s) => {
                      const durationMin = e.target.value === '' ? '' : Math.min(600, Math.max(0, Number(e.target.value)));
                      return { ...s, durationMin, calories: s.caloriesEdited ? s.calories : estimateCalories(durationMin, s.intensity, user?.weightKg) ?? s.calories };
                    })}
                    className="tnum w-16 rounded-full bg-card px-2 text-center font-display text-headline-sm text-ink focus:outline-none focus:ring-2 focus:ring-focus"
                  />
                  <span className="text-body-sm text-muted">min</span>
                </div>
                <p className="text-label-xs text-muted">timer: {fmtElapsed(elapsed)}</p>
              </div>
              {[['Volume', fmtWeight(volume, unit)], ['Sets', `${doneSets}`]].map(([k, v]) => (
                <div key={k} className="rounded-card bg-sage-mist/60 p-3 text-center"><p className="text-label-xs uppercase tracking-wide text-muted">{k}</p><p className="tnum font-display text-headline-sm text-ink">{v}</p></div>
              ))}
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-label-sm text-muted"><Trophy size={14} className="text-accent" /> Personal records</p>
              {summary.prs.length === 0 ? (
                <p className="text-body-sm text-muted">No new PRs this session.</p>
              ) : (
                <ul className="space-y-1">
                  {summary.prs.map((p) => <li key={p.name} className="flex justify-between text-body-sm"><span className="text-ink">{p.name}</span><span className="tnum text-accent">{fmtWeight(p.kg, unit)}{p.prevKg != null && <span className="text-muted"> (prev {fmtWeight(p.prevKg, unit)})</span>}</span></li>)}
                </ul>
              )}
            </div>
            <ChoicePills label="Intensity" options={INTENSITIES.map((i) => ({ value: i, label: i }))} value={summary.intensity} onChange={(v) => setSummary((s) => ({ ...s, intensity: v, calories: s.caloriesEdited ? s.calories : estimateCalories(s.durationMin, v, user?.weightKg) ?? s.calories }))} />
            <Input label="Energy burned (kcal)" type="number" helper={summary.caloriesEdited ? undefined : 'Estimated from duration × intensity × your weight. Edit to override.'} value={summary.calories} onChange={(e) => setSummary((s) => ({ ...s, calories: e.target.value, caloriesEdited: true }))} />
          </div>
        )}
      </Modal>
    </div>
  );
}
