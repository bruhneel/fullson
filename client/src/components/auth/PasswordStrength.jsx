import { passwordScore } from '../../schemas/authSchemas.js';
import { cn } from '../../utils/cn.js';

const LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
const COLORS = ['bg-danger', 'bg-danger', 'bg-body-light', 'bg-sage', 'bg-primary'];

// Four-segment strength meter driven by the same criteria as the zod password schema.
export default function PasswordStrength({ value = '' }) {
  const score = passwordScore(value);
  return (
    <div className="space-y-1">
      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              i < score ? COLORS[score] : 'bg-sage-mist',
            )}
          />
        ))}
      </div>
      {value && (
        <p className="text-label-xs text-muted">
          Strength: <span className="text-ink">{LABELS[score]}</span>
        </p>
      )}
    </div>
  );
}
