import { CHART } from '../utils/chart.js';
import { cn } from '../utils/cn.js';

// Circular hydration progress — fill caps at 100%, but the real percentage is shown in the label.
export default function WaterRing({ value, target, size = 'lg' }) {
  const pct = target ? Math.round((value / target) * 100) : 0;
  const R = 82;
  const C = 2 * Math.PI * R;
  const dash = C * (1 - Math.min(100, pct) / 100);
  const remaining = Math.max(0, target - value);
  return (
    <div className={cn('relative mx-auto', size === 'lg' ? 'h-52 w-52' : 'h-40 w-40')}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <circle cx="100" cy="100" r={R} fill="none" stroke="rgb(var(--c-sage-mist))" strokeWidth="16" />
        <circle
          cx="100" cy="100" r={R} fill="none" stroke={CHART.green} strokeWidth="16" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={dash} className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className={cn('tnum font-display text-ink', size === 'lg' ? 'text-metric-xl' : 'text-headline-md')}>{value.toLocaleString()}</p>
        <p className="text-body-sm text-muted">/ {target.toLocaleString()} ml</p>
        <p className="mt-1 text-label-sm font-semibold text-accent">
          {pct >= 100 ? `${pct}% · Goal met` : `${pct}% of goal`}
        </p>
        {pct < 100 && size === 'lg' && <p className="text-label-xs text-muted">{remaining.toLocaleString()} ml to go</p>}
      </div>
    </div>
  );
}
