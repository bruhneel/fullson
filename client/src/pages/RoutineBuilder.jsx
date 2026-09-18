import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { routinesApi } from '../api/routinesApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { useFetch } from '../hooks/useFetch.js';
import { fromKg, localId, toKg } from '../utils/workout.js';
import PageHeader from '../components/PageHeader.jsx';
import ExercisePicker from '../components/ExercisePicker.jsx';
import { Button, Card, Input, Loader } from '../components/ui/index.js';

const EQUIPMENT = ['Full gym', 'Dumbbells only', 'Bodyweight only', 'Home gym', 'Kettlebells'];
const GOALS = ['Hypertrophy', 'Strength', 'General fitness', 'Fat loss', 'Endurance'];
const msg = (e, fallback) => e?.response?.data?.message || e?.message || fallback;

const blankDay = () => ({ key: localId('day'), name: '', muscles: '', exercises: [] });
const blankExercise = (ex) => ({ key: localId('rx'), exerciseId: ex.id, name: ex.name, muscles: ex.muscles || [], sets: 3, reps: '8-10', targetKg: null, restSec: 90, warmup: false });

// Validates + converts the form into the routine body the API expects (weights in kg).
function toPayload(form) {
  const errors = [];
  if (form.name.trim().length < 2) errors.push('Give the routine a name.');
  if (!form.goal.trim()) errors.push('Pick a goal.');
  if (!form.equipment.trim()) errors.push('Pick the equipment.');
  if (form.days.length === 0) errors.push('Add at least one day.');
  form.days.forEach((d, i) => {
    if (!d.name.trim()) errors.push(`Day ${i + 1} needs a name.`);
    if (d.exercises.length === 0) errors.push(`${d.name.trim() || `Day ${i + 1}`} needs at least one exercise.`);
    d.exercises.forEach((x) => {
      if (!(x.sets >= 1 && x.sets <= 20)) errors.push(`${x.name}: sets must be 1–20.`);
      if (!String(x.reps).trim()) errors.push(`${x.name}: reps are required.`);
    });
  });
  if (errors.length) return { errors };
  return {
    payload: {
      name: form.name.trim(),
      goal: form.goal.trim(),
      equipment: form.equipment.trim(),
      daysPerWeek: form.days.length,
      ...(form.durationMin && { durationMin: Number(form.durationMin) }),
      source: 'user',
      days: form.days.map((d) => ({
        ...(d.id && { id: d.id }),
        name: d.name.trim(),
        muscles: d.muscles.split(',').map((m) => m.trim()).filter(Boolean),
        exercises: d.exercises.map((x) => ({
          ...(x.exerciseId && { exerciseId: x.exerciseId }),
          name: x.name,
          muscles: x.muscles,
          sets: Number(x.sets),
          reps: String(x.reps).trim(),
          targetReps: Number(String(x.reps).split('-')[0]) || undefined,
          ...(x.targetKg != null && x.targetKg !== '' && { targetKg: Number(x.targetKg) }),
          ...(x.restSec !== '' && x.restSec != null && { restSec: Number(x.restSec) }),
          ...(x.warmup && { warmup: true }),
        })),
      })),
    },
  };
}

function fromRoutine(r) {
  return {
    name: r.name, goal: r.goal, equipment: r.equipment, durationMin: r.durationMin ?? '',
    days: r.days.map((d) => ({
      key: localId('day'), id: d.id, name: d.name, muscles: (d.muscles || []).join(', '),
      exercises: d.exercises.map((x) => ({ key: localId('rx'), exerciseId: x.exerciseId, name: x.name, muscles: x.muscles || [], sets: x.sets, reps: x.reps, targetKg: x.targetKg ?? null, restSec: x.restSec ?? '', warmup: Boolean(x.warmup) })),
    })),
  };
}

