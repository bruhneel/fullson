import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Minus, Plus, Zap } from 'lucide-react';
import { sessionsApi } from '../api/sessionsApi.js';
import { cardioSessionSchema, INTENSITIES, todayISO } from '../schemas/logSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { useFetch } from '../hooks/useFetch.js';
import { ACTIVITY_BY_TYPE, estimateCalories, nowHHMM, rpeLabel } from '../utils/workout.js';
import { cn } from '../utils/cn.js';
import { Button, Card, ChoicePills, Input, Loader, Textarea } from '../components/ui/index.js';

const QUICK = [15, 30, 45, 60];
const intensityOptions = INTENSITIES.map((i) => ({ value: i, label: i }));
const msg = (e, fallback) => e?.response?.data?.message || e?.message || fallback;

export default function CardioSessionForm() {
  const { activityType } = useParams();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const navigate = useNavigate();
  const { user } = useAuth();
  const activity = ACTIVITY_BY_TYPE[activityType];

  // One record by id (missing or foreign id → null → "Session not found"), not the whole history.
  const { data: editing, loading: loadingEdit } = useFetch(() => (editId ? sessionsApi.get(editId).catch(() => null) : Promise.resolve(null)), [editId]);

  const {
    register: field, handleSubmit, reset, watch, setValue, getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(cardioSessionSchema),
    defaultValues: {
      date: todayISO(), startTime: nowHHMM(), type: activityType, durationMin: 45, intensity: 'Medium',
      calories: '', rpe: 6, distanceKm: '', distanceM: '', laps: '', notes: '',
    },
  });
  const durationMin = Number(watch('durationMin')) || 0;
  const intensity = watch('intensity');
  const rpe = Number(watch('rpe')) || 6;
  const [caloriesTouched, setCaloriesTouched] = useState(false);

  // Populate for edit once the record is loaded.
  useEffect(() => {
    if (!editing) return;
    setCaloriesTouched(true);
    reset({
      date: editing.date, startTime: editing.startTime || nowHHMM(), type: editing.type, durationMin: editing.durationMin,
      intensity: editing.intensity, calories: editing.calories, rpe: editing.rpe ?? 6,
      distanceKm: activity?.metric === 'km' && editing.distanceM != null ? editing.distanceM / 1000 : '',
      distanceM: activity?.metric === 'swim' && editing.distanceM != null ? editing.distanceM : '',
      laps: editing.laps ?? '', notes: editing.notes || '',
    });
  }, [editing, reset, activity]);

  // Auto-estimate calories until the user types their own number.
  useEffect(() => {
    if (caloriesTouched) return;
    const est = estimateCalories(durationMin, intensity, user?.weightKg);
    if (est != null) setValue('calories', est);
  }, [caloriesTouched, durationMin, intensity, user?.weightKg, setValue]);

  if (!activity || activity.strength) {
    return <Card className="mx-auto max-w-md text-center"><p className="text-danger">Unknown activity type.</p><Button className="mt-3" onClick={() => navigate('/log/workouts/new')}>Pick an activity</Button></Card>;
  }
  if (editId && loadingEdit) return <Loader block label="Loading session…" />;
  if (editId && !loadingEdit && !editing) {
    return <Card className="mx-auto max-w-md text-center"><p className="text-danger">Session not found.</p><Button className="mt-3" onClick={() => navigate('/log/workouts')}>Back to workouts</Button></Card>;
  }

  const bumpDuration = (d) => setValue('durationMin', Math.min(600, Math.max(1, (Number(getValues('durationMin')) || 0) + d)), { shouldValidate: true });

  const onSubmit = async (v) => {
    const payload = {
      date: v.date, startTime: v.startTime, type: v.type, name: editing?.name || activity.label,
      durationMin: v.durationMin, intensity: v.intensity, calories: v.calories, rpe: v.rpe, notes: v.notes ?? '',
    };
    // Blank optional fields go as null (not left out): the server merges the body into the saved
    // session, so a missing key would keep the old value when editing.
    if (activity.metric === 'km') payload.distanceM = v.distanceKm != null ? Math.round(v.distanceKm * 1000) : null;
    if (activity.metric === 'swim') {
      payload.distanceM = v.distanceM ?? null;
      payload.laps = v.laps ?? null;
    }
    try {
      if (editing) await sessionsApi.update(editing.id, payload);
      else await sessionsApi.create(payload);
      toast.success(editing ? 'Session updated' : 'Workout logged');
      navigate('/log/workouts');
    } catch (e) {
      toast.error(msg(e, 'Could not save session'));
    }
  };

  const Icon = activity.icon;
  const eyebrow = 'mb-1 block text-label-xs uppercase tracking-wider text-muted';

  return (
    <div className="mx-auto max-w-2xl">
      <Card padded={false}>
        <div className="border-b border-ink/[0.06] p-6">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-sm bg-primary text-on-primary"><Icon size={15} /></span>
            <span className="text-label-xs uppercase tracking-wider text-accent">{activity.label} · {activity.descriptor}</span>
          </div>
          <h1 className="font-display text-headline-md text-ink">{editing ? `Edit ${activity.label} Session` : `Log ${activity.label} Session`}</h1>
          <p className="text-body-sm text-muted">Record duration, effort and how it felt.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-6" noValidate>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Date" type="date" max={todayISO()} error={errors.date?.message} {...field('date')} />
            <Input label="Start time" type="time" error={errors.startTime?.message} {...field('startTime')} />
            <div className="flex items-end">
              <Button type="button" variant="secondary" className="w-full" onClick={() => { setValue('date', todayISO(), { shouldValidate: true }); setValue('startTime', nowHHMM(), { shouldValidate: true }); }}>
                <Zap size={14} /> Set to Now
              </Button>
            </div>
          </div>

          {/* Duration stepper */}
          <div className="flex flex-col items-center rounded-card bg-sage-mist/60 p-4">
            <span className={eyebrow}>Total duration</span>
            <div className="my-1 flex items-center gap-6">
              <button type="button" aria-label="Minus 5 minutes" onClick={() => bumpDuration(-5)} className="grid h-9 w-9 place-items-center rounded-full bg-card text-ink shadow-card hover:bg-sage-soft"><Minus size={16} /></button>
              <div className="flex items-baseline gap-1">
                <input
                  type="number"
                  aria-label="Duration in minutes"
                  className="tnum w-24 bg-transparent text-center font-display text-metric-xl text-ink focus:outline-none"
                  {...field('durationMin')}
                />
                <span className="text-body-md text-muted">min</span>
              </div>
              <button type="button" aria-label="Plus 5 minutes" onClick={() => bumpDuration(5)} className="grid h-9 w-9 place-items-center rounded-full bg-card text-ink shadow-card hover:bg-sage-soft"><Plus size={16} /></button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-label-xs text-muted">Quick:</span>
              {QUICK.map((q) => (
                <button key={q} type="button" onClick={() => bumpDuration(q)} className="rounded-full border border-ink/10 bg-card px-2.5 py-0.5 text-label-xs text-ink hover:border-primary">+{q}m</button>
              ))}
            </div>
            {errors.durationMin && <p className="mt-1 text-body-sm text-danger">{errors.durationMin.message}</p>}
          </div>

          <ChoicePills
            label="Intensity"
            options={intensityOptions}
            value={intensity}
            onChange={(v) => setValue('intensity', v, { shouldValidate: true })}
            error={errors.intensity?.message}
            wrapClassName="grid grid-cols-3 gap-2 [&>button]:justify-center"
          />

          <div className={cn('grid gap-3', activity.metric ? 'sm:grid-cols-2' : '')}>
            <Input
              label="Energy burned (kcal)"
              type="number"
              helper={caloriesTouched ? undefined : `Estimated from duration × intensity × your weight (${user?.weightKg ?? '—'} kg). Edit to override.`}
              error={errors.calories?.message}
              {...field('calories', { onChange: () => setCaloriesTouched(true) })}
            />
            {activity.metric === 'km' && (
              <Input label="Distance (km)" type="number" step="0.1" placeholder="5.0" error={errors.distanceKm?.message} {...field('distanceKm')} />
            )}
            {activity.metric === 'swim' && (
              <div className="grid grid-cols-2 gap-3">
                <Input label="Distance (m)" type="number" placeholder="1600" error={errors.distanceM?.message} {...field('distanceM')} />
                <Input label="Laps" type="number" placeholder="32" error={errors.laps?.message} {...field('laps')} />
              </div>
            )}
          </div>

          {/* RPE */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-label-xs uppercase tracking-wider text-muted">Perceived exertion (RPE)</span>
              <span className="tnum rounded-sm bg-sage-soft px-2 py-0.5 text-label-sm font-semibold text-accent">{rpe} / 10 ({rpeLabel(rpe)})</span>
            </div>
            <input type="range" min="1" max="10" step="1" aria-label="RPE" className="w-full cursor-pointer accent-primary" {...field('rpe')} />
            <div className="mt-1 flex justify-between text-label-xs text-muted">
              <span>1 Very gentle</span><span>5 Target</span><span>10 Absolute limit</span>
            </div>
            {errors.rpe && <p className="text-body-sm text-danger">{errors.rpe.message}</p>}
          </div>

          <Textarea label="Session notes" rows={2} placeholder="How did it feel?" error={errors.notes?.message} {...field('notes')} />

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <Button type="submit" loading={isSubmitting} className="flex-1"><Check size={16} /> {editing ? 'Save changes' : 'Save Workout Log'}</Button>
            <Button type="button" variant="secondary" onClick={() => navigate(editing ? '/log/workouts' : '/log/workouts/new')}>Cancel</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
