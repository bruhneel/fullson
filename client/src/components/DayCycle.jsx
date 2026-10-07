import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Check, ChevronDown, Dumbbell, GlassWater, Moon, Sparkles, Sun, Utensils } from 'lucide-react';
import WaterRing from './WaterRing.jsx';
import { useDemoLogin } from '../hooks/useDemoLogin.js';
import { glideStep } from '../utils/glide.js';
import { cn } from '../utils/cn.js';

// Joints as [x, y] in a 240×190 box, in this order:
// head, neck (top of torso), hip (bottom of torso), elbowL, handL, elbowR, handR, kneeL, footL, kneeR, footR
const POSES = {
  sleep: [[56, 120], [72, 127], [126, 129], [104, 141], [122, 137], [66, 106], [50, 113], [158, 134], [192, 136], [160, 137], [194, 139]],
  eat: [[113, 54], [112, 70], [108, 120], [124, 100], [150, 98], [136, 96], [128, 70], [140, 121], [140, 166], [143, 124], [146, 168]],
  drink: [[118, 40], [119, 56], [118, 106], [96, 86], [107, 100], [150, 78], [146, 54], [112, 137], [106, 168], [126, 137], [132, 168]],
  train: [[120, 42], [120, 58], [120, 106], [94, 58], [98, 28], [146, 58], [142, 28], [104, 138], [94, 168], [136, 138], [146, 168]],
  stand: [[120, 40], [120, 56], [120, 106], [106, 82], [104, 104], [134, 82], [136, 104], [114, 137], [110, 168], [126, 137], [130, 168]],
  stretch: [[120, 40], [120, 56], [120, 106], [104, 40], [112, 16], [136, 40], [128, 16], [114, 137], [110, 168], [126, 137], [130, 168]],
  wave: [[120, 40], [120, 56], [120, 106], [92, 60], [86, 32], [144, 86], [133, 100], [113, 137], [108, 168], [127, 137], [132, 168]],
};

