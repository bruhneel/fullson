import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn.js';

// react-hook-form friendly native select. Pass `options` [{value,label}] or children.
const Select = forwardRef(function Select(
  { label, error, helper, id, options, placeholder, className, containerClassName, children, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id || autoId;
  const describedBy = error ? `${selectId}-err` : helper ? `${selectId}-help` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={selectId} className="text-label-md text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-11 w-full appearance-none rounded-full bg-sage-mist pl-4 pr-10 text-body-md text-ink',
            'border transition-colors focus:bg-card focus:outline-none focus:ring-2 focus:ring-focus',
            error ? 'border-danger focus:border-danger' : 'border-transparent focus:border-primary',
            className,
          )}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
      </div>
      {error ? (
        <p id={`${selectId}-err`} className="px-1 text-body-sm text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={`${selectId}-help`} className="px-1 text-body-sm text-muted">
          {helper}
        </p>
      ) : null}
    </div>
  );
});

export default Select;
