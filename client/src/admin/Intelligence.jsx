import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { Button, Card, Textarea } from '../components/ui/index.js';
import { adminApi, adminError } from './api.js';
import { DateRange, Heading, MetricChart } from './Analytics.jsx';
import { relativeRange } from './queries.js';

const prompts = [
  'Compare registrations this month with last month.',
  'Show me user growth over the last 90 days.',
  'Which features gained or lost active users in the selected period?',
  'What should we investigate based on the latest activity and retention?',
];

export function Intelligence() {
  const [range, setRange] = useState(() => relativeRange('30'));
  const { messages, setMessages } = useOutletContext();
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  async function send(text) {
    const content = text.trim();
    if (!content || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(null);
    setMessage('');
    try {
      const history = messages.slice(-8).map(({ role, content }) => ({ role, content: content.slice(0, 2400) }));
      const { data } = await adminApi.post('/assistant', { message: content, history, range }, { signal: controller.signal });
      setMessages((previous) => [...previous, { role: 'user', content }, { role: 'assistant', content: data.reply, charts: data.charts, links: data.links }]);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(adminError(err));
        setMessage(content);
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <>
    <Heading title="Intelligence">Ask questions about platform activity, growth, retention, and feature adoption.</Heading>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <DateRange range={range} onChange={setRange} />
      <Button size="sm" disabled={busy || !messages.length} variant="secondary" onClick={() => { setMessages([]); setMessage(''); setError(null); }}>New conversation</Button>
    </div>
    <Card>
      {!messages.length && <div className="mb-4 space-y-4">
        <Sparkles className="text-accent" aria-hidden="true" />
        <h2 className="font-display text-xl">What would you like to analyse?</h2>
        <div className="grid gap-2 md:grid-cols-2">
          {prompts.map((prompt) => <button key={prompt} type="button" onClick={() => send(prompt)} disabled={busy}
            className="rounded-xl border border-ink/10 p-3 text-left text-sm hover:bg-sage-mist">{prompt}</button>)}
        </div>
      </div>}
      <div role="log" aria-label="Analytics conversation" className="space-y-5">
        {messages.map((entry, index) => <article key={index} className={entry.role === 'user' ? 'ml-auto max-w-xl rounded-2xl bg-sage-mist p-4' : 'border-l-2 border-accent pl-4'}>
          <h2 className="mb-1 text-sm font-semibold">{entry.role === 'user' ? 'You' : 'VitalSync Intelligence'}</h2>
          <p className="whitespace-pre-wrap break-words">{entry.content}</p>
          {entry.links?.length > 0 && <ul className="mt-2">{entry.links.map(({ href, label }) => <li key={href}><Link className="text-accent underline" to={href}>{label}</Link></li>)}</ul>}
          {entry.charts?.length > 0 && <div className="mt-4 grid gap-3 2xl:grid-cols-2">
            {entry.charts.map((chart, i) => <MetricChart key={i} {...chart} />)}
          </div>}
        </article>)}
      </div>
      {busy && <p role="status" className="mt-4 text-muted">Analyzing platform data…</p>}
      {error && <p role="alert" className="mt-4 text-danger">{error}</p>}
      <form className="mt-5 flex flex-wrap items-end gap-3 border-t border-ink/10 pt-4" onSubmit={(event) => { event.preventDefault(); send(message); }}>
        <div className="min-w-0 flex-1"><Textarea label="Ask about the platform" rows={2} placeholder="How many users registered this week?" value={message}
          maxLength={1500} disabled={busy} onChange={(event) => setMessage(event.target.value)} /></div>
        <Button type="submit" disabled={!message.trim()} loading={busy}><ArrowUp size={17} aria-hidden="true" /> Ask</Button>
      </form>
    </Card>
  </>;
}

export function AdminSettings() {
  const { admin } = useOutletContext();
  return <>
    <Heading title="Administration settings" />
    <Card title="Administrator account">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div><dt className="text-muted">Signed in as</dt><dd>{admin.name}</dd></div>
        <div><dt className="text-muted">Email</dt><dd className="break-all">{admin.email}</dd></div>
      </dl>
    </Card>
    <Card title="Analytics definitions">
      <dl className="space-y-4">
        <div><dt className="font-semibold">Active user</dt><dd>A distinct member with a successful sign-in, registration, or recorded feature interaction. DAU, WAU, and MAU count distinct members over 1, 7, and 30 UTC calendar days ending on the chart date.</dd></div>
        <div><dt className="font-semibold">Day-seven retention</dt><dd>The share of a fully observed signup cohort that recorded activity on the seventh UTC calendar day after signup.</dd></div>
        <div><dt className="font-semibold">Feature reach</dt><dd>Distinct members with a successful API interaction for each measured feature. Activity is deduplicated by member, feature, and UTC hour.</dd></div>
      </dl>
    </Card>
  </>;
}
