import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  Activity, Bike, Dumbbell, Flower2, Footprints, HeartPulse, Trophy, Waves, Zap, Plus, X,
} from 'lucide-react';
import { workoutApi } from '../api/workoutApi.js';
import { workoutSchema, WORKOUT_TYPES, INTENSITIES, todayISO } from '../schemas/logSchemas.js';
import { useCrud } from '../hooks/useCrud.js';
import { fmtDate } from '../utils/format.js';
import { tooltipStyle } from '../utils/chart.js';
import PageHeader from '../components/PageHeader.jsx';
import RowActions from '../components/RowActions.jsx';
import {
  Button, Card, ChartCard, ChoicePills, ConfirmDialog, EmptyState, Input, KpiCard, Loader, Select, Table, Textarea,
} from '../components/ui/index.js';

const PIE = ['#2F5D3A', '#8FB39A', '#C0392B', '#244C2E', '#6B7280', '#E57373', '#1E4327', '#B0BEC5', '#A5D6A7'];
const TYPE_ICON = {
  Strength: Dumbbell, Cardio: HeartPulse, Cycling: Bike, Running: Footprints,
  Swimming: Waves, Yoga: Flower2, HIIT: Zap, Sports: Trophy, Other: Activity,
};
const INTENSITY_TAG = { Low: 'bg-sage-mist text-accent', Medium: 'bg-sage-soft text-accent', High: 'bg-body/10 text-body' };
const typeOptions = WORKOUT_TYPES.map((t) => ({ value: t, label: t, icon: TYPE_ICON[t] }));
const intensityOptions = INTENSITIES.map((i) => ({ value: i, label: i }));

const isThisWeek = (iso) => (Date.now() - new Date(`${iso}T00:00:00`).getTime()) / 86400000 <= 7;
const BLANK = { date: todayISO(), type: '', name: '', durationMin: '', intensity: '', calories: '', notes: '' };

export default function Workouts() {
  const { items, loading, error, saving, create, update, remove } = useCrud(workoutApi);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');

  const {
    register: field, handleSubmit, reset, watch, setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(workoutSchema), defaultValues: BLANK });

  const startAdd = () => { setEditing(null); reset(BLANK); };
  const startEdit = (it) => {
    setEditing(it);
    reset({ ...BLANK, ...it });
    document.getElementById('workout-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const onSubmit = async (v) => {
    const ok = editing ? await update(editing.id, v) : await create(v);
    if (ok) startAdd();
  };

  const week = items.filter((w) => isThisWeek(w.date));
  const totalMin = week.reduce((a, w) => a + w.durationMin, 0);
  const totalKcal = week.reduce((a, w) => a + w.calories, 0);

  const split = WORKOUT_TYPES
    .map((t) => ({ name: t, value: items.filter((w) => w.type === t).length }))
    .filter((d) => d.value > 0);
  const shown = typeFilter ? items.filter((w) => w.type === typeFilter) : items;

  const columns = [
    { key: 'date', header: 'Date', sortable: true, render: (r) => fmtDate(r.date) },
    {
      key: 'name', header: 'Workout', sortable: true,
      render: (r) => {
        const Icon = TYPE_ICON[r.type] || Activity;
        return (
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sage-mist text-accent"><Icon size={15} /></span>
            <div className="min-w-0">
              <p className="truncate text-label-md text-ink">{r.name}</p>
              <p className="text-label-xs text-muted">{r.type}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'intensity', header: 'Intensity', sortable: true,
      render: (r) => <span className={`rounded-full px-2.5 py-1 text-label-sm ${INTENSITY_TAG[r.intensity] || 'bg-sage-mist text-accent'}`}>{r.intensity}</span>,
    },
    { key: 'durationMin', header: 'Min', align: 'right', sortable: true },
    { key: 'calories', header: 'kcal', align: 'right', sortable: true },
    { key: 'actions', header: '', align: 'right', render: (r) => <RowActions onEdit={() => startEdit(r)} onDelete={() => setConfirm(r)} /> },
  ];

  return (
    <div className="space-y-gutter">
      <PageHeader title="Workouts" subtitle="Log training sessions and review your history." />

      {loading ? (
        <Loader block label="Loading workouts…" />
      ) : error ? (
        <Card className="text-center"><p className="text-danger">Could not load workouts.</p></Card>
      ) : (
        <>
          <div className="grid gap-gutter sm:grid-cols-3">
            <KpiCard label="Sessions (7d)" value={week.length} />
            <KpiCard label="Minutes (7d)" value={totalMin} />
            <KpiCard label="Calories (7d)" value={totalKcal.toLocaleString()} unit="kcal" />
          </div>

          <div className="grid gap-gutter lg:grid-cols-3">
            {/* Form + type split */}
            <div className="space-y-gutter lg:col-span-1">
              <Card id="workout-form" title={editing ? 'Edit session' : 'Session details'} action={
                editing && <button type="button" onClick={startAdd} className="inline-flex items-center gap-1 text-label-sm text-muted hover:text-ink"><X size={14} /> Cancel</button>
              }>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  <ChoicePills
                    label="Activity type"
                    options={typeOptions}
                    value={watch('type')}
                    onChange={(v) => setValue('type', v, { shouldValidate: true })}
                    error={errors.type?.message}
                  />
                  <Input label="Name" placeholder="Morning Run" error={errors.name?.message} {...field('name')} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Date" type="date" max={todayISO()} error={errors.date?.message} {...field('date')} />
                    <Input label="Duration (min)" type="number" placeholder="45" error={errors.durationMin?.message} {...field('durationMin')} />
                  </div>
                  <ChoicePills
                    label="Intensity"
                    options={intensityOptions}
                    value={watch('intensity')}
                    onChange={(v) => setValue('intensity', v, { shouldValidate: true })}
                    error={errors.intensity?.message}
                  />
                  <Input label="Calories burned" type="number" placeholder="320" error={errors.calories?.message} {...field('calories')} />
                  <Textarea label="Notes" placeholder="How did it feel?" error={errors.notes?.message} {...field('notes')} />
                  <Button type="submit" loading={saving} className="w-full">
                    <Plus size={16} /> {editing ? 'Save changes' : 'Log workout'}
                  </Button>
                </form>
              </Card>

              <ChartCard title="Type split" empty={split.length === 0} emptyText="Log a session to see your mix.">
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={split} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                        {split.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>

            {/* History */}
            <Card
              className="lg:col-span-2"
              title="Recent workouts"
              action={
                <Select
                  className="h-9"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  options={[{ value: '', label: 'All types' }, ...WORKOUT_TYPES.map((t) => ({ value: t, label: t }))]}
                />
              }
            >
              <Table
                columns={columns}
                data={shown}
                getRowKey={(r) => r.id}
                emptyState={<EmptyState icon={Dumbbell} title={typeFilter ? 'No sessions of this type' : 'No workouts yet'} description="Log a session from the form to see it here." />}
              />
            </Card>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete workout?"
        message={confirm ? `“${confirm.name}” will be permanently removed.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </div>
  );
}
