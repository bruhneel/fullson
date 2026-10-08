import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Activity, Dumbbell, Pencil, Play, Plus, Sparkles, Trash2 } from 'lucide-react';
import { sessionsApi } from '../api/sessionsApi.js';
import { routinesApi } from '../api/routinesApi.js';
import { WORKOUT_TYPES } from '../schemas/logSchemas.js';
import { useCrud } from '../hooks/useCrud.js';
import { useAuth } from '../hooks/useAuth.js';
import { useStartWorkout } from '../hooks/useStartWorkout.js';
import { TYPE_ICON, fmtWeight } from '../utils/workout.js';
import { fmtDate } from '../utils/format.js';
import { tooltipStyle } from '../utils/chart.js';
import PageHeader from '../components/PageHeader.jsx';
import RowActions from '../components/RowActions.jsx';
import {
  Button, Card, ChartCard, ConfirmDialog, EmptyState, KpiCard, Loader, PillTabs, Select, Table,
} from '../components/ui/index.js';

const PIE = ['#0B6BCB', '#8EC5F0', '#C0392B', '#0A5A9E', '#6B7280', '#E57373', '#08497F', '#B0BEC5', '#B5D9F5'];
const INTENSITY_TAG = { Low: 'bg-sage-mist text-accent', Medium: 'bg-sage-soft text-accent', High: 'bg-body/10 text-body' };
const TABS = [{ value: 'history', label: 'History' }, { value: 'routines', label: 'Routines' }];

const isThisWeek = (iso) => (Date.now() - new Date(`${iso}T00:00:00`).getTime()) / 86400000 <= 7;

function sessionMeta(r, unit) {
  if (Array.isArray(r.exercises)) return `${r.type} · ${r.exercises.length} exercises · ${fmtWeight(r.volumeKg || 0, unit)}`;
  if (r.distanceM != null) return `${r.type} · ${r.type === 'Swimming' ? `${r.distanceM.toLocaleString()} m${r.laps ? ` · ${r.laps} laps` : ''}` : `${(r.distanceM / 1000).toFixed(1)} km`}`;
  return r.type;
}

function History({ unit }) {
  const navigate = useNavigate();
  const { items, loading, error, saving, remove } = useCrud(sessionsApi);
  const [confirm, setConfirm] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');

  const week = items.filter((w) => isThisWeek(w.date));
  const totalMin = week.reduce((a, w) => a + w.durationMin, 0);
  const totalKcal = week.reduce((a, w) => a + w.calories, 0);
  const split = WORKOUT_TYPES.map((t) => ({ name: t, value: items.filter((w) => w.type === t).length })).filter((d) => d.value > 0);
  const shown = typeFilter ? items.filter((w) => w.type === typeFilter) : items;

  const edit = (r) => {
    if (Array.isArray(r.exercises)) { toast('Strength sessions are logged live — start a new workout to record another.'); return; }
    navigate(`/log/workouts/new/${r.type}?edit=${r.id}`);
  };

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
              <p className="text-label-xs text-muted">{sessionMeta(r, unit)}</p>
            </div>
          </div>
        );
      },
    },
    { key: 'intensity', header: 'Intensity', sortable: true, render: (r) => <span className={`rounded-full px-2.5 py-1 text-label-sm ${INTENSITY_TAG[r.intensity] || 'bg-sage-mist text-accent'}`}>{r.intensity}</span> },
    { key: 'durationMin', header: 'Min', align: 'right', sortable: true },
    { key: 'rpe', header: 'RPE', align: 'right', sortable: true, render: (r) => r.rpe ?? '—' },
    { key: 'calories', header: 'kcal', align: 'right', sortable: true },
    { key: 'actions', header: '', align: 'right', render: (r) => <RowActions onEdit={() => edit(r)} onDelete={() => setConfirm(r)} /> },
  ];

  if (loading) return <Loader block label="Loading workouts…" />;
  if (error) return <Card className="text-center"><p className="text-danger">Could not load workouts.</p></Card>;

  return (
    <>
      <div className="grid gap-gutter sm:grid-cols-3">
        <KpiCard label="Sessions (7d)" value={week.length} />
        <KpiCard label="Minutes (7d)" value={totalMin} />
        <KpiCard label="Calories (7d)" value={totalKcal.toLocaleString()} unit="kcal" />
      </div>

      <div className="grid gap-gutter lg:grid-cols-3">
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

        <Card
          className="lg:col-span-2"
          title="Recent workouts"
          action={<Select className="h-9" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} options={[{ value: '', label: 'All types' }, ...WORKOUT_TYPES.map((t) => ({ value: t, label: t }))]} />}
        >
          <Table
            columns={columns}
            data={shown}
            getRowKey={(r) => r.id}
            emptyState={<EmptyState icon={Dumbbell} title={typeFilter ? 'No sessions of this type' : 'No workouts yet'} description="Start a new session to see it here." action={!typeFilter && <Button size="sm" onClick={() => navigate('/log/workouts/new')}>Start new session</Button>} />}
          />
        </Card>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete workout?"
        message={confirm ? `“${confirm.name}” will be permanently removed.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </>
  );
}

function Routines() {
  const navigate = useNavigate();
  const { items, loading, error, saving, remove } = useCrud(routinesApi);
  const { start, starting } = useStartWorkout();
  const [confirm, setConfirm] = useState(null);

  if (loading) return <Loader block label="Loading routines…" />;
  if (error) return <Card className="text-center"><p className="text-danger">Could not load routines.</p></Card>;
  if (items.length === 0) {
    return <Card><EmptyState icon={Dumbbell} title="No routines yet" description="Build your own split or ask the AI Coach for one." action={<Button size="sm" onClick={() => navigate('/log/workouts/routines/new')}><Plus size={14} /> New routine</Button>} /></Card>;
  }

  return (
    <>
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => navigate('/log/workouts/routines/new')}><Plus size={14} /> New routine</Button>
      </div>
      <div className="grid gap-gutter lg:grid-cols-2">
        {items.map((r) => (
          <Card key={r.id} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-headline-sm text-ink">{r.name}</h3>
                  {r.source === 'ai' && <span className="inline-flex items-center gap-1 rounded-sm bg-sage-soft px-2 py-0.5 text-label-xs text-accent"><Sparkles size={11} /> AI generated</span>}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[r.goal, `${r.daysPerWeek} days / week`, r.equipment, r.durationMin && `~${r.durationMin} min`].filter(Boolean).map((t) => (
                    <span key={t} className="rounded-full bg-sage-mist px-2.5 py-0.5 text-label-xs text-muted">{t}</span>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={() => navigate(`/log/workouts/routines/${r.id}`)} aria-label="Edit routine" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-sage-mist hover:text-ink"><Pencil size={15} /></button>
                <button type="button" onClick={() => setConfirm(r)} aria-label="Delete routine" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"><Trash2 size={15} /></button>
              </div>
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
          </Card>
        ))}
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete routine?"
        message={confirm ? `“${confirm.name}” and its days will be removed. Logged workouts are kept.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </>
  );
}

export default function Workouts() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'routines' ? 'routines' : 'history';

  return (
    <div className="space-y-gutter">
      <PageHeader
        title="Workouts"
        subtitle="Log training sessions, run your routines and review your history."
        action={<Button onClick={() => navigate('/log/workouts/new')}><Plus size={16} /> Start new session</Button>}
      />
      <PillTabs value={tab} onChange={(v) => setParams(v === 'history' ? {} : { tab: v }, { replace: true })} tabs={TABS} />
      {tab === 'history' ? <History unit={user?.unitPreference || 'kg'} /> : <Routines />}
    </div>
  );
}
