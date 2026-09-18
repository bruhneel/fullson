import { Activity, Bot, ClipboardList, Droplet, Moon } from 'lucide-react';

const POINTS = [
  { icon: ClipboardList, text: 'Log workouts, meals, water and sleep in seconds' },
  { icon: Bot, text: 'Ask the AI Coach questions about your own logged data' },
  { icon: Droplet, text: 'Daily targets for water, calories and sleep' },
  { icon: Moon, text: 'Trends, goals and progress — no wearable required' },
];

// Split-screen auth layout: green promo panel (left, desktop only) + form area (right).
export default function AuthShell({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Promo panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-primary-deep p-10 text-on-primary lg:flex lg:flex-col">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-on-primary/15">
            <Activity size={18} />
          </span>
          <div className="leading-tight">
            <p className="font-display text-headline-sm">VitalSync</p>
            <p className="text-label-xs uppercase tracking-widest text-on-primary/70">
              Fitness &amp; wellness tracker
            </p>
          </div>
        </div>

        <div className="my-auto max-w-md">
          <h1 className="font-display text-display leading-[1.05]">
            Track your day.
            <br />
            See your progress.
          </h1>
          <p className="mt-4 text-body-lg text-on-primary/80">
            Log what you do, set targets, and get plain-language insights from your own data.
          </p>

          <ul className="mt-8 space-y-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-body-md text-on-primary/90">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-on-primary/15"><Icon size={16} /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-label-sm text-on-primary/60">Course project · 24CIE554</p>
      </aside>

      {/* Form area */}
      <main className="flex items-center justify-center bg-canvas px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
