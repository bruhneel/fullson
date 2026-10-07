import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Scale, X } from 'lucide-react';
import { weightApi } from '../api/weightApi.js';
import { weightSchema, todayISO } from '../schemas/logSchemas.js';
import { useCrud } from '../hooks/useCrud.js';
import { useAuth } from '../hooks/useAuth.js';
import { fmtDate } from '../utils/format.js';
import { CHART, axisTick, describeSeries, tooltipStyle } from '../utils/chart.js';
import { isoDaysAgo } from '../mocks/seed.js';
import PageHeader from '../components/PageHeader.jsx';
import RowActions from '../components/RowActions.jsx';
import {
  Button, Card, ChartCard, ConfirmDialog, EmptyState, Input, KpiCard, Loader, PillTabs,
} from '../components/ui/index.js';

const RANGES = [
  { value: '1M', label: '1M', days: 30 },
  { value: '3M', label: '3M', days: 90 },
  { value: '6M', label: '6M', days: 180 },
  { value: '1Y', label: '1Y', days: 365 },
];
const BLANK = { date: todayISO(), weightKg: '' };

function bmiCategory(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export default function Weight() {
  const { user } = useAuth();
  const target = user?.targetWeightKg;
  const heightM = user?.heightCm ? user.heightCm / 100 : null;
  const { items, loading, error, saving, create, update, remove } = useCrud(weightApi);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [range, setRange] = useState('3M');

  const { register: field, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(weightSchema),
    defaultValues: BLANK,
  });

  const startAdd = () => { setEditing(null); reset(BLANK); };
  const startEdit = (it) => {
    setEditing(it);
    reset({ date: it.date, weightKg: it.weightKg });
    document.getElementById('weight-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const onSubmit = async (v) => {
    const ok = editing ? await update(editing.id, v) : await create(v);
    if (ok) startAdd();
  };

  const asc = [...items].sort((a, b) => (a.date < b.date ? -1 : 1));
  const starting = asc[0]?.weightKg;
  const current = asc[asc.length - 1]?.weightKg;
  const change = current != null && starting != null ? Math.round((current - starting) * 10) / 10 : 0;
  const bmi = current != null && heightM ? Math.round((current / (heightM * heightM)) * 10) / 10 : null;

  const cutoff = isoDaysAgo(RANGES.find((r) => r.value === range).days);
  const trend = asc.filter((d) => d.date >= cutoff).map((d) => ({ ...d, label: fmtDate(d.date) }));
  const recent = [...items].slice(0, 8);

  return (
    <div className="space-y-gutter">
      <PageHeader title="Body" subtitle="Track your weight trend and body metrics over time. Your body overview lives on the dashboard." />

      {loading ? (
        <Loader block label="Loading entries…" />
      ) : error ? (
        <Card className="text-center"><p className="text-danger">Could not load weight data.</p></Card>
      ) : (
        <>
          <div className="grid gap-gutter grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <KpiCard label="Current" value={current != null ? current.toFixed(1) : '—'} unit="kg" />
            <KpiCard label="Starting" value={starting != null ? starting.toFixed(1) : '—'} unit="kg" />
            <KpiCard label="Change" value={`${change > 0 ? '+' : ''}${change}`} unit="kg" trend={{ dir: change <= 0 ? 'down' : 'up', value: `${Math.abs(change)}kg` }} />
            <KpiCard label="Target" value={target != null ? target.toFixed(1) : '—'} unit="kg" />
            <KpiCard label="BMI" value={bmi != null ? bmi.toFixed(1) : '—'} unit={bmi != null ? bmiCategory(bmi) : ''} />
          </div>

          <ChartCard
            title="Weight trend"
            action={<PillTabs size="sm" value={range} onChange={setRange} tabs={RANGES} />}
            empty={trend.length === 0}
            emptyText="No entries in this range."
            summary={describeSeries('Weight', trend, { y: 'weightKg', unit: 'kg' })}
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={axisTick} axisLine={false} tickLine={false} width={40} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} kg`, 'Weight']} />
                  {target != null && (
                    <ReferenceLine y={target} stroke={CHART.green} strokeDasharray="5 4" label={{ value: `Target ${target}kg`, position: 'insideTopRight', fill: CHART.axis, fontSize: 11 }} />
                  )}
                  <Line type="monotone" dataKey="weightKg" stroke={CHART.green} strokeWidth={2.5} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="grid gap-gutter lg:grid-cols-3">
            <Card id="weight-form" className="lg:col-span-1" title={editing ? 'Edit entry' : 'Log weight'} action={
              editing && <button type="button" onClick={startAdd} className="inline-flex items-center gap-1 text-label-sm text-muted hover:text-ink"><X size={14} /> Cancel</button>
            }>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <Input label="Date" type="date" max={todayISO()} error={errors.date?.message} {...field('date')} />
                <Input label="Weight (kg)" type="number" step="0.1" placeholder="72.5" error={errors.weightKg?.message} {...field('weightKg')} />
                <Button type="submit" loading={saving} className="w-full"><Plus size={16} /> {editing ? 'Save changes' : 'Add entry'}</Button>
              </form>
            </Card>

            <Card className="lg:col-span-2" title="Recent entries">
              {recent.length === 0 ? (
                <EmptyState icon={Scale} title="No weight logged" description="Log your weight to see your trend." />
              ) : (
                <ul className="divide-y divide-ink/[0.06]">
                  {recent.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="tnum text-label-md text-ink">{e.weightKg.toFixed(1)} kg</p>
                        <p className="text-label-xs text-muted">{fmtDate(e.date, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      </div>
                      <RowActions onEdit={() => startEdit(e)} onDelete={() => setConfirm(e)} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete weight entry?"
        message={confirm ? `The entry from ${fmtDate(confirm.date)} will be removed.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </div>
  );
}
