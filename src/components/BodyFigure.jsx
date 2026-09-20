import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import PillTabs from './ui/PillTabs.jsx';
import { cn } from '../utils/cn.js';

const KNOWN = ['male', 'female'];

// The body outline is a container: pick a metric box and the silhouette fills bottom-up with that
// metric's colour to the logged percentage. Nothing logged → stays fully white.
// Assets (/images/body/<gender>-mask.png = silhouette alpha, -outline.png = slate edge only)
// are derived from the original anatomy renders by a one-off PIL script.
const METRICS = [
  { key: 'sleep', label: 'Sleep', color: '#3b82f6', pos: 'left-3 top-14' },
  { key: 'waterGoal', label: 'Water Goal', color: '#38bdf8', pos: 'right-3 top-14' },
  { key: 'recovery', label: 'Recovery Score', color: '#10b981', pos: 'right-3 bottom-3' },
  { key: 'workoutLoad', label: 'Workout Load', color: '#f59e0b', pos: 'left-3 bottom-3' },
];

// "72%" / "104% · Goal met" → 72 / 104; "8.3h" → hours vs sleep goal; "—" → null (nothing logged).
function toPct(value, sleepGoalH) {
  const s = String(value ?? '');
  const pct = /^\s*(\d+(?:\.\d+)?)\s*%/.exec(s);
  if (pct) return Number(pct[1]);
  const hours = /^\s*(\d+(?:\.\d+)?)\s*h/.exec(s);
  if (hours) return (Number(hours[1]) / sleepGoalH) * 100;
  return null;
}

function MetricBox({ label, value, color, pos, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'absolute z-20 flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left shadow-md backdrop-blur-md transition',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
        pos,
        active ? 'border-ink/20 bg-card' : 'border-ink/10 bg-card/80 hover:bg-card',
      )}
      style={active ? { boxShadow: `0 0 0 2px ${color}` } : undefined}
    >
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
      <span className="leading-tight">
        <span className="block text-[9px] font-bold uppercase tracking-wider text-muted">{label}</span>
        <span className="tnum block text-xs font-bold leading-none text-ink">{value}</span>
      </span>
    </button>
  );
}

export default function BodyFigure({ metrics = {}, sleepGoalH = 8 }) {
  const { user } = useAuth();
  const userGender = KNOWN.includes(user?.gender) ? user.gender : 'male';

  // Defaults to the logged-in user's gender; switchable to preview the other outline. Not persisted.
  const [gender, setGender] = useState(userGender);
  useEffect(() => setGender(userGender), [userGender]);

  const [selected, setSelected] = useState(METRICS[0].key);
  const active = METRICS.find((m) => m.key === selected);
  const fill = Math.min(100, Math.max(0, toPct(metrics[active.key], sleepGoalH) ?? 0));

  const mask = `url(/images/body/${gender}-mask.png)`;
  const maskStyle = {
    maskImage: mask,
    WebkitMaskImage: mask,
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskPosition: 'center',
    WebkitMaskPosition: 'center',
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <PillTabs
        size="sm"
        value={gender}
        onChange={setGender}
        tabs={[
          { value: 'male', label: 'Male' },
          { value: 'female', label: 'Female' },
        ]}
      />

      {/* Panel sits on the canvas colour so it blends with either theme; body stays white. */}
      <div className="relative aspect-square w-full max-w-[440px] overflow-hidden rounded-3xl border border-ink/10 bg-canvas shadow-card">
        <span className="absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-sage/40 bg-sage-soft px-2.5 py-1 text-[10px] font-semibold text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Bio-Sync Active
        </span>

        {/* Body container: white base + coloured fill rising from the feet, clipped to the silhouette */}
        <div className="absolute inset-0" style={maskStyle} aria-hidden="true">
          <div className="absolute inset-0 bg-white" />
          <div
            className="absolute inset-x-0 bottom-0 transition-[height,background-color] duration-700 ease-out"
            style={{ height: `${fill}%`, background: active.color }}
          />
        </div>
        <img
          src={`/images/body/${gender}-outline.png`}
          alt={`${gender} body outline, ${active.label} ${Math.round(fill)}% filled`}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />

        {METRICS.map(({ key, ...m }) => (
          <MetricBox
            key={key}
            {...m}
            value={metrics[key] ?? '—'}
            active={key === selected}
            onClick={() => setSelected(key)}
          />
        ))}
      </div>
    </div>
  );
}
