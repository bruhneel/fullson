import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn.js';

// react-hook-form friendly textarea, matching Input's look (rounded surface + inline error).
const Textarea = forwardRef(function Textarea(
  { label, error, helper, id, className, containerClassName, rows = 3, ...rest },
  ref,
) {
  const autoId = useId();
  const fieldId = id || autoId;
  const describedBy = error ? `${fieldId}-err` : helper ? `${fieldId}-help` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={fieldId} className="text-label-md text-ink">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full resize-y rounded-card bg-sage-mist px-4 py-3 text-body-md text-ink placeholder:text-muted',
          'border transition-colors focus:bg-card focus:outline-none focus:ring-2 focus:ring-focus',
          error ? 'border-danger focus:border-danger' : 'border-transparent focus:border-primary',
          className,
        )}
        {...rest}
      />
      {error ? (
        <p id={`${fieldId}-err`} className="px-1 text-body-sm text-danger">{error}</p>
      ) : helper ? (
        <p id={`${fieldId}-help`} className="px-1 text-body-sm text-muted">{helper}</p>
      ) : null}
    </div>
  );
});

export default Textarea;
