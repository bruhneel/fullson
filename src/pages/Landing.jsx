import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, BarChart3, Bot, ClipboardList, HeartPulse, Sparkles, Target,
} from 'lucide-react';

const CAPABILITIES = [
  { icon: ClipboardList, title: 'Smart Logging', desc: 'Log workouts, meals, sleep and hydration in seconds — no wearable required.' },
  { icon: Bot, title: 'AI Coach', desc: 'Synthesized physiological guidance and recovery recommendations, on demand.' },
  { icon: BarChart3, title: 'Analytics Dashboard', desc: 'See trends, targets and correlations across every biometric you track.' },
  { icon: Target, title: 'Goal Tracking', desc: 'Set measurable benchmarks and watch your progress toward each milestone.' },
];

const STEPS = [
  { n: '01', title: 'Log your day', desc: 'Capture training, nutrition, sleep and weight with fast, friendly forms.' },
  { n: '02', title: 'Get AI insights', desc: 'VitalSync analyses your telemetry and surfaces what actually moves the needle.' },
  { n: '03', title: 'Hit your goals', desc: 'Follow a weekly plan tuned to your body and reach milestones faster.' },
];

function CtaButtons({ className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-primary-dark px-6 py-3 text-label-md text-on-primary transition-colors hover:bg-primary">
        Get Started <ArrowRight size={16} />
      </Link>
      <Link to="/login" className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-6 py-3 text-label-md text-ink transition-colors hover:bg-sage-mist">
        Log In
      </Link>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-canvas">
      {/* Nav */}
      <header className="mx-auto flex max-w-app items-center justify-between px-4 py-5 md:px-margin">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-on-primary"><Activity size={18} /></span>
          <span className="font-display text-headline-sm text-ink">VitalSync</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="hidden rounded-full px-4 py-2 text-label-md text-ink hover:bg-sage-mist sm:inline-block">Log In</Link>
          <Link to="/register" className="rounded-full bg-primary-dark px-5 py-2.5 text-label-md text-on-primary hover:bg-primary">Get Started</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-app px-4 pb-16 pt-10 text-center md:px-margin md:pt-16">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-3 py-1 text-label-sm text-accent">
          <Sparkles size={14} /> Autonomous Bio-Telemetry &amp; AI Guidance
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl font-display text-display text-ink md:text-[56px] md:leading-[60px]">
          Track smarter. <span className="text-primary">Train better.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-body-lg text-muted">
          VitalSync synthesizes your workouts, nutrition, sleep and recovery into one intelligent
          wellness dashboard — no wearable required.
        </p>
        <CtaButtons className="mt-7 justify-center" />
        <p className="mt-4 text-label-sm text-muted">Works with Apple Health, Garmin &amp; Oura</p>

        {/* Preview */}
        <div className="mx-auto mt-12 max-w-4xl rounded-card border border-ink/[0.06] bg-card p-4 shadow-card">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: HeartPulse, k: 'Resting HR', v: '58 bpm' },
              { icon: Activity, k: 'Active min', v: '312' },
              { icon: Target, k: 'Weekly plan', v: '86%' },
            ].map(({ icon: Icon, k, v }) => (
              <div key={k} className="rounded-card bg-sage-mist/60 p-5 text-left">
                <div className="mb-2 flex items-center gap-2 text-muted"><Icon size={16} className="text-accent" /><span className="text-label-sm">{k}</span></div>
                <p className="tnum font-display text-headline-md text-ink">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-app px-4 py-16 md:px-margin">
        <div className="text-center">
          <p className="text-label-sm uppercase tracking-widest text-accent">Core Capabilities</p>
          <h2 className="mt-2 font-display text-headline-lg text-ink">Engineered to sync to your physiology</h2>
        </div>
        <div className="mt-10 grid gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-card border border-ink/[0.05] bg-card p-6 shadow-card">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-sage-mist text-accent"><Icon size={20} /></span>
              <h3 className="mt-4 font-display text-headline-sm text-ink">{title}</h3>
              <p className="mt-1.5 text-body-sm text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-app px-4 py-16 md:px-margin">
        <div className="text-center">
          <p className="text-label-sm uppercase tracking-widest text-accent">How it Works</p>
          <h2 className="mt-2 font-display text-headline-lg text-ink">Three simple steps to clarity</h2>
        </div>
        <div className="mt-10 grid gap-gutter md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-card border border-ink/[0.05] bg-card p-6 shadow-card">
              <p className="font-display text-metric-xl text-primary/30">{s.n}</p>
              <h3 className="mt-1 font-display text-headline-sm text-ink">{s.title}</h3>
              <p className="mt-1.5 text-body-sm text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="mx-auto max-w-app px-4 pb-20 md:px-margin">
        <div className="rounded-card bg-primary-dark px-6 py-12 text-center text-on-primary md:py-16">
          <h2 className="font-display text-headline-lg">Start your journey today</h2>
          <p className="mx-auto mt-3 max-w-md text-body-md text-on-primary/80">
            Join VitalSync and turn your daily data into faster, smarter progress.
          </p>
          <div className="mt-7 flex justify-center">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-on-primary px-6 py-3 text-label-md text-primary-dark hover:bg-white">
              Create your free account <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/[0.06]">
        <div className="mx-auto flex max-w-app flex-col items-center justify-between gap-2 px-4 py-6 text-body-sm text-muted md:flex-row md:px-margin">
          <p>© 2026 VitalSync Health. All physiological data is encrypted and HIPAA-compliant.</p>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-ink">Log In</Link>
            <Link to="/register" className="hover:text-ink">Get Started</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
