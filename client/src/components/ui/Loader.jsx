import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const SIZES = { sm: 16, md: 20, lg: 28 };

// Inline spinner. Use `block` for a centered loading region inside cards.
export default function Loader({ size = 'md', block = false, label = 'Loading…', className }) {
  const spinner = (
    <Loader2
      size={SIZES[size] ?? SIZES.md}
      className={cn('animate-spin text-primary', className)}
      aria-hidden="true"
    />
  );
  if (!block) return spinner;
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted" role="status">
      {spinner}
      <span className="text-body-sm">{label}</span>
    </div>
  );
}
