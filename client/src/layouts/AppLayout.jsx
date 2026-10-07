import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Dumbbell,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { Loader } from '../components/ui/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTheme } from '../hooks/useTheme.js';
import { loadActive } from '../utils/workout.js';

// Primary tabs shown as center pills (desktop) and bottom bar (mobile).
// NavLink matches prefixes, so /log/water keeps "Log" highlighted.
const TABS = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/log', label: 'Log' },
  { to: '/body', label: 'Body' },
  { to: '/goals', label: 'Goals' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/ai-coach', label: 'AI Coach' },
];

// Account-only items in the avatar dropdown.
const MENU = [
  { to: '/profile', label: 'Profile & Settings', icon: User },
];

function pillClass({ isActive }) {
  return [
    'px-4 py-2 rounded-full text-label-md transition-colors duration-150',
    isActive ? 'bg-sage-soft text-accent font-semibold' : 'text-muted hover:text-ink',
  ].join(' ');
}

function initials(name) {
  if (!name) return 'VS';
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);
  // Re-read on every navigation: starting/finishing a workout always changes the route.
  const active = pathname !== '/log/workouts/active' ? loadActive() : null;

  // Close the avatar dropdown on any outside click.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 h-[72px] border-b border-ink/[0.06] bg-card">
        <div className="mx-auto flex h-full max-w-app items-center gap-4 px-4 md:px-margin">
          {/* Brand */}
          <NavLink to="/dashboard" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-on-primary">
              <Activity size={18} />
            </span>
            <span className="font-display text-headline-sm text-ink">VitalSync</span>
          </NavLink>

          {/* Center pills (desktop) */}
          <nav className="mx-auto hidden items-center gap-1 lg:flex">
            {TABS.map((t) => (
              <NavLink key={t.to} to={t.to} className={pillClass}>
                {t.label}
              </NavLink>
            ))}
          </nav>

          {/* Right utilities */}
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <label className="hidden items-center gap-2 rounded-full bg-sage-mist px-3 py-2 md:flex">
              <Search size={16} className="text-muted" />
              <input
                type="search"
                placeholder="Search activities…"
                className="w-32 bg-transparent text-body-sm text-ink placeholder:text-muted focus:outline-none xl:w-44"
              />
            </label>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="grid h-10 w-10 place-items-center rounded-full bg-sage-mist text-accent"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <NavLink
              to="/profile"
              aria-label="Settings"
              className="hidden h-10 w-10 place-items-center rounded-full bg-sage-mist text-accent md:grid"
            >
              <Settings size={18} />
            </NavLink>
            <button
              type="button"
              aria-label="Notifications"
              className="relative grid h-10 w-10 place-items-center rounded-full bg-sage-mist text-accent"
            >
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger" />
            </button>

            {/* Avatar + dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="grid h-10 w-10 place-items-center rounded-full bg-primary-deep text-label-sm font-semibold text-on-primary"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                {initials(user?.name)}
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-52 rounded-card bg-card p-2 shadow-modal"
                >
                  <div className="px-3 py-2">
                    <p className="text-label-md font-semibold text-ink">{user?.name || 'Guest'}</p>
                    <p className="text-body-sm text-muted">{user?.email}</p>
                  </div>
                  <div className="my-1 h-px bg-ink/[0.06]" />
                  {MENU.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-full px-3 py-2 text-label-md text-ink hover:bg-sage-mist"
                    >
                      <Icon size={16} className="text-muted" /> {label}
                    </NavLink>
                  ))}
                  <div className="my-1 h-px bg-ink/[0.06]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-full px-3 py-2 text-label-md text-danger hover:bg-danger/10"
                  >
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              )}
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMobileOpen((o) => !o)}
              className="grid h-10 w-10 place-items-center rounded-full bg-sage-mist text-primary-dark lg:hidden"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu of primary tabs */}
        {mobileOpen && (
          <nav className="flex flex-col gap-1 border-t border-ink/[0.06] bg-card p-3 lg:hidden">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                onClick={() => setMobileOpen(false)}
                className={pillClass}
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      {/* ── Page content ────────────────────────────────────────── */}
      <main className="mx-auto max-w-app px-4 pb-28 pt-6 md:px-margin">
        {active && (
          <NavLink
            to="/log/workouts/active"
            className="mb-gutter flex items-center justify-between gap-3 rounded-full bg-primary-dark px-5 py-3 text-on-primary shadow-card transition-colors hover:bg-primary"
          >
            <span className="flex items-center gap-2 text-label-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-on-primary" />
              <Dumbbell size={16} /> Workout in progress · {active.name}
            </span>
            <span className="text-label-sm font-semibold">Resume workout →</span>
          </NavLink>
        )}
        <Suspense fallback={<Loader block />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Floating "Ask AI Coach" — sits above the mobile bottom bar, never over cards */}
      <NavLink
        to="/ai-coach"
        className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-full bg-primary-dark px-5 py-3 text-label-md text-on-primary shadow-modal transition-transform hover:scale-[1.02] active:scale-95 md:bottom-8 md:right-8"
      >
        <MessageCircle size={18} /> Ask AI Coach
      </NavLink>

      {/* Mobile bottom pill nav (primary tabs) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/[0.06] bg-card lg:hidden">
        <div className="mx-auto flex max-w-app items-center justify-around px-1 py-2">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                [
                  'whitespace-nowrap rounded-full px-2.5 py-1.5 text-label-sm',
                  isActive ? 'bg-sage-soft text-accent font-semibold' : 'text-muted',
                ].join(' ')
              }
            >
              {t.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
