import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Moon, Plus, X } from 'lucide-react';
import { sleepApi } from '../api/sleepApi.js';
import { sleepSchema, computeSleepDuration, todayISO } from '../schemas/logSchemas.js';
import { useCrud } from '../hooks/useCrud.js';
import { useAuth } from '../hooks/useAuth.js';
import { fmtDate } from '../utils/format.js';
import { CHART, axisTick, describeSeries, tooltipStyle } from '../utils/chart.js';
import { cn } from '../utils/cn.js';
import { isoDaysAgo } from '../mocks/seed.js';
import PageHeader from '../components/PageHeader.jsx';
import RowActions from '../components/RowActions.jsx';
import {
  Button, Card, ChartCard, ConfirmDialog, EmptyState, Input, KpiCard, Loader, Table, Textarea,
} from '../components/ui/index.js';

const BLANK = { date: todayISO(), bedtime: '23:00', wakeTime: '07:00', quality: '', notes: '' };
const avg = (arr, key) => (arr.length ? Math.round((arr.reduce((a, x) => a + x[key], 0) / arr.length) * 10) / 10 : 0);
const fmtHM = (h) => (h == null ? '—' : `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`);

function QualityCircles({ value, onChange, error }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-label-md text-ink">Sleep quality</span>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} out of 5`}
            aria-pressed={n === value}
            onClick={() => onChange(n)}
            className={cn(
              'grid h-10 w-10 place-items-center rounded-full border text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
              n <= (value || 0) ? 'border-primary bg-primary text-on-primary' : 'border-ink/15 bg-sage-mist text-muted hover:border-primary/40',
            )}
          >
            {n}
          </button>
        ))}
      </div>
      {error && <p className="px-1 text-body-sm text-danger">{error}</p>}
    </div>
  );
}

export default function Sleep() {
  const { user } = useAuth();
  const targetH = user?.dailyTargets?.sleepHours || 8;
  const { items, loading, error, saving, create, update, remove } = useCrud(sleepApi);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const { register: field, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(sleepSchema),
    defaultValues: BLANK,
  });

  const liveDuration = computeSleepDuration(watch('bedtime'), watch('wakeTime'));

  const startAdd = () => { setEditing(null); reset(BLANK); };
  const startEdit = (it) => {
    setEditing(it);
    reset({ ...BLANK, ...it });
    document.getElementById('sleep-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const onSubmit = async (v) => {
    const payload = { ...v, durationH: computeSleepDuration(v.bedtime, v.wakeTime) };
    const ok = editing ? await update(editing.id, payload) : await create(payload);
    if (ok) startAdd();
  };

  const asc = [...items].sort((a, b) => (a.date < b.date ? -1 : 1));
  const last7 = asc.slice(-7);
  const last = asc[asc.length - 1];
  const loggedLast7 = new Set(items.map((x) => x.date));
  const consistency = Math.round(([0, 1, 2, 3, 4, 5, 6].filter((d) => loggedLast7.has(isoDaysAgo(d))).length / 7) * 100);

  const columns = [
    { key: 'date', header: 'Date', sortable: true, render: (r) => fmtDate(r.date) },
    { key: 'bedtime', header: 'Bedtime', align: 'right' },
    { key: 'wakeTime', header: 'Wake', align: 'right' },
    { key: 'durationH', header: 'Duration', align: 'right', sortable: true, render: (r) => fmtHM(r.durationH) },
    {
      key: 'quality', header: 'Quality', align: 'right', sortable: true,
      render: (r) => (
        <span className="inline-flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => <span key={n} className={cn('h-2 w-2 rounded-full', n <= r.quality ? 'bg-primary' : 'bg-sage-mist')} />)}
        </span>
      ),
    },
    { key: 'actions', header: '', align: 'right', render: (r) => <RowActions onEdit={() => startEdit(r)} onDelete={() => setConfirm(r)} /> },
  ];

  return (
    <div className="space-y-gutter">
      <PageHeader title="Sleep" subtitle="Track the duration and quality of your rest." />

      {loading ? (
        <Loader block label="Loading sleep…" />
      ) : error ? (
        <Card className="text-center"><p className="text-danger">Could not load sleep data.</p></Card>
      ) : (
        <>
          <div className="grid gap-gutter sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Last night" value={last ? fmtHM(last.durationH) : '—'} />
            <KpiCard label="Avg (7d)" value={fmtHM(avg(last7, 'durationH'))} />
            <KpiCard label="Avg quality (7d)" value={avg(last7, 'quality') || '—'} unit="/ 5" />
            <KpiCard label="Consistency (7d)" value={consistency} unit="%" progress={consistency} />
          </div>

          <div className="grid gap-gutter lg:grid-cols-2">
            <Card id="sleep-form" title={editing ? 'Edit sleep' : 'Log sleep'} action={
              editing && <button type="button" onClick={startAdd} className="inline-flex items-center gap-1 text-label-sm text-muted hover:text-ink"><X size={14} /> Cancel</button>
            }>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <Input label="Date" type="date" max={todayISO()} error={errors.date?.message} {...field('date')} />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Bedtime" type="time" error={errors.bedtime?.message} {...field('bedtime')} />
                  <Input label="Wake time" type="time" error={errors.wakeTime?.message} {...field('wakeTime')} />
                </div>
                <p className="rounded-full bg-sage-mist px-4 py-2 text-body-sm text-muted">
                  Duration: <span className="font-semibold text-ink">{liveDuration != null ? fmtHM(liveDuration) : '—'}</span>
                  <span className="ml-1 text-label-xs">(auto, handles past midnight)</span>
                </p>
                <QualityCircles value={watch('quality')} onChange={(n) => setValue('quality', n, { shouldValidate: true })} error={errors.quality?.message} />
                <Textarea label="Notes" placeholder="How rested do you feel?" error={errors.notes?.message} {...field('notes')} />
                <Button type="submit" loading={saving} className="w-full"><Plus size={16} /> {editing ? 'Save changes' : 'Log sleep'}</Button>
              </form>
            </Card>

            <ChartCard title="Sleep trend (7d)" empty={last7.length === 0} emptyText="Log a night to see your trend." summary={describeSeries('Sleep per night', last7.map((d) => ({ ...d, label: fmtDate(d.date) })), { y: 'durationH', unit: 'h' })}>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={last7.map((d) => ({ ...d, label: fmtDate(d.date) }))} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="sleep" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART.green} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={CHART.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={8} />
                    <YAxis domain={[0, 10]} tick={axisTick} axisLine={false} tickLine={false} width={30} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v) => [fmtHM(v), 'Slept']} />
                    <ReferenceLine y={targetH} stroke={CHART.green} strokeDasharray="5 4" label={{ value: `${targetH}h target`, position: 'insideTopRight', fill: CHART.axis, fontSize: 11 }} />
                    <Area type="monotone" dataKey="durationH" stroke={CHART.green} strokeWidth={2.5} fill="url(#sleep)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <Card title="Sleep history">
            <Table columns={columns} data={items} getRowKey={(r) => r.id} emptyState={<EmptyState icon={Moon} title="No sleep logged" description="Log a night to build your history." />} />
          </Card>
        </>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete sleep entry?"
        message={confirm ? `The entry from ${fmtDate(confirm.date)} will be removed.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </div>
  );
}