// Floating app snippet shown beside the figure for each activity.
function Peek({ icon: Icon, title, children }) {
  return (
    <div className="w-56 rounded-card border border-ink/[0.06] bg-card/85 p-4 shadow-modal backdrop-blur-xl">
      <p className="mb-2 flex items-center gap-1.5 text-label-sm text-muted"><Icon size={14} className="text-accent" />{title}</p>
      {children}
    </div>
  );
}
const Bar = ({ pct, className }) => (
  <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
    <div className={cn('h-full rounded-full', className)} style={{ width: `${pct}%` }} />
  </div>
);
const PEEKS = [
  <Peek key="sleep" icon={Moon} title="Last night">
    <p className="tnum font-display text-headline-sm text-ink">7h 42m</p>
    <div className="mt-2 flex h-9 items-end gap-1">
      {[60, 72, 55, 80, 68, 90, 88].map((h, i) => (
        <span key={i} className={cn('flex-1 rounded-sm', i === 6 ? 'bg-indigo-400' : 'bg-indigo-400/40')} style={{ height: `${h}%` }} />
      ))}
    </div>
    <p className="mt-2 text-label-xs text-muted">Quality 88% · up 6% this week</p>
  </Peek>,
  <Peek key="eat" icon={Utensils} title="Today’s nutrition">
    <p className="tnum font-display text-headline-sm text-ink">1,840 <span className="text-body-sm text-muted">/ 2,200 kcal</span></p>
    <div className="mt-2"><Bar pct={84} className="bg-amber-400" /></div>
    <div className="tnum mt-3 grid grid-cols-3 gap-2 text-label-xs text-muted">
      {[['Protein', '132g', 88], ['Carbs', '190g', 70], ['Fat', '58g', 64]].map(([k, v, pct]) => (
        <div key={k}><p className="text-ink">{v}</p><p className="mb-1">{k}</p><Bar pct={pct} className="bg-primary" /></div>
      ))}
    </div>
  </Peek>,
  <Peek key="drink" icon={GlassWater} title="Hydration">
    <div className="flex items-center gap-3">
      <div className="h-24 w-24 shrink-0"><div className="w-40 origin-top-left scale-[0.6]"><WaterRing value={2100} target={3000} size="sm" /></div></div>
      <div>
        <span className="inline-flex rounded-full bg-primary-dark px-3 py-1 text-label-sm text-on-primary">+ 250 ml</span>
        <p className="mt-2 text-label-xs text-muted">Last glass 1:05 PM</p>
      </div>
    </div>
  </Peek>,
  <Peek key="train" icon={Dumbbell} title="Bench press">
    <ul className="tnum space-y-1.5 text-body-sm">
      {[['1', '60 kg × 8'], ['2', '62.5 kg × 8'], ['3', '65 kg × 6', true]].map(([n, v, pr]) => (
        <li key={n} className="flex items-center gap-2">
          <span className="text-label-xs text-muted">Set {n}</span>
          <span className="flex-1 text-ink">{v}</span>
          {pr ? <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-label-xs text-amber-600 dark:text-amber-300">PR</span> : <Check size={14} className="text-accent" />}
        </li>
      ))}
    </ul>
  </Peek>,
  <Peek key="recover" icon={Bot} title="AI Coach">
    <p className="rounded-2xl rounded-tl-sm bg-sage-mist px-3 py-2 text-body-sm text-ink">
      Sleep is up 12% this week. I’ve raised tomorrow’s protein target to 140 g.
    </p>
    <span className="mt-2 inline-flex items-center gap-1 text-label-xs text-accent"><Check size={12} /> Applied to tomorrow</span>
  </Peek>,
  null,
];

const STAGES = [
  {
    pose: POSES.sleep, via: POSES.stretch, icon: Moon, label: 'Sleep', time: '11:00 PM', tint: 'bg-indigo-400/25',
    title: 'Rest is where progress starts',
    desc: 'Log bedtime and wake time. VitalSync scores your sleep quality and shows how rest shapes recovery.',
    stat: '7h 42m · 88% quality',
    sr: 'In the app: 7 h 42 min of sleep last night, 88% quality, up 6% this week.',
    points: ['Bedtime and wake logging', 'Sleep quality score with weekly trend', 'See how rest affects your training'],
  },
  {
    pose: POSES.eat, icon: Utensils, label: 'Eat', time: '8:00 AM', tint: 'bg-amber-400/25',
    title: 'Fuel with intent',
    desc: 'Log meals and macros in seconds. Your AI coach sets calorie and protein targets that fit your goal.',
    stat: '1,840 / 2,200 kcal',
    sr: 'In the app: 1,840 of 2,200 kcal today, with 132 g protein, 190 g carbs and 58 g fat.',
    points: ['Meals logged with calories and macros', 'AI-set calorie and protein targets', 'Daily nutrition summary on your dashboard'],
  },
  {
    pose: POSES.drink, icon: GlassWater, label: 'Hydrate', time: '1:00 PM', tint: 'bg-sky-400/25',
    title: 'Stay ahead of thirst',
    desc: 'One tap logs a glass. A live ring tracks you toward a daily target sized to your body and training.',
    stat: '2.1 / 3.0 L today',
    sr: 'In the app: 2,100 of 3,000 ml of water today, one tap adds 250 ml.',
    points: ['One-tap water logging', 'Live hydration progress ring', 'Daily target that adapts to you'],
  },
  {
    pose: POSES.train, via: POSES.stand, icon: Dumbbell, label: 'Train', time: '6:00 PM', tint: 'bg-primary/25',
    title: 'Train with a plan',
    desc: 'Build routines, run live sessions set by set, and watch your volume and personal records climb.',
    stat: '4 × 8 · new PR +5 kg',
    sr: 'In the app: bench press, 3 sets, with a new personal record of 65 kg × 6.',
    points: ['Build and save your own routines', 'Live sessions, set by set', 'Strength and cardio history'],
  },
  {
    pose: POSES.sleep, via: POSES.stretch, icon: Sparkles, label: 'Recover', time: '11:00 PM', tint: 'bg-indigo-400/25',
    title: 'Then it all connects',
    desc: 'Analytics ties sleep, food, water and training together, and your AI coach tunes tomorrow’s targets.',
    stat: 'Tomorrow’s plan adjusted',
    sr: 'In the app: the AI coach notes sleep is up 12% and raises tomorrow’s protein target to 140 g.',
    points: ['Trends across every metric you log', 'AI coach recommendations', 'Goals that track your progress'],
  },
  {
    pose: POSES.wave, icon: Sun, label: 'Start', time: '7:00 AM', tint: 'bg-amber-400/25',
    title: 'Your day, in sync',
    desc: 'Every log makes tomorrow’s plan a little smarter. Start free, no wearable required.',
    cta: true,
  },
];

const LAST = STAGES.length - 1;
const clamp = (v) => Math.min(1, Math.max(0, v));
const pts = (...joints) => joints.map((j) => j.join(',')).join(' ');
const deg = (x, y) => (Math.atan2(y, x) * 180) / Math.PI;

// Scroll progress → eased stage position: each pose holds for the outer 15% of its segment and
// morphs through the middle 70%, so a transition spreads over several scroll ticks.
function easeStage(p) {
  const k = Math.min(Math.floor(p), LAST - 1);
  const t = clamp((p - k - 0.15) / 0.7);
  return k + t * t * (3 - 2 * t);
}

// Skeleton: each joint's parent (hip is the root). Blending bone angles instead of raw
// positions keeps limbs their length mid-morph, so poses rotate like real movement.
const PARENT = [1, 2, -1, 1, 3, 1, 5, 2, 7, 2, 9];
const ORDER = [2, 1, 0, 3, 4, 5, 6, 7, 8, 9, 10];
function blend(a, b, t) {
  const out = [];
  ORDER.forEach((j) => {
    const p = PARENT[j];
    if (p < 0) {
      out[j] = [a[j][0] + (b[j][0] - a[j][0]) * t, a[j][1] + (b[j][1] - a[j][1]) * t];
      return;
    }
    const [ax, ay] = [a[j][0] - a[p][0], a[j][1] - a[p][1]];
    const [bx, by] = [b[j][0] - b[p][0], b[j][1] - b[p][1]];
    const from = Math.atan2(ay, ax);
    let turn = Math.atan2(by, bx) - from;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // shortest way round
    const angle = from + turn * t;
    const length = Math.hypot(ax, ay) + (Math.hypot(bx, by) - Math.hypot(ax, ay)) * t;
    out[j] = [out[p][0] + Math.cos(angle) * length, out[p][1] + Math.sin(angle) * length];
  });
  return out;
}

// A stage may route its outgoing morph through an in-between pose (`via`), e.g. a stretch after sleep.
function poseAt(e) {
  const k = Math.min(Math.floor(e), LAST - 1);
  const t = e - k;
  const { pose: a, via } = STAGES[k];
  const b = STAGES[k + 1].pose;
  if (!via) return blend(a, b, t);
  return t < 0.5 ? blend(a, via, t * 2) : blend(via, b, t * 2 - 1);
}

// Seconds since `wanted` became true, ticking per frame only while the element is on screen
// and motion is allowed. Drives the idle loops (reps, waving) that move joints.
function useClock(ref, wanted) {
  const [t, setT] = useState(0);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    if (!wanted || !visible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const start = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(raf);
      setT(0);
    };
  }, [wanted, visible]);
  return t;
}

