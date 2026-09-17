import { Activity, ShieldCheck } from 'lucide-react';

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
              Clinical Physiological Intelligence
            </p>
          </div>
        </div>

        <div className="my-auto max-w-md">
          <span className="inline-block rounded-full bg-on-primary/10 px-3 py-1 text-label-sm text-on-primary/80">
            Integrated Bio-Sensing &amp; Autonomous Coaching
          </span>
          <h1 className="mt-6 font-display text-display leading-[1.05]">
            Your health,
            <br />
            understood.
          </h1>
          <p className="mt-4 text-body-lg text-on-primary/80">
            Continuous biometric telemetry, real-time metabolic pacing, and hyper-personalized AI
            recovery insights engineered for longevity.
          </p>

          {/* Decorative bio-map card */}
          <div className="mt-8 rounded-card border border-on-primary/15 bg-on-primary/[0.06] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between text-label-sm text-on-primary/70">
              <span>Full-Body Bio-Map</span>
              <span className="rounded-full bg-on-primary/15 px-2 py-0.5">98.4% Sync</span>
            </div>
            <div className="mt-4 flex items-center justify-center gap-6 py-4">
              <div className="h-24 w-1.5 rounded-full bg-on-primary/20" />
              <div className="h-28 w-10 rounded-full bg-on-primary/15" />
              <div className="h-24 w-1.5 rounded-full bg-on-primary/20" />
            </div>
            <p className="text-center text-label-xs uppercase tracking-widest text-on-primary/60">
              Encrypted Telemetry Engine · v1.4.0 Active
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-label-sm text-on-primary/60">
          <ShieldCheck size={14} /> HIPAA Compliant · End-to-End Encrypted
        </div>
      </aside>

      {/* Form area */}
      <main className="flex items-center justify-center bg-canvas px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
