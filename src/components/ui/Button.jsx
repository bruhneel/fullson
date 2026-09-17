import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const VARIANTS = {
  primary: 'bg-primary-dark text-on-primary hover:bg-primary',
  secondary: 'border border-ink/20 text-ink bg-transparent hover:bg-sage-mist', // outline
  ghost: 'text-ink bg-transparent hover:bg-sage-mist',
  danger: 'bg-danger text-white hover:bg-danger/90',
};

const SIZES = {
  sm: 'h-9 px-4 text-label-sm',
  md: 'h-11 px-6 text-label-md',
  lg: 'h-12 px-8 text-body-md',
};

// Pill button. `loading` shows a spinner and disables interaction while preserving width.
const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        'disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
});

export default Button;
