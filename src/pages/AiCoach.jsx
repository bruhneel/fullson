import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowUp, Bot, Droplet, Dumbbell, Moon, RotateCcw, Sparkles } from 'lucide-react';
import { aiApi } from '../api/aiApi.js';
import PageHeader from '../components/PageHeader.jsx';
import { Card, Loader } from '../components/ui/index.js';
import { cn } from '../utils/cn.js';

const CHIPS = [
  "How's my week?",
  'Suggest a workout',
  'Am I on track for my goals?',
  "How's my sleep?",
  "How's my hydration?",
];
const INSIGHT_ICON = { workouts: Dumbbell, sleep: Moon, water: Droplet };

function Bubble({ role, children }) {
  const isUser = role === 'user';
  return (
    <div className={cn('flex gap-2.5', isUser ? 'flex-row-reverse' : '')}>
      {!isUser && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Bot size={16} /></span>}
      <div className={cn(
        'max-w-[80%] whitespace-pre-wrap rounded-card px-4 py-2.5 text-body-md',
        isUser ? 'rounded-tr-sm bg-primary-dark text-on-primary' : 'rounded-tl-sm bg-sage-mist text-ink',
      )}>
        {children}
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
  const scrollRef = useRef(null);
  const prefilled = useRef(false);

  // Send to the API without re-pushing the user bubble (shared by send + retry).
  const callApi = async (msg, prior) => {
    setSending(true);
    setFailed(null);
    try {
      const res = await aiApi.chat({ message: msg, history: prior });
      setMessages((m) => [...m, { role: 'assistant', content: res.reply }]);
      if (res.insights) setInsights(res.insights);
    } catch (e) {
      setFailed(msg);
      toast.error('Coach is unavailable — tap retry.');
    } finally {
      setSending(false);
    }
  };

  const send = (text) => {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;
    setInput('');
    const prior = messages;
    setMessages((m) => [...m, { role: 'user', content: msg }]);
    callApi(msg, prior);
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
        send(q);
      }
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll to newest.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="space-y-gutter">
      <PageHeader
        title="VitalSync AI Coach"
        subtitle="Personalized physiological guidance synthesized across your biometrics."
      />

      <div className="grid gap-gutter lg:grid-cols-3">
        {/* Chat */}
        <Card className="flex min-h-[560px] flex-col lg:col-span-2" bodyClassName="flex flex-1 flex-col">
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto pr-1">
            {loadingHistory ? (
              <Loader block label="Loading your coach…" />
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-accent"><Bot size={22} /></span>
                <p className="font-display text-headline-sm text-ink">Ask me about your data</p>
                <p className="max-w-sm text-body-sm text-muted">I read your logged workouts, sleep, hydration and goals to answer.</p>
              </div>
            ) : (
              messages.map((msg, i) => <Bubble key={i} role={msg.role}>{msg.content}</Bubble>)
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
              <div className="flex justify-center">
                <button type="button" onClick={() => callApi(failed, messages)} className="inline-flex items-center gap-1.5 rounded-full bg-danger/10 px-4 py-2 text-label-sm text-danger hover:bg-danger/15">
                  <RotateCcw size={14} /> Retry last message
                </button>
              </div>
            )}
          </div>

          {/* Suggested chips */}
          <div className="mt-4 flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <button key={c} type="button" disabled={sending} onClick={() => send(c)} className="rounded-full border border-ink/10 bg-sage-mist px-3 py-1.5 text-label-sm text-ink transition-colors hover:border-primary/40 disabled:opacity-50">
                {c}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="mt-3">
            <div className="flex items-end gap-2 rounded-card border border-ink/10 bg-card p-2 focus-within:border-primary">
              <textarea
                rows={1}
                value={input}
                disabled={sending}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Ask VitalSync anything about your recovery, workouts or diet…"
                className="max-h-32 flex-1 resize-none bg-transparent px-2 py-2 text-body-md text-ink placeholder:text-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => send()}
                disabled={sending || !input.trim()}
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
                <p className="tnum font-display text-headline-md text-ink">{ins.value}</p>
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
