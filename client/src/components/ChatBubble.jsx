import { Bot } from 'lucide-react';
import { cn } from '../utils/cn.js';

// One chat message (AI Coach, admin assistant). `chips` = quick-reply buttons under an assistant turn.
export default function Bubble({ role, chips, onChip, disabled, children }) {
  const isUser = role === 'user';
  return (
    <div className={cn('flex gap-2.5', isUser ? 'flex-row-reverse' : '')}>
      {!isUser && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary"><Bot size={16} /></span>}
      <div className={cn(
        'max-w-[85%] whitespace-pre-wrap rounded-card px-4 py-2.5 text-body-md',
        isUser ? 'rounded-tr-sm bg-primary-dark text-on-primary' : 'rounded-tl-sm bg-sage-mist text-ink',
      )}>
        {children}
        {chips?.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button key={c} type="button" disabled={disabled} onClick={() => onChip(c)} className="rounded-full border border-primary/30 bg-card px-3 py-1 text-label-sm text-accent transition-colors hover:bg-sage-soft disabled:opacity-50">
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
