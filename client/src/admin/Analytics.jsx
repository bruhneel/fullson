import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import { Button, Card, Input, Select } from '../components/ui/index.js';
import { adminApi, adminError } from './api.js';

import { day, relativeRange, useAdminGet } from './queries.js';
const format = new Intl.NumberFormat();
const colors = ['#258367', '#4578d0', '#a45cc3'];
const labels = {
  registrations: 'Registrations', totalUsers: 'Registered accounts', dau: 'DAU', wau: 'WAU',
  mau: 'MAU', activeCount: 'Active users', returningActive: 'Returning active users', retention: 'Day-seven retention (%)', users: 'Users', previousUsers: 'Previous period',
  count: 'Distinct user-hours',
};
const presets = [['1', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['year', 'Last 12 months'], ['custom', 'Custom range']];

export function DateRange({ range, onChange }) {
  const [choice, setChoice] = useState('30');
  const [custom, setCustom] = useState(range);
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); onChange(custom); }}>
      <Select label="Date range (UTC)" value={choice} onChange={({ target }) => {
        setChoice(target.value);
        if (target.value !== 'custom') onChange(relativeRange(target.value));
        else setCustom(range);
      }} options={presets.map(([value, label]) => ({ value, label }))} />
      {choice === 'custom' && <>
        <Input label="From" type="date" required max={custom.to || day(new Date())} value={custom.from} onChange={(event) => setCustom({ ...custom, from: event.target.value })} />
        <Input label="Through" type="date" required min={custom.from} max={day(new Date())} value={custom.to} onChange={(event) => setCustom({ ...custom, to: event.target.value })} />
        <Button type="submit">Apply</Button>
      </>}
    </form>
  );
}

export function Heading({ title, children }) {
  return <header><h1 className="font-display text-display-sm">{title}</h1>{children && <p className="mt-1 text-muted">{children}</p>}</header>;
}

export function RequestState({ result }) {
  if (result.loading) return <p role="status" className="text-muted">Loading…</p>;
  if (!result.error) return null;
  return <div className="flex items-center gap-3"><p role="alert" className="text-danger">{adminError(result.error)}</p><Button size="sm" variant="secondary" onClick={result.refetch}>Retry</Button></div>;
}

export function DataTable({ headers, children }) {
  return (
    <div className="overflow-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead><tr className="border-b border-ink/10 text-muted">{headers.map((header) => <th key={header} scope="col" className="px-3 py-3 font-medium">{header}</th>)}</tr></thead>
        <tbody className="divide-y divide-ink/10 [&_td]:px-3 [&_td]:py-3">{children}</tbody>
      </table>
    </div>
  );
}

export function MetricChart({ title, rows, x, keys, type }) {
  const [table, setTable] = useState(false);
  const pie = type === 'pie';
  const bar = type === 'bar';
  const Chart = bar ? BarChart : LineChart;
  const Series = bar ? Bar : Line;
  if (!rows.some((row) => keys.some((key) => row[key] != null))) return (
    <Card title={title}><p className="text-muted">No covered data for this range.</p></Card>
  );
  return (
    <Card title={title} action={<Button size="sm" variant="ghost" aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'View chart' : 'View data'}</Button>}>
      {table ? <div className="max-h-72 overflow-auto"><DataTable headers={[x === 'date' ? 'Date (UTC)' : x === 'hour' ? 'Hour (UTC)' : 'Category', ...keys.map((key) => labels[key])]}>
        {rows.map((row) => <tr key={row[x]}><td>{row[x]}</td>{keys.map((key) => <td key={key}>{row[key] ?? '—'}</td>)}</tr>)}
      </DataTable></div> : <div className="h-64 min-w-0" role="img" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%">
          {pie ? <PieChart>
            <Pie data={rows} nameKey={x} dataKey={keys[0]} innerRadius={56} outerRadius={88} isAnimationActive={false}>
              {rows.map((row, i) => <Cell key={row[x]} fill={colors[i % colors.length]} />)}
            </Pie>
            <Tooltip contentStyle={{ background: 'rgb(var(--c-card))', color: 'rgb(var(--c-ink))', borderRadius: '12px' }} />
            <Legend />
          </PieChart> : <Chart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 5 }}>
            <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.12} />
            <XAxis dataKey={x} tickFormatter={(value) => x === 'date' ? value.slice(5) : value} tick={{ fontSize: 10 }} minTickGap={16} />
            <YAxis width={42} allowDecimals={keys.includes('retention')} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ background: 'rgb(var(--c-card))', color: 'rgb(var(--c-ink))', borderRadius: '12px' }} />
            {keys.length > 1 && <Legend />}
            {keys.map((key, i) => <Series key={key} dataKey={key} name={labels[key]} stroke={colors[i]} fill={colors[i]} dot={rows.length < 10} strokeWidth={2} isAnimationActive={false} />)}
          </Chart>}
        </ResponsiveContainer>
      </div>}
    </Card>
  );
}

