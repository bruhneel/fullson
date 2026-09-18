import { Inbox } from 'lucide-react';
import { cn } from '../../utils/cn.js';

// Shown when a data view has no rows yet. Pass an `icon` component and optional `action`.
export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-12 text-center', className)}>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-mist text-accent">
        <Icon size={22} />
      </span>
      <div className="space-y-1">
        <p className="text-headline-sm font-display text-ink">{title}</p>
        {description && <p className="mx-auto max-w-sm text-body-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
