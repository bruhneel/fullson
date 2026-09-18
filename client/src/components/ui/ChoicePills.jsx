import { cn } from '../../utils/cn.js';

// Single-select pill group for forms. options: [{ value, label, icon? }].
// Controlled via value/onChange; shows an inline error like the other form controls.
export default function ChoicePills({ label, options, value, onChange, error, className, wrapClassName }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <span className="text-label-md text-ink">{label}</span>}
      <div className={cn('flex flex-wrap gap-2', wrapClassName)}>
        {options.map(({ value: v, label: l, icon: Icon }) => {
          const active = v === value;
          return (
            <button
              key={v}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-label-sm transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                active
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-ink/10 bg-sage-mist text-ink hover:border-primary/40',
              )}
            >
              {Icon && <Icon size={15} />}
              {l}
            </button>
          );
        })}
      </div>
      {error && <p className="px-1 text-body-sm text-danger">{error}</p>}
    </div>
  );
}
