import { cn } from '../../utils/cn.js';

// Segmented pill control. `tabs` = [{value,label}]; controlled via `value` / `onChange`.
export default function PillTabs({ tabs, value, onChange, className, size = 'md' }) {
  const pad = size === 'sm' ? 'px-3 py-1.5 text-label-sm' : 'px-4 py-2 text-label-md';
  return (
    <div
      role="tablist"
      className={cn('inline-flex flex-wrap items-center gap-1 rounded-full bg-sage-mist p-1', className)}
    >
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange?.(t.value)}
            className={cn(
              'rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
              pad,
              active ? 'bg-card text-accent font-semibold shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