export function AdminAnalytics({ detail = false }) {
  const [range, setRange] = useState(() => relativeRange('30'));
  const [exporting, setExporting] = useState(false);
  const result = useAdminGet('/analytics', range);
  const { data } = result;
  const current = data?.range.from === range.from && data?.range.to === range.to;

  useEffect(() => { document.title = 'VitalSync Admin'; }, []);

  async function download() {
    setExporting(true);
    try {
      const { data: blob } = await adminApi.post('/reports', range, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), { href: url, download: 'platform-analytics-' + range.from + '.csv' });
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(adminError(error));
    } finally {
      setExporting(false);
    }
  }

  const stats = data && [
    ['Registered accounts', data.totalUsers], ['Registrations in range', data.registrations], ['Active in range', data.activeCount],
    ['DAU at range end', data.dau], ['WAU at range end', data.wau], ['MAU at range end', data.mau],
    ['Signup growth', data.growthRate, '%'], ['Day-seven retention', data.retention, '%'],
    ['Active in prior period', data.previousActive], ['Fewer active days', data.decliningActivity],
    ['No recorded login in 30 days', data.noRecordedLogin30d], ['Returning active members', data.returningActive],
  ];
  return <>
    <Heading title={detail ? 'Platform analytics' : 'Operational overview'}>
      Track registrations, engagement, and feature reach across VitalSync.
    </Heading>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <DateRange range={range} onChange={setRange} />
      <Button variant="secondary" disabled={!current || result.loading} loading={exporting} onClick={download}>Download CSV</Button>
    </div>
    <RequestState result={result} />
    {current && data && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, suffix = '']) => <Card key={label} className="!p-4">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 font-display text-2xl">{value == null ? '—' : format.format(value) + suffix}</p>
        </Card>)}
      </div>
      <p className="text-sm text-muted">
        {data.activityCoverageFrom ? 'Full-day activity tracking started ' + data.activityCoverageFrom + ' UTC. ' : 'Activity coverage has not been established. '}
        Dashes indicate unavailable metrics. Today’s figures are partial. Historical registration counts reflect accounts still on the platform.
      </p>
      <div className="grid gap-4 xl:grid-cols-2">
        <MetricChart title="Registration trend" rows={data.series} x="date" keys={['registrations']} />
        <MetricChart title="Daily and rolling active users" rows={data.series} x="date" keys={['dau', 'wau', 'mau']} />
        {(detail || data.retention != null) && <MetricChart title="Day-seven retention by signup cohort" rows={data.series} x="date" keys={['retention']} type="bar" />}
        <MetricChart title="Feature reach" rows={data.features} x="name" keys={['users', 'previousUsers']} type="bar" />
        {detail && <>
          <MetricChart title="Registered accounts over time" rows={data.series} x="date" keys={['totalUsers']} />
          <MetricChart title="Activity by UTC hour" rows={data.hours} x="hour" keys={['count']} type="bar" />
          <MetricChart title="New and returning active accounts" rows={data.activeCount ? [{ name: 'New', users: data.newActive }, { name: 'Returning', users: data.returningActive }] : []} x="name" keys={['users']} type="pie" />
        </>}
      </div>
    </>}
  </>;
}
