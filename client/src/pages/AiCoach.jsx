import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowUp, Bot, Droplet, Dumbbell, Flame, Moon, RotateCcw, Sparkles } from 'lucide-react';
import { aiApi } from '../api/aiApi.js';
import { routinesApi } from '../api/routinesApi.js';
import { useFetch } from '../hooks/useFetch.js';
import PageHeader from '../components/PageHeader.jsx';
import ProgramCard from '../components/ProgramCard.jsx';
import PlanCard from '../components/PlanCard.jsx';
import { Card, Loader } from '../components/ui/index.js';
import { cn } from '../utils/cn.js';

const CHIPS = ['Set my daily targets', 'How many calories should I eat?', 'Build me a split', "How's my week?", 'Am I on track for my goals?'];
const INSIGHT_ICON = { workouts: Dumbbell, energy: Flame, muscle: Dumbbell, sleep: Moon, water: Droplet };
const ANALYTICS_KEYS = ['preset', 'from', 'to', 'category', 'workoutType', 'goalStatus'];

function Bubble({ role, chips, onChip, disabled, children }) {
  const isUser = role === 'user';
  return (
    <div className={cn('flex gap-2.5', isUser ? 'flex-row-reverse' : '')}>
      {!isUser && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Bot size={16} /></span>}
      <div className={cn(
        'max-w-[85%] whitespace-pre-wrap rounded-card px-4 py-2.5 text-body-md',
        isUser ? 'rounded-tr-sm bg-primary-dark text-on-primary' : 'rounded-tl-sm bg-sage-mist text-ink',
      )}>
        {children}
        {chips?.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button key={c} type="button" disabled={disabled} onClick={() => onChip(c)} className="rounded-full border border-primary/30 bg-card px-3 py-1 text-label-sm text-accent transition-colors hover:bg-sage-soft disabled:opacity-50">
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AiCoach() {
  const [params] = useSearchParams();
  const [messages, setMessages] = useState([]);
  const [insights, setInsights] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [failed, setFailed] = useState(null);
  const [savingIdx, setSavingIdx] = useState(null);
  const scrollRef = useRef(null);
  const prefilled = useRef(false);
  const inFlight = useRef(false);
  const { data: routines, refetch: refetchRoutines } = useFetch(routinesApi.list, []);
  const savedNames = new Set((routines || []).filter((r) => r.source === 'ai').map((r) => r.name));
  // Filters carried over from Analytics › "Ask AI about this" (only present on that hand-off).
  const analytics = useMemo(() => {
    const f = Object.fromEntries(ANALYTICS_KEYS.map((k) => [k, params.get(k) || '']).filter(([, v]) => v));
    return Object.keys(f).length ? f : undefined;
  }, [params]);

  async function callApi(request) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setFailed(null);
    try {
      const res = await aiApi.chat(request);
      setMessages((prior) => [
        ...prior,
        { role: 'assistant', content: res.reply, program: res.program, plan: res.plan, chips: res.chips, pending: res.pending },
      ]);
      if (res.insights) setInsights(res.insights);
    } catch (error) {
      setFailed({
        request,
        message: error?.response?.data?.message || 'Coach could not connect. Please retry.',
      });
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  function send(text, prior = messages) {
    const message = (text ?? input).trim();
    if (!message || inFlight.current) return;
    const recent = prior.slice(-10);
    const pending = recent.findLast((entry) => entry.role === 'assistant')?.pending;
    setInput('');
    setMessages([...prior, { role: 'user', content: message }]);
    callApi({
      message,
      history: recent.map(({ role, content }) => ({ role, content: content.slice(0, 4000) })),
      analytics,
      pending,
    });
  }

  const saveProgram = async (program, idx) => {
    setSavingIdx(idx);
    try {
      await routinesApi.create({ ...program, source: 'ai' });
      refetchRoutines();
      toast.success((t) => (
        <span>Saved to My Programs. <Link to="/log/workouts?tab=routines" onClick={() => toast.dismiss(t.id)} className="font-semibold text-accent underline">View</Link></span>
      ));
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not save program');
    } finally {
      setSavingIdx(null);
    }
  };

  // Regenerate = re-ask with the user's original request for that card.
  const regenerate = (idx) => {
    const prompt = [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user')?.content || 'Build me a split';
    send(`Regenerate: ${prompt}`);
  };

  // Load session history + insights on mount, then honour a prefilled ?q= question.
  useEffect(() => {
    let alive = true;
    aiApi.getHistory().then(({ history, insights: ins }) => {
      if (!alive) return;
      setMessages(history);
      setInsights(ins);
      setLoadingHistory(false);
      const q = params.get('q');
      if (q && history.length === 0 && !prefilled.current) {
        prefilled.current = true;
        send(q, history);
      }
    }).catch(() => {
      // Insights failed to load: still open the chat instead of spinning forever.
      if (alive) setLoadingHistory(false);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="space-y-gutter">
      <PageHeader
        title="VitalSync AI Coach"
        subtitle="Ask about your logged workouts, nutrition, sleep and goals — or have it build you a program."
      />

      <div className="grid gap-gutter lg:grid-cols-3">
        {/* Chat */}
        <Card className="flex min-h-[560px] flex-col lg:col-span-2" bodyClassName="flex flex-1 flex-col">
          <div ref={scrollRef} className="max-h-[640px] flex-1 space-y-4 overflow-y-auto pr-1">
            {loadingHistory ? (
              <Loader block label="Loading your coach…" />
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-accent"><Bot size={22} /></span>
                <p className="font-display text-headline-sm text-ink">Ask me about your data</p>
                <p className="max-w-sm text-body-sm text-muted">I read your logged workouts, sleep, hydration and goals to answer.</p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <Bubble key={i} role={msg.role} chips={i === messages.length - 1 ? msg.chips : null} onChip={send} disabled={sending}>
                  <p>{msg.content}</p>
                  {msg.plan && <PlanCard plan={msg.plan} disabled={sending} />}
                  {msg.program && (
                    <ProgramCard
                      program={msg.program}
                      saved={savedNames.has(msg.program.name)}
                      saving={savingIdx === i}
                      disabled={sending}
                      onSave={() => saveProgram(msg.program, i)}
                      onRegenerate={() => regenerate(i)}
                    />
                  )}
                </Bubble>
              ))
            )}

            {sending && (
              <div className="flex gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Bot size={16} /></span>
                <div className="flex items-center gap-1 rounded-card rounded-tl-sm bg-sage-mist px-4 py-3">
                  {[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d * 120}ms` }} />)}
                </div>
              </div>
            )}

            {failed && !sending && (
              <div className="space-y-2 text-center">
                <p role="alert" className="text-body-sm text-danger">{failed.message}</p>
                <button type="button" onClick={() => callApi(failed.request)} className="inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-4 py-2 text-label-sm text-danger hover:bg-danger/15">
                  <RotateCcw size={14} /> Retry last message
                </button>
              </div>
            )}
          </div>

          {/* Suggested chips */}
          <div className="mt-4">
            <p className="mb-1.5 flex items-center gap-1 text-label-xs uppercase tracking-wider text-muted"><Sparkles size={12} /> Suggested questions</p>
            <div className="flex flex-wrap gap-2">
              {CHIPS.map((c) => (
                <button key={c} type="button" disabled={sending || loadingHistory} onClick={() => send(c)} className="rounded-full border border-ink/10 bg-sage-mist px-3 py-1.5 text-label-sm text-ink transition-colors hover:border-primary/40 disabled:opacity-50">
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="mt-3">
            <div className="flex items-end gap-2 rounded-card border border-ink/10 bg-card p-2 focus-within:border-primary">
              <textarea
                rows={1}
                value={input}
                disabled={sending || loadingHistory}
                maxLength={2000}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Ask VitalSync anything about your recovery, workouts or diet…"
                className="max-h-32 flex-1 resize-none bg-transparent px-2 py-2 text-body-md text-ink placeholder:text-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => send()}
                disabled={sending || loadingHistory || !input.trim()}
                aria-label="Send"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-dark text-on-primary transition-colors hover:bg-primary disabled:opacity-50"
              >
                <ArrowUp size={18} />
              </button>
            </div>
            <p className="mt-2 px-1 text-label-xs text-muted">AI suggestions aren’t medical advice.</p>
          </div>
        </Card>

        {/* Insights */}
        <div className="space-y-gutter">
          <div className="flex items-center gap-2 text-label-sm uppercase tracking-wide text-muted">
            <Sparkles size={14} className="text-accent" /> Insights from your data
          </div>
          {insights.map((ins) => {
            const Icon = INSIGHT_ICON[ins.key] || Sparkles;
            return (
              <Card key={ins.key} className="space-y-2">
                <div className="flex items-center gap-2 text-muted">
                  <Icon size={16} className="text-accent" />
                  <span className="text-label-sm">{ins.label}</span>
                </div>
                <p className={cn('tnum font-display text-headline-md', ins.empty ? 'text-muted' : 'text-ink')}>{ins.value}</p>
                <p className="text-label-sm text-muted">
                  {ins.sub}
                  {ins.delta ? <span className={cn('ml-1 font-semibold', ins.delta > 0 ? 'text-primary' : 'text-danger')}>({ins.delta > 0 ? '+' : ''}{ins.delta})</span> : null}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