export default function RoutineBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const unit = user?.unitPreference || 'kg';
  const { data: routines, loading } = useFetch(() => (id ? routinesApi.list() : Promise.resolve(null)), [id]);
  const existing = id ? (routines || []).find((r) => r.id === id) : null;

  const [form, setForm] = useState({ name: '', goal: 'Hypertrophy', equipment: 'Full gym', durationMin: '', days: [blankDay()] });
  const [picking, setPicking] = useState(null); // day key with the picker open
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (existing) setForm(fromRoutine(existing)); }, [existing]);

  const patchDay = (key, fn) => setForm((f) => ({ ...f, days: f.days.map((d) => (d.key === key ? fn(d) : d)) }));
  const patchEx = (dayKey, exKey, fn) => patchDay(dayKey, (d) => ({ ...d, exercises: d.exercises.map((x) => (x.key === exKey ? fn(x) : x)) }));

  const save = async () => {
    const { errors, payload } = toPayload(form);
    if (errors) { toast.error(errors[0]); return; }
    setSaving(true);
    try {
      if (existing) await routinesApi.update(existing.id, payload);
      else await routinesApi.create(payload);
      toast.success(existing ? 'Routine updated' : 'Routine saved');
      navigate('/log/workouts?tab=routines');
    } catch (e) {
      toast.error(msg(e, 'Could not save routine'));
    } finally {
      setSaving(false);
    }
  };

  if (id && loading) return <Loader block label="Loading routine…" />;
  if (id && !loading && !existing) return <Card className="mx-auto max-w-md text-center"><p className="text-danger">Routine not found.</p><Button className="mt-3" onClick={() => navigate('/log/workouts?tab=routines')}>Back to routines</Button></Card>;

  const chip = (active) => `rounded-full border px-3 py-1.5 text-label-sm transition-colors ${active ? 'border-primary bg-primary text-on-primary' : 'border-ink/10 bg-sage-mist text-ink hover:border-primary/40'}`;

  return (
    <div className="space-y-gutter">
      <PageHeader
        title={existing ? 'Edit routine' : 'New routine'}
        subtitle="Build your own split: days, exercises, target sets, reps and weights."
        action={<Button variant="secondary" onClick={() => navigate('/log/workouts?tab=routines')}><X size={16} /> Cancel</Button>}
      />

      <Card title="Routine">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" placeholder="Push Pull Legs" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Input label="Session length (min, optional)" type="number" placeholder="60" value={form.durationMin} onChange={(e) => setForm((f) => ({ ...f, durationMin: e.target.value }))} />
          <div className="flex flex-col gap-1.5">
            <span className="text-label-md text-ink">Goal</span>
            <div className="flex flex-wrap gap-2">
              {GOALS.map((g) => <button key={g} type="button" className={chip(form.goal === g)} onClick={() => setForm((f) => ({ ...f, goal: g }))}>{g}</button>)}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-label-md text-ink">Equipment</span>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT.map((g) => <button key={g} type="button" className={chip(form.equipment === g)} onClick={() => setForm((f) => ({ ...f, equipment: g }))}>{g}</button>)}
            </div>
          </div>
        </div>
      </Card>

      {form.days.map((d, di) => (
        <Card key={d.key} title={`Day ${di + 1}`} action={
          <button type="button" onClick={() => setForm((f) => ({ ...f, days: f.days.filter((x) => x.key !== d.key) }))} aria-label="Remove day" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"><Trash2 size={15} /></button>
        }>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Day name" placeholder="Push Day" value={d.name} onChange={(e) => patchDay(d.key, (x) => ({ ...x, name: e.target.value }))} />
            <Input label="Muscle groups (comma-separated)" placeholder="Chest, Delts, Triceps" value={d.muscles} onChange={(e) => patchDay(d.key, (x) => ({ ...x, muscles: e.target.value }))} />
          </div>

          {d.exercises.length > 0 && (
            <div className="-mx-2 mt-4 overflow-x-auto px-2">
              <table className="w-full min-w-[560px] text-body-sm">
                <thead>
                  <tr className="text-label-xs uppercase tracking-wider text-muted">
                    <th className="py-2 pl-2 text-left">Exercise</th>
                    <th className="w-20 py-2 px-2 text-left">Sets</th>
                    <th className="w-24 py-2 px-2 text-left">Reps</th>
                    <th className="w-28 py-2 px-2 text-left">Target ({unit})</th>
                    <th className="w-24 py-2 px-2 text-left">Rest (s)</th>
                    <th className="w-20 py-2 px-2 text-center">Warm-up</th>
                    <th className="w-10 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {d.exercises.map((x) => (
                    <tr key={x.key} className="border-t border-ink/[0.05]">
                      <td className="py-2 pl-2"><p className="text-label-md text-ink">{x.name}</p><p className="text-label-xs text-muted">{x.muscles.join(', ')}</p></td>
                      <td className="py-2 px-2"><input type="number" min="1" max="20" value={x.sets} onChange={(e) => patchEx(d.key, x.key, (y) => ({ ...y, sets: e.target.value }))} className="tnum h-9 w-16 rounded-full bg-sage-mist px-3 text-center text-ink focus:outline-none" /></td>
                      <td className="py-2 px-2"><input value={x.reps} onChange={(e) => patchEx(d.key, x.key, (y) => ({ ...y, reps: e.target.value }))} placeholder="8-10" className="tnum h-9 w-20 rounded-full bg-sage-mist px-3 text-center text-ink focus:outline-none" /></td>
                      <td className="py-2 px-2"><input type="number" step={unit === 'lbs' ? 2.5 : 0.5} min="0" value={x.targetKg == null ? '' : fromKg(x.targetKg, unit)} onChange={(e) => patchEx(d.key, x.key, (y) => ({ ...y, targetKg: toKg(e.target.value, unit) }))} placeholder="—" className="tnum h-9 w-24 rounded-full bg-sage-mist px-3 text-center text-ink placeholder:text-muted/70 focus:outline-none" /></td>
                      <td className="py-2 px-2"><input type="number" min="0" max="600" step="15" value={x.restSec} onChange={(e) => patchEx(d.key, x.key, (y) => ({ ...y, restSec: e.target.value }))} className="tnum h-9 w-20 rounded-full bg-sage-mist px-3 text-center text-ink focus:outline-none" /></td>
                      <td className="py-2 px-2 text-center"><input type="checkbox" className="h-4 w-4 accent-primary" checked={x.warmup} onChange={(e) => patchEx(d.key, x.key, (y) => ({ ...y, warmup: e.target.checked }))} /></td>
                      <td className="py-2 text-right"><button type="button" aria-label="Remove exercise" onClick={() => patchDay(d.key, (y) => ({ ...y, exercises: y.exercises.filter((z) => z.key !== x.key) }))} className="grid h-8 w-8 place-items-center rounded-full text-muted/60 hover:text-danger"><X size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4">
            {picking === d.key ? (
              <ExercisePicker
                onPick={(ex) => { patchDay(d.key, (y) => ({ ...y, exercises: [...y.exercises, blankExercise(ex)] })); }}
                onClose={() => setPicking(null)}
              />
            ) : (
              <button type="button" onClick={() => setPicking(d.key)} className="inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-4 py-2 text-label-md text-accent hover:bg-sage-soft"><Plus size={16} /> Add exercise</button>
            )}
          </div>
        </Card>
      ))}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="secondary" disabled={form.days.length >= 7} onClick={() => setForm((f) => ({ ...f, days: [...f.days, blankDay()] }))}><Plus size={16} /> Add day</Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => navigate('/log/workouts?tab=routines')}>Cancel</Button>
          <Button loading={saving} onClick={save}><Check size={16} /> {existing ? 'Save changes' : 'Save routine'}</Button>
        </div>
      </div>
    </div>
  );
}
