import { useId } from 'react';
import { cn } from '../../utils/cn.js';

// Accessible switch (role=switch). Controlled via `checked` / `onChange(next)`.
export default function Toggle({ checked = false, onChange, label, disabled, id, className }) {
  const autoId = useId();
  const switchId = id || autoId;
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
          'disabled:cursor-not-allowed disabled:opacity-60',
          checked ? 'bg-primary' : 'bg-sage-mist',
        )}
      >
        <span
          className={cn(
            'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0.5',
          )}
        />
      </button>
      {label && (
        <label htmlFor={switchId} className="cursor-pointer text-label-md text-ink">
          {label}
        </label>
      )}
    </div>
  );
}
