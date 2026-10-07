import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '../utils/cn.js';
import { Loader } from '../components/ui/index.js';

const SUBTABS = [
  { to: '/log/workouts', label: 'Workouts' },
  { to: '/log/nutrition', label: 'Nutrition' },
  { to: '/log/water', label: 'Water' },
  { to: '/log/sleep', label: 'Sleep' },
];

// Second-level pills under the "Log" tab. Deliberately smaller/lighter than the top nav.
export default function LogLayout() {
  return (
    <div className="space-y-gutter">
      <nav aria-label="Log sections" className="inline-flex flex-wrap items-center gap-1 rounded-full bg-sage-mist/70 p-1">
        {SUBTABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            className={({ isActive }) => cn(
              'rounded-full px-3.5 py-1.5 text-label-sm transition-colors',
              isActive ? 'bg-card text-accent font-semibold shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Suspense fallback={<Loader block />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
