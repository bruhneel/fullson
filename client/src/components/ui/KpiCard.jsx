import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import Card from './Card.jsx';
import { cn } from '../../utils/cn.js';

// Metric card: label, big value + unit, optional trend arrow and progress bar.
export default function KpiCard({ label, value, unit, trend, progress, className }) {
  const up = trend?.dir === 'up';
  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <p className="text-label-sm uppercase tracking-wide text-muted">{label}</p>
      <div className="flex items-end gap-2">
        <span className="tnum font-display text-metric-xl text-ink">{value}</span>
        {unit && <span className="mb-1 text-body-sm text-muted">{unit}</span>}
        {trend && (
          <span
            className={cn(
              'mb-1 ml-auto inline-flex items-center gap-0.5 text-label-sm font-semibold',
              up ? 'text-primary' : 'text-danger',
            )}
          >
            {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {trend.value}
          </span>
        )}
      </div>
      {typeof progress === 'number' && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-label-xs text-muted">
            <span className="tnum">{progress}%</span>
            {progress >= 100 && <span className="font-semibold text-accent">Goal met</span>}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-sage-mist">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
    </Card>
  );
}
