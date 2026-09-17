import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn.js';

// react-hook-form friendly (forwardRef). Shows label, red inline error, and helper text.
const Input = forwardRef(function Input(
  { label, error, helper, id, className, containerClassName, rightSlot, type = 'text', ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  const describedBy = error ? `${inputId}-err` : helper ? `${inputId}-help` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={inputId} className="text-label-md text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-11 w-full rounded-full bg-sage-mist px-4 text-body-md text-ink placeholder:text-muted',
            'border transition-colors focus:bg-card focus:outline-none focus:ring-2 focus:ring-focus',
            error ? 'border-danger focus:border-danger' : 'border-transparent focus:border-primary',
            rightSlot && 'pr-11',
            className,
          )}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{rightSlot}</div>
        )}
      </div>
      {error ? (
        <p id={`${inputId}-err`} className="px-1 text-body-sm text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={`${inputId}-help`} className="px-1 text-body-sm text-muted">
          {helper}
        </p>
      ) : null}
    </div>
  );
});

export default Input;
