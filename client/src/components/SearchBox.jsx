import { useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell, FileText, Search, Target } from 'lucide-react';
import { routinesApi } from '../api/routinesApi.js';
import { goalsApi } from '../api/goalsApi.js';
import { cn } from '../utils/cn.js';

// Every screen, with extra words people might type to find it.
const PAGES = [
  { label: 'Dashboard', to: '/dashboard', words: 'overview home today' },
  { label: 'Log a workout', to: '/log/workouts/new', words: 'start session training exercise' },
  { label: 'Workout history', to: '/log/workouts', words: 'sessions past' },
  { label: 'Routines', to: '/log/workouts?tab=routines', words: 'plan split program' },
  { label: 'New routine', to: '/log/workouts/routines/new', words: 'create build plan' },
  { label: 'Nutrition', to: '/log/nutrition', words: 'meals food calories macros protein' },
  { label: 'Water', to: '/log/water', words: 'hydration drink' },
  { label: 'Sleep', to: '/log/sleep', words: 'bedtime rest' },
  { label: 'Body & weight', to: '/body', words: 'weight scale' },
  { label: 'Goals', to: '/goals', words: 'targets progress' },
  { label: 'Analytics', to: '/analytics', words: 'trends charts stats streak' },
  { label: 'AI Coach', to: '/ai-coach', words: 'ask chat advice' },
  { label: 'Profile & settings', to: '/profile', words: 'account password reminders export theme' },
];

// Header search: pages, your routines and your goals. Routines/goals load on first focus.
export default function SearchBox() {
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [mine, setMine] = useState(null); // { routines, goals } once loaded

  const load = () => {
    if (mine) return;
    setMine({ routines: [], goals: [] });
    Promise.all([routinesApi.list().catch(() => []), goalsApi.list().catch(() => [])])
      .then(([routines, goals]) => setMine({ routines, goals }));
  };

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const hit = (...s) => s.join(' ').toLowerCase().includes(t);
    return [
      ...PAGES.filter((p) => hit(p.label, p.words)).map((p) => ({ ...p, icon: FileText, kind: 'Page' })),
      ...(mine?.routines ?? []).filter((r) => hit(r.name, ...(r.days ?? []).map((d) => d.name)))
        .map((r) => ({ label: r.name, to: `/log/workouts/routines/${r.id}`, icon: Dumbbell, kind: 'Routine' })),
      ...(mine?.goals ?? []).filter((g) => hit(g.title)).map((g) => ({ label: g.title, to: '/goals', icon: Target, kind: 'Goal' })),
    ].slice(0, 8);
  }, [q, mine]);

  const go = (r) => {
    navigate(r.to);
    setQ('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); go(results[active]); }
    if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); }
  };

  const showList = open && q.trim() !== '';
  return (
    <div className="relative hidden md:block">
      <label className="flex items-center gap-2 rounded-full bg-sage-mist px-3 py-2">
        <Search size={16} className="text-muted" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search pages, routines and goals"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          placeholder="Search…"
          value={q}
          onChange={(e) => { load(); setQ(e.target.value); setActive(0); setOpen(true); }}
          onFocus={() => { load(); setOpen(true); }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          className="w-32 bg-transparent text-body-sm text-ink placeholder:text-muted focus:outline-none xl:w-44"
        />
      </label>
      {showList && (
        <ul id={listId} role="listbox" className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-card border border-ink/[0.06] bg-card py-1 shadow-modal">
          {results.length === 0 && <li className="px-4 py-3 text-body-sm text-muted">No matches for “{q.trim()}”</li>}
          {results.map((r, i) => (
            <li
              key={`${r.kind}-${r.to}-${r.label}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); go(r); }}
              onMouseEnter={() => setActive(i)}
              className={cn('flex cursor-pointer items-center gap-3 px-4 py-2.5', i === active && 'bg-sage-mist')}
            >
              <r.icon size={16} className="shrink-0 text-accent" aria-hidden="true" />
              <span className="flex-1 truncate text-body-sm text-ink">{r.label}</span>
              <span className="text-label-xs text-muted">{r.kind}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
