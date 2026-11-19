import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUp, Bot, Search, ShieldAlert, Sparkles, X } from 'lucide-react';
import { adminApi } from '../api/adminApi.js';
import { useFetch } from '../hooks/useFetch.js';
import { fmtDate } from '../utils/format.js';
import { GOALS } from '../utils/options.js';
import { CHART, axisTick, describeSeries, tooltipStyle } from '../utils/chart.js';
import PageHeader from '../components/PageHeader.jsx';
import Bubble from '../components/ChatBubble.jsx';
import { Button, Card, ChartCard, EmptyState, KpiCard, Loader, Modal, Table } from '../components/ui/index.js';

const GOAL_LABEL = Object.fromEntries(GOALS.map((g) => [g.value, g.label]));
const KINDS = ['workouts', 'meals', 'water', 'sleep', 'weight'];
const ASK_ALL = ['Who are the most active users this month?', "Who hasn't logged anything in the last 7 days?", 'Summarise platform growth this month', 'Which log type is used least?'];
const askAbout = (first) => [`How is ${first} doing this month?`, `Is ${first} on track for their goals?`, `How does ${first}'s sleep compare to their target?`];

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const n = (v, unit = '') => (v == null ? '—' : `${v.toLocaleString()}${unit}`);

function since(iso, today) {
  if (!iso) return 'Never';
  const d = Math.round((new Date(`${today}T00:00:00`) - new Date(`${iso}T00:00:00`)) / 86400000);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d}d ago`;
}

function UserDetail({ row, onClose, onAsk }) {
  const { data: fetched, loading, error } = useFetch(() => (row ? adminApi.userDetail(row.id) : null), [row?.id]);
  // Ignore a previous user's detail until this one's arrives.
  const data = fetched?.user.id === row?.id ? fetched : null;
  const m = data?.context.last30Days;
  const facts = row && [
    ['Email', row.email], ['Role', row.role], ['Goal', GOAL_LABEL[row.goal] || row.goal],
    ['Gender', row.gender], ['Age', row.age], ['Height', `${row.heightCm} cm`],
    ['Weight', `${row.weightKg} kg`], ['Target weight', n(row.targetWeightKg, ' kg')], ['Joined', fmtDate(row.joined, { month: 'short', day: 'numeric', year: 'numeric' })],
  ];
  const last30 = m && [
    ['Workouts', m.sessions], ['Active minutes', m.activeMinutes], ['Avg kcal in', n(m.avgKcalIn)],
    ['Avg water', n(m.avgWaterMl, ' ml')], ['Avg sleep', n(m.avgSleepH, ' h')], ['Weigh-ins', m.weighIns],
  ];
  return (
    <Modal open={Boolean(row)} onClose={onClose} title={row?.name} size="lg"
      footer={<Button onClick={() => onAsk(row)}><Sparkles size={16} /> Ask AI about {row?.name.split(' ')[0]}</Button>}>
      {row && (
        <div className="max-h-[60vh] space-y-5 overflow-y-auto">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k}><dt className="text-label-xs uppercase tracking-wide text-muted">{k}</dt><dd className="break-words text-body-sm">{v}</dd></div>
            ))}
          </dl>
          <div>
            <h3 className="mb-2 text-label-sm uppercase tracking-wide text-muted">Last 30 days</h3>
            {error ? <p className="text-body-sm text-danger">Could not load activity.</p> : loading || !last30 ? <Loader /> : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {last30.map(([k, v]) => (
                  <div key={k} className="rounded-card bg-sage-mist px-3 py-2">
                    <p className="text-label-xs text-muted">{k}</p>
                    <p className="tnum font-display text-headline-sm">{v}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          {data?.context.goals.length > 0 && (
            <div>
              <h3 className="mb-2 text-label-sm uppercase tracking-wide text-muted">Goals</h3>
              <ul className="space-y-1.5">
                {data.context.goals.map((g) => (
                  <li key={g.title} className="flex justify-between gap-3 text-body-sm">
                    <span className="truncate">{g.title}</span>
                    <span className="tnum shrink-0 text-muted">{g.current} / {g.target} · {g.progressPct}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function Assistant({ focus, setFocus }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;
    const prior = messages;
    setInput('');
    setMessages([...prior, { role: 'user', content: msg }]);
    setSending(true);
    try {
      const res = await adminApi.ask({ message: msg, history: prior.slice(-10).map(({ role, content }) => ({ role, content })), userId: focus?.id });
      setMessages((m) => [...m, { role: 'assistant', content: res.reply, focus: res.focus }]);
    } catch (e) {
      setMessages(prior);
      setInput(msg);
      toast.error(e?.response?.data?.message || e.message || 'Assistant is unavailable.');
    } finally {
      setSending(false);
    }
  };

  const chips = focus ? askAbout(focus.name.split(' ')[0]) : ASK_ALL;
  return (
    <Card className="flex min-h-[520px] flex-col lg:col-span-2" bodyClassName="flex flex-1 flex-col"
      title={<h3 className="flex items-center gap-2 font-display text-headline-sm text-ink"><Bot size={18} className="text-accent" /> Admin assistant</h3>}>
      {focus && (
        <div className="mb-3 flex items-center gap-2 self-start rounded-full bg-sage-soft py-1 pl-3 pr-1 text-label-sm text-accent">
          Focused on {focus.name}
          <button type="button" aria-label="Clear user focus" onClick={() => setFocus(null)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-card"><X size={14} /></button>
        </div>
      )}
      <div ref={scrollRef} className="max-h-[520px] flex-1 space-y-4 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-accent"><Sparkles size={22} /></span>
            <p className="font-display text-headline-sm">Ask about your users</p>
            <p className="max-w-xs text-body-sm text-muted">Answers come from live signups, log counts and each user’s 30-day activity. Name a user to get their details.</p>
          </div>
        ) : messages.map((msg, i) => (
          <Bubble key={i} role={msg.role}>
            {msg.content}
            {msg.focus?.length > 0 && <p className="mt-2 text-label-xs text-muted">Looked at: {msg.focus.map((f) => f.name).join(', ')}</p>}
          </Bubble>
        ))}
        {sending && (
          <div className="flex gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Bot size={16} /></span>
            <div className="flex items-center gap-1 rounded-card rounded-tl-sm bg-sage-mist px-4 py-3">
              {[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d * 120}ms` }} />)}
            </div>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {chips.map((c) => (
          <button key={c} type="button" disabled={sending} onClick={() => send(c)} className="rounded-full border border-ink/10 bg-sage-mist px-3 py-1.5 text-left text-label-sm text-ink transition-colors hover:border-primary/40 disabled:opacity-50">{c}</button>
        ))}
      </div>
      <div className="mt-3 flex items-end gap-2 rounded-card border border-ink/10 bg-card p-2 focus-within:border-primary">
        <textarea
          rows={1}
          value={input}
          disabled={sending}
          maxLength={2000}
          aria-label="Ask the admin assistant"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={focus ? `Ask about ${focus.name}…` : 'Ask about signups, activity or a user…'}
          className="max-h-32 flex-1 resize-none bg-transparent px-2 py-2 text-body-md text-ink placeholder:text-muted focus:outline-none"
        />
        <button type="button" onClick={() => send()} disabled={sending || !input.trim()} aria-label="Send"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-dark text-on-primary transition-colors hover:bg-primary disabled:opacity-50">
          <ArrowUp size={18} />
        </button>
      </div>
    </Card>
  );
}