// Room props per stage. They slide up through the frame as you scroll, like the page itself.
const LINE = { stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
// Wall window whose sky shows the time of day.
const sky = (fill, children) => (
  <g {...LINE} strokeWidth="2" transform="translate(8 0)">
    <rect x="162" y="18" width="50" height="42" rx="4" className={fill} />
    {children}
    <path d="M187 18v42M162 39h50" />
  </g>
);
const NIGHT = sky('fill-indigo-500/40 dark:fill-indigo-500/20', (
  <g className="stroke-none">
    <path d="M176 24a7 7 0 1 0 6 11 6 6 0 1 1-6-11z" className="fill-amber-100" />
    <circle cx="200" cy="27" r="1.2" className="fill-amber-100" />
    <circle cx="205" cy="49" r="1" className="fill-amber-100" />
    <circle cx="172" cy="52" r="1" className="fill-amber-100" />
  </g>
));
const BED = (
  <g>
    {NIGHT}
    <g {...LINE}>
      <path d="M36 170V112M36 148h170M204 148v22M36 142h170" />
      <ellipse cx="56" cy="137" rx="17" ry="5" className="fill-sage-mist" />
    </g>
  </g>
);
const SCENE = [
  [0, BED],
  [1, (
    <g>
      {sky('fill-amber-300/25', <path d="M177 60a10 10 0 0 1 20 0z" className="fill-amber-400 stroke-none" />)}
      <g {...LINE}>
        <path d="M86 124h32M88 124l-4-46M88 124v46M116 124v46M136 103h80M184 103v67" />
        <ellipse cx="170" cy="99" rx="15" ry="3" className="fill-card" />
        <circle cx="166" cy="94" r="3.5" className="fill-amber-500 stroke-none" />
        <circle cx="174" cy="95" r="2.5" className="fill-primary stroke-none" />
        <path d="M196 90h10v11h-10zM206 93a3 3 0 0 1 0 6" className="fill-card" strokeWidth="2" />
        <path d="M199 86q-2-3 0-6M203 86q-2-3 0-6" strokeWidth="1.5" className="motion-safe:animate-pulse" />
      </g>
    </g>
  )],
  [2, (
    <g>
      {sky('fill-sky-300/25', (
        <g className="stroke-none">
          <circle cx="202" cy="28" r="5" className="fill-amber-400" />
          <path d="M168 34a4 4 0 0 1 7-2 3 3 0 0 1 5 3h-12z" className="fill-card" />
        </g>
      ))}
      <g {...LINE}>
        <rect x="176" y="132" width="16" height="38" rx="5" className="fill-card" />
        <rect x="180" y="125" width="8" height="7" rx="1.5" />
        <rect x="179" y="148" width="10" height="19" rx="2" className="fill-sky-500/70 stroke-none" />
        <path d="M40 152h20l-3 18H43z" className="fill-card" />
        <path d="M50 152c-8-8-8-18-1-24M50 152c6-6 12-10 12-20M50 152c-1-8 3-14 9-16" className="stroke-primary" strokeWidth="2" />
      </g>
    </g>
  )],
  [3, (
    <g>
      {sky('fill-orange-400/20', <path d="M165 60a10 10 0 0 1 20 0z" className="fill-orange-400 stroke-none" />)}
      <g {...LINE}>
        <path d="M82 170h76" strokeWidth="4" className="text-sage" />
        <circle cx="198" cy="160" r="10" className="fill-card" />
        <path d="M191 152c0-9 14-9 14 0" />
        <rect x="30" y="140" width="11" height="30" rx="4" className="fill-card" />
        <rect x="32" y="152" width="7" height="15" rx="1.5" className="fill-sky-500/70 stroke-none" />
      </g>
    </g>
  )],
  [4, BED],
  [5, sky('fill-amber-300/25', <circle cx="186" cy="34" r="7" className="fill-amber-400 stroke-none" />)],
];

// Facial expression per stage, in head-local coords (head radius 13).
const EYES = (
  <g className="fill-current stroke-none">
    <ellipse cx="-4.5" cy="-2.5" rx="1.4" ry="1.7" />
    <ellipse cx="4.5" cy="-2.5" rx="1.4" ry="1.7" />
  </g>
);
const ASLEEP = (
  <g>
    <path d="M-6.5 -2.5q2 2 4 0M2.5 -2.5q2 2 4 0" />
    <path d="M-2 4.5q2 1.2 4 0" />
  </g>
);
const FACES = [
  ASLEEP,
  // Eat: wide eyes, open chewing mouth
  <g key="eat">{EYES}<ellipse cx="0" cy="4.5" rx="3" ry="2.4" className="fill-current stroke-none [transform-box:fill-box] origin-center motion-safe:animate-chew" /></g>,
  // Drink: content ^ ^ eyes, sipping "o"
  <g key="drink"><path d="M-6.5 -1.5q2-3 4 0M2.5 -1.5q2-3 4 0" /><circle cx="1" cy="4.5" r="1.6" /></g>,
  // Train: furrowed brows, gritted teeth
  <g key="train">{EYES}<path d="M-7.5 -8l4.5 2M7.5 -8l-4.5 2" /><rect x="-4.5" y="2.5" width="9" height="4" rx="1" className="fill-card" /><path d="M-4.5 4.5h9" strokeWidth="1" /></g>,
  ASLEEP,
  // Start: wide open grin
  <g key="wave">{EYES}<path d="M-5.5 2q5.5 7 11 0z" className="fill-current" /></g>,
];

// Blanket over the sleeping pose. Its top edge follows the same curve at any coverage, and the
// leading edge drapes softly, so pulling it down looks like folding a sheet back, not rolling a tube.
// The top curve is the quadratic (98,121)→(150,110)→(202,129); its x is linear in s, so x = 98 + 104s.
const blanketTop = (s) => (1 - s) ** 2 * 121 + 2 * (1 - s) * s * 110 + s * s * 129;
function Blanket({ cover }) {
  const from = 0.82 * (1 - cover); // 0 = full length (chest), 0.82 = bunched near the feet
  const ss = Array.from({ length: 9 }, (_, i) => from + ((1 - from) * i) / 8);
  const top = ss.map((s) => `${(98 + 104 * s).toFixed(1)},${blanketTop(s).toFixed(1)}`).join(' L');
  const x0 = 98 + 104 * from;
  const y0 = blanketTop(from);
  return (
    <g className="text-muted" opacity={clamp(cover * 4)}>
      {/* Leading edge drapes (bulges slightly) instead of being a hard vertical cut. */}
      <path d={`M${top} l2 13 H${x0 - 1} Q${x0 - 7} ${(y0 + 142) / 2} ${x0} ${y0}z`} className="fill-sage-soft [transform-box:fill-box] origin-bottom motion-safe:animate-snore" />
      {[120, 160].filter((x) => x > x0 + 8).map((x) => (
        <path key={x} d={`M${x} ${blanketTop((x - 98) / 104) + 1}q3 9 1 ${141 - blanketTop((x - 98) / 104)}`} strokeWidth="1.5" opacity="0.6" />
      ))}
      {/* Soft fold crease next to the edge once it has been pulled down. */}
      {cover < 0.98 && <path d={`M${x0 + 5} ${y0 + 2}q-3 ${(140 - y0) / 2} 0 ${140 - y0}`} strokeWidth="1.5" opacity="0.5" />}
    </g>
  );
}

function Figure({ e, scene = true }) {
  const svg = useRef(null);
  // Each transition plays in beats instead of everything cross-fading at once:
  //   0–0.2     put things away (blanket rolls down to the foot of the bed, props are set down)
  //   0.2–0.85  the body moves; it's standing mid-way while the rooms swap (0.45–0.75)
  //   0.85–1    the next activity's things arrive (blanket pulled back up, glass in hand…)
  const k = Math.min(Math.floor(e), LAST - 1);
  const tt = e - k;
  const span = (a, b) => {
    const x = clamp((tt - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
  // How present stage i's props are right now (1 = in use, 0 = put away).
  const hold = (i) => (i === k ? 1 - span(0, 0.2) : i === k + 1 ? span(0.85, 1) : 0);
  const bodyE = k + span(0.2, 0.85); // stage position of the body itself
  const swap = span(0.45, 0.75); // outgoing room slides up, incoming one rises into place
  const active = Math.round(e);
  const t = useClock(svg, active === 3 || active === 5);
  const pose = poseAt(bodyE);
  // Overhead press: dumbbells dip to the shoulders and back up.
  const press = ((1 - Math.cos((t * Math.PI * 2) / 1.6)) / 2) * hold(3);
  pose[3] = [pose[3][0] - press * 4, pose[3][1] + press * 8];
  pose[5] = [pose[5][0] + press * 4, pose[5][1] + press * 8];
  pose[4] = [pose[4][0], pose[4][1] + press * 16];
  pose[6] = [pose[6][0], pose[6][1] + press * 16];
  // Wave: raised hand swings side to side.
  const swing = Math.sin((t * Math.PI * 2) / 0.9) * hold(5);
  pose[4] = [pose[4][0] + swing * 7, pose[4][1] + Math.abs(swing) * 2];
  const [head, neck, hip, elbowL, handL, elbowR, handR, kneeL, footL, kneeR, footR] = pose;
  const asleep = Math.max(...STAGES.map((s, i) => (s.pose === POSES.sleep ? hold(i) : 0)));

  // Oval torso between neck and hip; limbs attach to its sides.
  const RX = 12;
  const len = Math.hypot(hip[0] - neck[0], hip[1] - neck[1]);
  const u = [(hip[0] - neck[0]) / len, (hip[1] - neck[1]) / len];
  const n = [-u[1], u[0]];
  const at = (along, side) => [neck[0] + u[0] * along + n[0] * side, neck[1] + u[1] * along + n[1] * side];
  const shoulderL = at(len * 0.24, RX * 0.8);
  const shoulderR = at(len * 0.24, -RX * 0.8);
  const hipL = at(len * 0.9, RX * 0.45);
  const hipR = at(len * 0.9, -RX * 0.45);
  // Little splayed feet, perpendicular to each shin.
  const foot = (knee, f, dir) => {
    const d = Math.hypot(f[0] - knee[0], f[1] - knee[1]);
    return [f[0] + (dir * 6 * (f[1] - knee[1])) / d, f[1] - (dir * 6 * (f[0] - knee[0])) / d];
  };

  return (
    <svg ref={svg} viewBox="0 0 240 190" className="h-full w-full overflow-visible" role="img" aria-label={`Stick figure: ${STAGES[active].label}`}>
      {scene && <line x1="16" y1="171" x2="224" y2="171" className="stroke-ink/10" strokeWidth="2" strokeLinecap="round" />}

      <g className="text-muted">
        {scene && SCENE.map(([i, prop]) => {
          if (i !== k && i !== k + 1) return null;
          const out = i === k;
          const shown = out ? 1 - swap : swap;
          return shown > 0 && (
            <g key={i} opacity={shown} transform={`translate(0 ${out ? -swap * 150 : (1 - swap) * 150})`}>{prop}</g>
          );
        })}
      </g>

      <g className="text-ink motion-safe:animate-breathe" {...LINE} strokeWidth="2.2">
        <polyline points={pts(hipL, kneeL, footL)} />
        <polyline points={pts(hipR, kneeR, footR)} />
        <polyline points={pts(footL, foot(kneeL, footL, -1))} strokeWidth="4" />
        <polyline points={pts(footR, foot(kneeR, footR, 1))} strokeWidth="4" />
        <polyline points={pts(shoulderL, elbowL, handL)} />
        <polyline points={pts(shoulderR, elbowR, handR)} />
        <circle cx={handL[0]} cy={handL[1]} r="2.4" className="fill-current" />
        <circle cx={handR[0]} cy={handR[1]} r="2.4" className="fill-current" />
        <ellipse
          cx={(neck[0] + hip[0]) / 2} cy={(neck[1] + hip[1]) / 2} rx={len / 2} ry={RX}
          transform={`rotate(${deg(u[0], u[1])} ${(neck[0] + hip[0]) / 2} ${(neck[1] + hip[1]) / 2})`}
          className="fill-card"
        />
        <g transform={`translate(${head[0]} ${head[1]}) rotate(${deg(head[0] - neck[0], head[1] - neck[1]) + 90})`}>
          <circle r="13" className="fill-card" />
          <path d="M-2 -13q1-5 5-4" strokeWidth="1.8" />
          {/* Cross-fade between neighbouring expressions; weights always sum to 1 */}
          {FACES.map((face, i) => {
            const w = clamp(1 - Math.abs(bodyE - i));
            return w > 0 && <g key={i} opacity={w} strokeWidth="1.8">{face}</g>;
          })}
        </g>

        {/* Wave motion lines by the raised hand */}
        <g opacity={hold(5)} className="text-accent" strokeWidth="1.8">
          {/* pulse animates CSS opacity, so it sits on the child to keep the fade attribute above working */}
          <path className="motion-safe:animate-pulse" d={`M${handL[0] - 8} ${handL[1] - 6}q-4 6 0 12M${handL[0] - 13} ${handL[1] - 9}q-6 9 0 18`} />
        </g>
        {/* Blanket: folded down toward the foot of the bed before getting up, pulled back up after
            lying down. `asleep` is how much of the body it covers. */}
        {asleep > 0 && <Blanket cover={asleep} />}
        {/* Sweat drops while training */}
        <g opacity={hold(3)} className="fill-sky-400 stroke-none">
          {[[136, 34], [102, 40]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y}q3 4 0 6q-3-2 0-6z`} className="motion-safe:animate-float" style={{ animationDelay: `${i * 0.8}s` }} />
          ))}
        </g>

        <g opacity={hold(1)} transform={`translate(${handR[0]} ${handR[1]})`} className="text-muted">
          <path d="M0 0l-6-11" />
          <circle cx="-6.5" cy="-12" r="2.5" className="fill-amber-500 stroke-none" />
        </g>
        <g opacity={hold(2)} transform={`translate(${handR[0]} ${handR[1]}) rotate(-60)`} className="text-muted">
          <g className="origin-[0_0] motion-safe:animate-sip">
            <rect x="-5" y="-16" width="10" height="17" rx="2" className="fill-card" />
            <rect x="-3.5" y="-8" width="7" height="7.5" rx="1" className="fill-sky-500/80 stroke-none" />
          </g>
        </g>
        <g opacity={hold(3)} className="text-accent">
          {[handL, handR].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M-10 0h20" strokeWidth="3" />
              <path d="M-10 -6v12M10 -6v12" strokeWidth="5" />
            </g>
          ))}
        </g>
      </g>

      <g opacity={asleep} className="fill-accent font-display font-bold">
        {[[74, 100, 10], [84, 87, 13], [96, 72, 16]].map(([x, y, s], i) => (
          <text key={i} x={x} y={y} fontSize={s} className="motion-safe:animate-float" style={{ animationDelay: `${i * 0.6}s` }}>z</text>
        ))}
      </g>
    </svg>
  );
}

// The same character, waving, for the hero.
export function HeroFigure({ className }) {
  return <div className={className}><Figure e={LAST} scene={false} /></div>;
}

// Scrollytelling "day in the life": the copy scrolls by normally while the figure stays pinned,
// changing pose as each block reaches the reading line.
export default function DayCycle() {
  const blocks = useRef([]);
  const pinned = useRef(null);
  const [raw, setRaw] = useState(0); // where the scroll actually is (drives the copy)
  const [e, setE] = useState(0); // the figure's stage position, gliding after the scroll
  const demo = useDemoLogin();
  const active = Math.round(e);

  // Reading line: mid-screen on desktop; mid-way between the pinned figure and the
  // bottom on mobile, where the figure sits above the copy.
  const focusLine = () => {
    const vh = window.innerHeight;
    return window.matchMedia('(min-width: 768px)').matches ? vh / 2 : (pinned.current.getBoundingClientRect().bottom + vh) / 2;
  };
  const centers = () => blocks.current.map((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2;
  });

  useEffect(() => {
    let raf = 0;
    let glide = 0;
    let shown = null;
    let target = 0;
    let last = 0;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (now) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      shown = glideStep(shown, target, dt);
      setE(shown);
      glide = shown === target ? 0 : requestAnimationFrame(step);
      if (!glide) last = 0;
    };
    const update = () => {
      raf = 0;
      const f = focusLine();
      const c = centers();
      let next = f <= c[0] ? 0 : LAST;
      for (let i = 0; i < LAST; i += 1) {
        if (f >= c[i] && f < c[i + 1]) next = i + (f - c[i]) / (c[i + 1] - c[i]);
      }
      target = easeStage(next);
      setRaw(next);
      // First paint (or reduced motion): jump straight there instead of replaying the day.
      if (still || shown === null) setE((shown = target));
      else if (!glide) glide = requestAnimationFrame(step);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(glide);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);


  return (
    <section id="day" aria-label="A day with VitalSync" className="mx-auto max-w-app scroll-mt-16 px-4 md:grid md:grid-cols-2 md:gap-12 md:px-margin">
      {/* Pinned figure: display:contents on mobile so it sticks against the whole section */}
      <div className="max-md:contents">
        <div
          ref={pinned}
          className="sticky top-[73px] z-10 -mx-4 bg-canvas/80 px-4 pb-3 pt-4 backdrop-blur-xl md:top-0 md:mx-0 md:flex md:h-svh md:flex-col md:justify-center md:bg-transparent md:px-0 md:pt-16 md:backdrop-blur-none"
        >
          <div className="relative mx-auto aspect-[24/19] w-full max-w-[560px] max-md:max-h-[30svh]">
            <div className={cn('absolute -left-6 top-4 h-48 w-48 rounded-full blur-3xl transition-colors duration-700 md:h-72 md:w-72', STAGES[active].tint)} />
            <div className="absolute -right-4 bottom-0 h-40 w-40 rounded-full bg-sage/30 blur-3xl md:h-60 md:w-60" />
            {/* No card: the figure floats on the page. The mask softens props sliding in/out at the edges. */}
            <div className="relative h-full p-4 [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_92%,transparent)] [mask-repeat:no-repeat] md:p-8">
              <Figure e={e} />
            </div>
            <div className="absolute -left-6 -top-8 hidden md:block" aria-hidden="true">
              {PEEKS.map((peek, i) => peek && (
                <div
                  key={i}
                  className={cn(
                    'absolute left-0 top-0 transition-all duration-500 motion-reduce:transition-none',
                    i === active ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
                  )}
                >
                  {peek}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Copy scrolls past normally; the padding lets the first/last block reach mid-screen while pinned */}
      <div className="md:py-[12.5svh]">
        {STAGES.map(({ icon: Icon, label, time, title, desc, stat, points, cta, sr }, i) => (
          <article
            key={label}
            ref={(el) => { blocks.current[i] = el; }}
            className="flex min-h-[60svh] flex-col justify-center py-10 md:h-[75svh]"
            style={{ opacity: 0.2 + 0.8 * clamp(1 - Math.abs(raw - i) * 1.3) }}
          >
            {i === 0 && <p className="mb-4 text-label-sm uppercase tracking-widest text-accent">A day with VitalSync</p>}
            <div className="flex items-center gap-2 text-muted">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-sage-mist text-accent"><Icon size={18} /></span>
              <span className="text-label-md text-ink">{label}</span>
              <span className="text-label-sm">· {time}</span>
            </div>
            <h2 className="mt-4 font-display text-headline-md text-ink md:text-headline-lg">{title}</h2>
            <p className="mt-2 max-w-md text-body-lg text-muted">{desc}</p>
            {cta ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-primary-dark px-6 py-3 text-label-md text-on-primary transition-colors hover:bg-primary">
                  Start your day <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  onClick={demo.start}
                  disabled={demo.busy}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-6 py-3 text-label-md text-ink transition-colors hover:bg-sage-mist disabled:opacity-60"
                >
                  {demo.busy ? 'Opening demo…' : 'Try the demo'}
                </button>
              </div>
            ) : (
              <>
                <ul className="mt-4 space-y-2">
                  {points.map((pt) => (
                    <li key={pt} className="flex items-center gap-2 text-body-md text-ink">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sage-mist text-accent"><Check size={12} strokeWidth={3} /></span>
                      {pt}
                    </li>
                  ))}
                </ul>
                {/* Desktop shows the app snippet beside the figure; mobile shows it inline instead of the stat */}
                <span className="tnum mt-5 inline-flex self-start rounded-full border border-ink/[0.06] bg-card/60 px-4 py-2 text-label-md text-accent backdrop-blur max-md:hidden">
                  {stat}
                </span>
                <div className="mt-5 md:hidden">{PEEKS[i]}</div>
                {/* The floating desktop card is aria-hidden; this gives screen readers its contents */}
                <p className="sr-only hidden md:block">{sr}</p>
              </>
            )}
            {i === 0 && (
              <p className="mt-10 flex items-center gap-1 text-label-sm text-muted">
                Scroll through the day <ChevronDown size={16} className="motion-safe:animate-bounce" />
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
