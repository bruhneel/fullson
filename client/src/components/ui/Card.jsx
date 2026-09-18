import { cn } from '../../utils/cn.js';

// Structural surface. Optional `title` + `action` render a card header row.
export default function Card({ title, action, children, className, bodyClassName, padded = true, ...rest }) {
  return (
    <section
      className={cn(
        'rounded-card border border-ink/[0.05] bg-card shadow-card',
        padded && 'p-6',
        className,
      )}
      {...rest}
    >
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          {typeof title === 'string' ? (
            <h3 className="font-display text-headline-sm text-ink">{title}</h3>
          ) : (
            title
          )}
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
