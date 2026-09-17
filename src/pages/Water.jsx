import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Droplet, Plus, Trash2 } from 'lucide-react';
import { waterApi } from '../api/waterApi.js';
import { waterSchema, todayISO } from '../schemas/logSchemas.js';
import { useCrud } from '../hooks/useCrud.js';
import { useAuth } from '../hooks/useAuth.js';
import { fmtDate } from '../utils/format.js';
import { CHART, axisTick, tooltipStyle } from '../utils/chart.js';
import { isoDaysAgo } from '../mocks/seed.js';
import PageHeader from '../components/PageHeader.jsx';
import { Button, Card, ChartCard, ConfirmDialog, EmptyState, Input, Loader, Modal } from '../components/ui/index.js';

const QUICK = [250, 500, 750];

// Circular progress ring — fill caps at 100%, but the real percentage is shown in the label.
function Ring({ value, target }) {
  const pct = target ? Math.round((value / target) * 100) : 0;
  const R = 82;
  const C = 2 * Math.PI * R;
  const dash = C * (1 - Math.min(100, pct) / 100);
  const remaining = Math.max(0, target - value);
  return (
    <div className="relative mx-auto h-52 w-52">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <circle cx="100" cy="100" r={R} fill="none" stroke="rgb(var(--c-sage-mist))" strokeWidth="16" />
        <circle
          cx="100" cy="100" r={R} fill="none" stroke={CHART.green} strokeWidth="16" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={dash} className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="tnum font-display text-metric-xl text-ink">{value.toLocaleString()}</p>
        <p className="text-body-sm text-muted">/ {target.toLocaleString()} ml</p>
        <p className="mt-1 text-label-sm font-semibold text-accent">
          {pct >= 100 ? `${pct}% · Goal met` : `${pct}% of goal`}
        </p>
        {pct < 100 && <p className="text-label-xs text-muted">{remaining.toLocaleString()} ml to go</p>}
      </div>
    </div>
  );
}

export default function Water() {
  const { user } = useAuth();
  const target = user?.dailyTargets?.waterMl || 2500;
  const { items, loading, error, saving, create, update, remove } = useCrud(waterApi);
  const [custom, setCustom] = useState('');
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const { register: field, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(waterSchema),
    defaultValues: { date: todayISO(), amountMl: '' },
  });

  const add = (amountMl) => create({ date: todayISO(), amountMl });
  const addCustom = () => {
    const n = Number(custom);
    if (!n || n < 1 || n > 5000) return;
    add(n).then((ok) => ok && setCustom(''));
  };
  const openEdit = (it) => { setEditing(it); reset({ date: it.date, amountMl: it.amountMl }); };
  const onEditSubmit = async (v) => { if (await update(editing.id, v)) setEditing(null); };

  const byDay = items.reduce((acc, x) => ((acc[x.date] = (acc[x.date] || 0) + x.amountMl), acc), {});
  const today = byDay[todayISO()] || 0;
  const todayEntries = items.filter((x) => x.date === todayISO());
  const week = Array.from({ length: 7 }, (_, i) => {
    const iso = isoDaysAgo(6 - i);
    return { iso, label: fmtDate(iso), value: byDay[iso] || 0 };
  });

  return (
    <div className="space-y-gutter">
      <PageHeader title="Hydration" subtitle="Log your water intake and hit your daily goal." />

      {loading ? (
        <Loader block label="Loading hydration…" />
      ) : error ? (
        <Card className="text-center"><p className="text-danger">Could not load water data.</p></Card>
      ) : (
        <>
          <div className="grid gap-gutter lg:grid-cols-2">
            {/* Ring + quick add */}
            <Card title="Daily intake" action={<span className="text-label-sm text-muted">Target {target.toLocaleString()} ml</span>}>
              <Ring value={today} target={target} />
              <div className="mt-6 grid grid-cols-3 gap-2">
                {QUICK.map((ml) => (
                  <Button key={ml} variant="secondary" disabled={saving} onClick={() => add(ml)}>+{ml}</Button>
                ))}
              </div>
              <div className="mt-3 flex items-end gap-2">
                <Input
                  containerClassName="flex-1"
                  label="Custom amount (ml)"
                  type="number"
                  placeholder="e.g. 400"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustom()}
                />
                <Button onClick={addCustom} loading={saving} className="mb-0.5"><Plus size={16} /> Add</Button>
              </div>
            </Card>

            {/* Today's timeline */}
            <Card title="Today’s log" action={<span className="text-label-sm text-muted">{today.toLocaleString()} ml</span>}>
              {todayEntries.length === 0 ? (
                <EmptyState icon={Droplet} title="Nothing logged today" description="Use quick add or a custom amount to start." />
              ) : (
                <ul className="divide-y divide-ink/[0.06]">
                  {todayEntries.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-sage-mist text-accent"><Droplet size={16} /></span>
                        <button type="button" onClick={() => openEdit(e)} className="tnum text-label-md text-ink hover:text-accent">{e.amountMl.toLocaleString()} ml</button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirm(e)}
                        aria-label="Delete entry"
                        className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Weekly bars with goal line */}
          <ChartCard title="This week" empty={week.every((d) => d.value === 0)} emptyText="Log water to see your weekly volume.">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={week} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={8} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
                  <Tooltip cursor={{ fill: 'transparent' }} contentStyle={tooltipStyle} formatter={(v) => [`${v} ml`, 'Intake']} />
                  <ReferenceLine y={target} stroke={CHART.green} strokeDasharray="5 4" label={{ value: `Goal ${target}`, position: 'insideTopRight', fill: CHART.axis, fontSize: 11 }} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {week.map((d) => <Cell key={d.iso} fill={d.iso === todayISO() ? CHART.green : CHART.greenSoft} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit water entry"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <Button loading={saving} onClick={handleSubmit(onEditSubmit)}>Save</Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onEditSubmit)} className="space-y-4" noValidate>
          <Input label="Date" type="date" max={todayISO()} error={errors.date?.message} {...field('date')} />
          <Input label="Amount (ml)" type="number" error={errors.amountMl?.message} {...field('amountMl')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete entry?"
        message={confirm ? `This ${confirm.amountMl.toLocaleString()} ml entry will be removed.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </div>
  );
}
