import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import PillTabs from './ui/PillTabs.jsx';
import { cn } from '../utils/cn.js';

const KNOWN = ['male', 'female'];

// Badge layout for the integrated (front + back) body model. Cards sit in the panel's clear
// corners/centre; a dashed connector runs from the card to a target dot ON the body. Positions
// are % of the (square) panel and match /design dashboard-v2: Sleep top-left, Water Goal top-right,
// Recovery centre, Workout Load bottom-left.
const BADGES = [
  { key: 'sleep', label: 'Sleep', color: '#3b82f6', card: { left: '2%', top: '20%' }, line: { x1: 22, y1: 20, x2: 28, y2: 19 } },
  { key: 'waterGoal', label: 'Water Goal', color: '#38bdf8', card: { right: '2%', top: '11%' }, line: { x1: 78, y1: 17, x2: 72, y2: 18 } },
  { key: 'recovery', label: 'Recovery Score', color: '#10b981', card: { left: '50%', top: '34%', center: true }, line: { x1: 47, y1: 43, x2: 41, y2: 47 } },
  { key: 'workoutLoad', label: 'Workout Load', color: '#f59e0b', card: { left: '2%', top: '60%' }, line: { x1: 20, y1: 65, x2: 27, y2: 65 } },
];

function parsePct(v) {
  const m = /^\s*(\d+(?:\.\d+)?)\s*%/.exec(String(v));
  return m ? Number(m[1]) : null;
}

// Percentage values render a ring whose fill caps at 100% (real number still shows); other
// values (e.g. "8.3h") render a solid dot.
function Indicator({ color, pct }) {
  if (pct == null) {
    return <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white" style={{ background: color }} />;
  }
  const fill = Math.min(100, Math.max(0, pct));
  return (
    <span
      className="grid h-4 w-4 shrink-0 place-items-center rounded-full ring-2 ring-white"
      style={{ background: `conic-gradient(${color} ${fill * 3.6}deg, rgba(255,255,255,0.35) 0)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-white" />
    </span>
  );
}

function Badge({ label, value, color, card }) {
  const pct = parsePct(value);
  return (
    <div
      className="absolute z-20 flex -translate-y-1/2 items-center gap-2 rounded-2xl border border-white/60 bg-white/85 px-2.5 py-1.5 shadow-md backdrop-blur-md"
      style={{ ...card, ...(card.center ? { transform: 'translate(-50%, -50%)' } : {}) }}
    >
      <Indicator color={color} pct={pct} />
      <div className="leading-tight">
        <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <span className="tnum block text-xs font-bold leading-none text-slate-900">{value}</span>
      </div>
    </div>
  );
}

// muscleActivity reserved for a future per-muscle highlight layer; not implemented yet.
export default function BodyFigure({ metrics = {}, muscleActivity: _muscleActivity }) {
  const { user } = useAuth();
  const userGender = KNOWN.includes(user?.gender) ? user.gender : 'male';

  // Defaults to the logged-in user's gender; switchable on the dashboard to preview the other
  // model. Not persisted — resets to the account gender on reload / re-login.
  const [gender, setGender] = useState(userGender);
  useEffect(() => setGender(userGender), [userGender]);

  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [gender]);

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

      {/* Dark model panel (front + back). Intentionally dark in both themes to match the design
          and let the black-backed anatomy renders blend; bordered so its edge reads on the light card. */}
      <div className="relative aspect-square w-full max-w-[440px] overflow-hidden rounded-3xl border border-white/10 bg-[#0c100e] shadow-card ring-1 ring-black/5">
        <span className="absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[10px] font-semibold text-emerald-400 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Bio-Sync Active
        </span>

        {broken ? (
          <div className="absolute inset-0 grid place-items-center px-6 text-center text-body-sm text-white/50">
            {gender === 'male' ? 'Male' : 'Female'} model image missing
            <br />
            (/images/body/{gender}-model.png)
          </div>
        ) : (
          <img
            key={gender}
            src={`/images/body/${gender}-model.png`}
            alt={`${gender} anatomical model, front and back view`}
            onError={() => setBroken(true)}
            className="absolute inset-0 h-full w-full object-contain"
          />
        )}

        {/* Connectors: dashed line from each card toward its target dot on the body */}
        <svg className="absolute inset-0 z-10 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {BADGES.map((b) => (
            <line
              key={b.key}
              x1={b.line.x1}
              y1={b.line.y1}
              x2={b.line.x2}
              y2={b.line.y2}
              stroke={b.color}
              strokeWidth="1"
              strokeDasharray="2 2"
              strokeLinecap="round"
              opacity="0.7"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        {/* Target dots on the body */}
        {BADGES.map((b) => (
          <span
            key={b.key}
            className="absolute z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
            style={{ left: `${b.line.x2}%`, top: `${b.line.y2}%`, background: b.color }}
          />
        ))}

        {/* Metric cards */}
        {BADGES.map((b) => (
          <Badge key={b.key} label={b.label} value={metrics[b.key] ?? '—'} color={b.color} card={b.card} />
        ))}
      </div>
    </div>
  );
}
