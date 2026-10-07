import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Check, X } from 'lucide-react';
import { Card } from './ui/index.js';
import { cn } from '../utils/cn.js';

// First-run checklist on the dashboard. Each step ticks itself off from the dashboard data, and the
// card hides once everything is done or the user dismisses it (remembered per user on this device).
export default function GetStarted({ userId, data }) {
  const key = `vitalsync_getstarted_${userId}`;
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  });

  const steps = [
    { to: '/log/water', label: 'Log a glass of water', done: data.healthStats.water.value > 0 },
    { to: '/log/nutrition', label: 'Log a meal', done: data.nutrition.bars.some((b) => b.value > 0) },
    { to: '/log/sleep', label: 'Log last night’s sleep', done: data.badges.sleep !== '—' },
    { to: '/log/workouts/routines/new', label: 'Set up a workout routine', done: data.upcoming.length > 0 },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (dismissed || doneCount === steps.length) return null;

  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(key, '1'); } catch { /* storage blocked: hide for this visit only */ }
  };

  return (
    <Card
      title={`Get started · ${doneCount}/${steps.length}`}
      action={(
        <button type="button" onClick={dismiss} aria-label="Hide the get started checklist" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-sage-mist hover:text-ink">
          <X size={16} />
        </button>
      )}
    >
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ to, label, done }) => (
          <li key={to}>
            <Link
              to={to}
              className={cn(
                'flex items-center gap-2 rounded-card px-4 py-3 text-label-md transition-colors',
                done ? 'bg-sage-soft text-accent' : 'bg-sage-mist/60 text-ink hover:bg-sage-mist',
              )}
            >
              <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border', done ? 'border-transparent bg-primary text-on-primary' : 'border-ink/20')}>
                {done && <Check size={12} strokeWidth={3} />}
              </span>
              <span className={done ? 'line-through decoration-accent/50' : undefined}>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/ai-coach" className="mt-3 inline-flex items-center gap-1.5 text-label-sm text-accent hover:underline">
        <Bot size={14} /> Then ask the AI coach to set your daily targets
      </Link>
    </Card>
  );
}
