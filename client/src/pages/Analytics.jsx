import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { BarChart3, Sparkles } from 'lucide-react';
import { analyticsApi } from '../api/analyticsApi.js';
import { WORKOUT_TYPES } from '../schemas/logSchemas.js';
import { useFetch } from '../hooks/useFetch.js';
import { fmtDate } from '../utils/format.js';
import { CHART, axisTick, describeParts, describeSeries, tooltipStyle } from '../utils/chart.js';
import PageHeader from '../components/PageHeader.jsx';
import { Button, Card, ChartCard, EmptyState, Input, Loader, PillTabs, Select, Table } from '../components/ui/index.js';

const PIE = ['#2F5D3A', '#8FB39A', '#C0392B', '#244C2E', '#6B7280', '#E57373', '#1E4327', '#B0BEC5', '#A5D6A7'];
const PRESETS = [
  { value: '7D', label: '7D' },
  { value: '30D', label: '30D' },
  { value: '90D', label: '90D' },
  { value: 'custom', label: 'Custom' },
];
const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'workout', label: 'Workout' },
  { value: 'meal', label: 'Meal' },
  { value: 'water', label: 'Water' },
  { value: 'sleep', label: 'Sleep' },
  { value: 'weight', label: 'Weight' },
];
const GOAL_STATUSES = [
  { value: 'all', label: 'All goals' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
];
const fmtHM = (h) => `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;

export default function Analytics() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const filters = {
    preset: params.get('preset') || '30D',
    from: params.get('from') || '',
    to: params.get('to') || '',
    category: params.get('category') || 'all',
    workoutType: params.get('workoutType') || '',
    goalStatus: params.get('goalStatus') || 'all',
  };

  const setFilter = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  const key = JSON.stringify(filters);
  const { data, loading, error, refetch } = useFetch(() => analyticsApi.getSummary(filters), [key]);

  const showWorkoutType = filters.category === 'workout';
  const showSplit = filters.category === 'all' || filters.category === 'workout';
  const emptyResult = useMemo(
    () => data && data.table.length === 0 && data.trend.every((d) => !d.value),
    [data],
  );

  const askAi = () => {
    const label = CATEGORIES.find((c) => c.value === filters.category)?.label || 'health';
    const span = filters.preset === 'custom' ? `${fmtDate(filters.from)}–${fmtDate(filters.to)}` : `the last ${filters.preset}`;
    const q = `Analyze my ${label.toLowerCase()} data over ${span} and tell me what stands out.`;
    const p = new URLSearchParams({ q });
    Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
    navigate(`/ai-coach?${p}`);
  };

  return (
    <div className="space-y-gutter">
      <PageHeader
        title="Analytics & Performance"
        subtitle="Deep-dive into your physiological trends and activity metrics."
        action={<Button variant="secondary" onClick={askAi}><Sparkles size={16} /> Ask AI about this</Button>}
      />

      {/* Filter bar */}
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <PillTabs size="sm" value={filters.preset} onChange={(v) => setFilter({ preset: v, ...(v !== 'custom' ? { from: '', to: '' } : {}) })} tabs={PRESETS} />
          {filters.preset === 'custom' && (
            <>
              <Input label="From" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter({ from: e.target.value })} />
              <Input label="To" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter({ to: e.target.value })} />
            </>
          )}
          <Select containerClassName="w-40" label="Category" options={CATEGORIES} value={filters.category} onChange={(e) => setFilter({ category: e.target.value, workoutType: '' })} />
          {showWorkoutType && (
            <Select containerClassName="w-40" label="Workout type" options={[{ value: '', label: 'All types' }, ...WORKOUT_TYPES.map((t) => ({ value: t, label: t }))]} value={filters.workoutType} onChange={(e) => setFilter({ workoutType: e.target.value })} />
          )}
          <Select containerClassName="w-40" label="Goals" options={GOAL_STATUSES} value={filters.goalStatus} onChange={(e) => setFilter({ goalStatus: e.target.value })} />
        </div>
      </Card>

      {loading ? (
        <Loader block label="Crunching your numbers…" />
      ) : error ? (
        <Card className="text-center"><p className="mb-3 text-danger">Could not load analytics.</p><Button onClick={refetch}>Retry</Button></Card>
      ) : (
        <>
          <div className="grid gap-gutter sm:grid-cols-2 xl:grid-cols-4">
            <Card className="space-y-2"><p className="text-label-sm uppercase tracking-wide text-muted">Goal completion</p><p className="tnum font-display text-metric-xl text-ink">{data.kpis.goalCompletion}%</p></Card>
            <Card className="space-y-2"><p className="text-label-sm uppercase tracking-wide text-muted">Current streak</p><p className="tnum font-display text-metric-xl text-ink">{data.kpis.streak}<span className="ml-1 text-body-sm text-muted">days</span></p></Card>
            <Card className="space-y-2"><p className="text-label-sm uppercase tracking-wide text-muted">Avg sleep</p><p className="tnum font-display text-metric-xl text-ink">{data.kpis.avgSleep ? fmtHM(data.kpis.avgSleep) : '—'}</p></Card>
            <Card className="space-y-2"><p className="text-label-sm uppercase tracking-wide text-muted">Avg daily calories</p><p className="tnum font-display text-metric-xl text-ink">{data.kpis.avgCalories.toLocaleString()}<span className="ml-1 text-body-sm text-muted">kcal</span></p></Card>
          </div>

          {emptyResult ? (
            <Card><EmptyState icon={BarChart3} title="No data for these filters" description="Try a wider date range or a different category." /></Card>
          ) : (
            <>
              <ChartCard title={`${data.meta.label} trend`} empty={data.trend.every((d) => !d.value)} summary={describeSeries(`${data.meta.label} by day`, data.trend, { unit: data.meta.unit })}>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.trend} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="an" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={CHART.green} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={CHART.green} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={CHART.grid} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} ${data.meta.unit}`, data.meta.label]} />
                      <Area type="monotone" dataKey="value" stroke={CHART.green} strokeWidth={2.5} fill="url(#an)" connectNulls />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <div className="grid gap-gutter lg:grid-cols-2">
                <ChartCard title="Weekly totals" empty={data.weekly.every((d) => !d.value)} summary={describeSeries(`Weekly ${data.meta.label} totals`, data.weekly, { unit: data.meta.unit })}>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.weekly} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke={CHART.grid} />
                        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={8} />
                        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
                        <Tooltip cursor={{ fill: 'transparent' }} contentStyle={tooltipStyle} formatter={(v) => [`${v} ${data.meta.unit}`, 'Total']} />
                        <Bar dataKey="value" fill={CHART.green} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                {showSplit && (
                  <ChartCard title="Workout type split" empty={data.workoutSplit.length === 0} emptyText="No workouts in this range." summary={describeParts('Workouts by type', data.workoutSplit)}>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={data.workoutSplit} dataKey="value" nameKey="name" innerRadius={52} outerRadius={88} paddingAngle={2}>
                            {data.workoutSplit.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={tooltipStyle} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </ChartCard>
                )}
              </div>

              <Card title="Records" action={<span className="text-label-sm text-muted">{data.table.length} rows</span>}>
                <Table
                  columns={[
                    { key: 'date', header: 'Date', sortable: true, render: (r) => fmtDate(r.date), sortValue: (r) => r.date },
                    { key: 'category', header: 'Category', sortable: true, render: (r) => <span className="rounded-full bg-sage-mist px-2.5 py-1 text-label-sm text-accent">{r.category}</span> },
                    { key: 'metric', header: 'Detail' },
                    { key: 'value', header: 'Value', align: 'right', sortable: true, render: (r) => `${r.value} ${r.unit}` },
                  ]}
                  data={data.table}
                  getRowKey={(r) => r.id}
                  emptyState={<EmptyState icon={BarChart3} title="No records" description="Nothing logged for these filters." />}
                />
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