export default function Admin() {
  const { data, loading, error } = useFetch(adminApi.overview, []);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [focus, setFocus] = useState(null);

  const users = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data?.users || []).filter((u) => !t || `${u.name} ${u.email}`.toLowerCase().includes(t));
  }, [data, q]);
  const daily = useMemo(() => (data?.daily || []).map((d) => ({ ...d, label: fmtDate(d.date) })), [data]);

  if (loading) return <Loader block label="Loading admin data…" />;
  if (error) {
    return <Card><EmptyState icon={ShieldAlert} title="Admin data unavailable" description={error?.response?.data?.message || error.message} /></Card>;
  }

  const { stats, today } = data;
  const columns = [
    { key: 'name', header: 'User', sortable: true, render: (u) => (
      <div className="min-w-0">
        <p className="font-semibold">{u.name}{u.role === 'admin' && <span className="ml-2 rounded-full bg-sage-soft px-2 py-0.5 text-label-xs text-accent">admin</span>}</p>
        <p className="text-label-sm text-muted">{u.email}</p>
      </div>
    ) },
    { key: 'goal', header: 'Goal', sortable: true, render: (u) => GOAL_LABEL[u.goal] || u.goal },
    { key: 'joined', header: 'Joined', sortable: true, render: (u) => fmtDate(u.joined) },
    { key: 'lastActive', header: 'Last active', sortable: true, render: (u) => since(u.lastActive, today) },
    { key: 'logsLast30', header: 'Logs · 30d', sortable: true, align: 'right', render: (u) => <span className="tnum">{u.logsLast30}</span> },
    { key: 'view', header: '', align: 'right', render: (u) => <Button size="sm" variant="secondary" onClick={() => setOpen(u)}>View</Button> },
  ];
  const goalMax = Math.max(1, ...Object.values(stats.byGoal));

  return (
    <div className="space-y-gutter">
      <PageHeader title="Admin panel" subtitle={`Platform overview as of ${fmtDate(today, { month: 'long', day: 'numeric', year: 'numeric' })}.`} />

      <div className="grid grid-cols-2 gap-gutter lg:grid-cols-4">
        <KpiCard label="Users" value={stats.totalUsers} unit={`+${stats.newUsers7} this week`} />
        <KpiCard label="Active · 7 days" value={stats.activeUsers7} unit={`${stats.activeUsers30} in 30 days`} />
        <KpiCard label="Logs · 30 days" value={sum(stats.logsLast30).toLocaleString()} unit={`${sum(stats.logsTotal).toLocaleString()} all time`} />
        <KpiCard label="Never logged" value={stats.neverLogged} unit={`${stats.goalsSet} goals set`} />
      </div>

      <div className="grid gap-gutter lg:grid-cols-3">
        <ChartCard title="Daily active users · 30 days" className="lg:col-span-2" empty={daily.every((d) => !d.activeUsers)}
          summary={describeSeries('Daily active users', daily, { y: 'activeUsers' })}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={CHART.grid} />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={20} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={40} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: CHART.grid }}
                  formatter={(v, k, p) => [`${v} users · ${KINDS.reduce((a, x) => a + p.payload[x], 0)} logs`, 'Active']} />
                <Bar dataKey="activeUsers" fill={CHART.blue} radius={[6, 6, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <Card title="Members by goal">
          <ul className="space-y-3">
            {GOALS.map((g) => (
              <li key={g.value}>
                <div className="mb-1 flex justify-between text-body-sm"><span>{g.label}</span><span className="tnum text-muted">{stats.byGoal[g.value] || 0}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-sage-mist">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${((stats.byGoal[g.value] || 0) / goalMax) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-label-sm text-muted">
            Logs in 30 days: {KINDS.map((k) => `${k} ${stats.logsLast30[k]}`).join(' · ')}
          </p>
        </Card>
      </div>

      <div className="grid gap-gutter lg:grid-cols-5">
        <Card className="lg:col-span-3" title={`Users (${users.length})`} action={(
          <label className="flex items-center gap-2 rounded-full bg-sage-mist px-3 py-2">
            <Search size={16} className="text-muted" aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" aria-label="Filter users"
              className="w-36 bg-transparent text-body-sm text-ink placeholder:text-muted focus:outline-none" />
          </label>
        )}>
          {data.truncated && <p className="mb-2 text-label-sm text-muted">Showing the newest {data.users.length} accounts.</p>}
          <Table columns={columns} data={users} getRowKey={(u) => u.id}
            emptyState={<EmptyState title="No users match" description="Try another name or email." />} />
        </Card>
        <Assistant focus={focus} setFocus={setFocus} />
      </div>

      <UserDetail row={open} onClose={() => setOpen(null)} onAsk={(u) => { setFocus(u); setOpen(null); }} />
    </div>
  );
}
