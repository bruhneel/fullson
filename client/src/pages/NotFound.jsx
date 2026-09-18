import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowLeft, BarChart3, Bot, Dumbbell, Home, Settings } from 'lucide-react';

const LINKS = [
  { to: '/log/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/ai-coach', label: 'AI Coach', icon: Bot },
  { to: '/profile', label: 'Settings', icon: Settings },
];

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-app items-center justify-between px-4 py-5 md:px-margin">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-on-primary"><Activity size={18} /></span>
          <span className="font-display text-headline-sm text-ink">VitalSync</span>
        </Link>
        <span className="text-label-sm text-accent">Telemetry Engine Active</span>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-3 py-1 text-label-sm text-muted">
          Error 404 · Route Out of Range
        </span>
        <p className="mt-6 font-display text-[120px] leading-none text-primary md:text-[160px]">404</p>
        <h1 className="mt-4 font-display text-headline-lg text-ink">Looks like you skipped a rep</h1>
        <p className="mx-auto mt-3 max-w-md text-body-md text-muted">
          The page you’re looking for doesn’t exist or has been recalibrated by our autonomous
          bio-intelligence engine.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-primary-dark px-6 py-3 text-label-md text-on-primary hover:bg-primary">
            <Home size={16} /> Back to Dashboard
          </Link>
          <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-6 py-3 text-label-md text-ink hover:bg-sage-mist">
            <ArrowLeft size={16} /> Go Previous Page
          </button>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-2 border-t border-ink/[0.06] pt-6">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-label-sm text-muted hover:bg-sage-mist hover:text-ink">
              <Icon size={14} /> {label}
            </Link>
          ))}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-app px-4 py-6 text-center text-body-sm text-muted md:px-margin">
        © 2026 VitalSync Health Inc. All physiological data is encrypted and HIPAA-compliant.
      </footer>
    </div>
  );
}
