import { Link } from 'react-router-dom';
import DayCycle, { HeroFigure } from '../components/DayCycle.jsx';
import { useDemoLogin } from '../hooks/useDemoLogin.js';
import {
  Activity, ArrowRight, BarChart3, Bot, ChevronDown, ClipboardList, GlassWater, Moon, Sparkles, Target, Utensils,
} from 'lucide-react';

const CAPABILITIES = [
  { icon: ClipboardList, title: 'Smart Logging', desc: 'Log workouts, meals, sleep and hydration in seconds — no wearable required.' },
  { icon: Bot, title: 'AI Coach', desc: 'Daily calorie, protein and water targets worked out from what you log, applied in one tap.' },
  { icon: BarChart3, title: 'Analytics Dashboard', desc: 'See trends, targets and correlations across every biometric you track.' },
  { icon: Target, title: 'Goal Tracking', desc: 'Set measurable benchmarks and watch your progress toward each milestone.' },
];

const SCREENS = [
  { src: '/images/landing/dashboard.webp', title: 'Dashboard', desc: 'Today’s food, water, training and sleep at a glance' },
  { src: '/images/landing/analytics.webp', title: 'Analytics', desc: 'Trends across any range, filtered by goal' },
  { src: '/images/landing/ai-coach.webp', title: 'AI Coach', desc: 'Insights and answers from your own logs' },
];

const STATS = [
  { v: '5', k: 'habits in one place', d: 'Sleep, meals, water, training and weight' },
  { v: '0', k: 'wearables needed', d: 'Everything logs by hand in a few taps' },
  { v: '1', k: 'AI coach', d: 'Daily targets tuned to what you log' },
];

const FAQ = [
  { q: 'Do I need a wearable?', a: 'No. Everything is logged by hand in a few taps, so all you need is your phone or laptop.' },
  { q: 'Is VitalSync free?', a: 'Yes. Creating an account is free, and every tracker, the dashboard and the AI coach are included.' },
  { q: 'How does the AI coach work?', a: 'It reads the sleep, meals, water, workouts and goals you log, works out daily calorie, protein and water targets, and can apply them or add goals for you in one tap.' },
  { q: 'Can I plan my own workouts?', a: 'Yes. Build routines from the exercise library, run them live set by set, and log cardio sessions too.' },
  { q: 'Is my data private?', a: 'Your logs are private to your account and passwords are stored hashed. When you chat with the AI coach, your targets and a summary of your recent logs are sent to the Groq-hosted language model to write its reply.' },
];

function CtaButtons({ className = '' }) {
  const demo = useDemoLogin();
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-primary-dark px-6 py-3 text-label-md text-on-primary transition-colors hover:bg-primary">
        Get Started <ArrowRight size={16} />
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
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-canvas">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-ink/[0.04] bg-canvas/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-app items-center justify-between px-4 py-4 md:px-margin">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-on-primary"><Activity size={18} /></span>
            <span className="font-display text-headline-sm text-ink">VitalSync</span>
          </div>
          <nav className="hidden items-center gap-1 md:flex">
            <a href="#day" className="rounded-full px-4 py-2 text-label-md text-muted hover:text-ink">How it works</a>
            <a href="#features" className="rounded-full px-4 py-2 text-label-md text-muted hover:text-ink">Features</a>
            <a href="#faq" className="rounded-full px-4 py-2 text-label-md text-muted hover:text-ink">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="hidden rounded-full px-4 py-2 text-label-md text-ink hover:bg-sage-mist sm:inline-block">Log In</Link>
            <Link to="/register" className="rounded-full bg-primary-dark px-5 py-2.5 text-label-md text-on-primary hover:bg-primary">Get Started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-app px-4 pb-16 pt-10 text-center md:px-margin md:pt-16">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-3 py-1 text-label-sm text-accent">
          <Sparkles size={14} /> Fitness &amp; wellness tracking with an AI coach
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl font-display text-display text-ink md:text-[56px] md:leading-[60px]">
          Track smarter. <span className="text-primary">Train better.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-body-lg text-muted">
          Log sleep, meals, water and workouts, and see it all in one dashboard, with an AI coach
          that sets your daily targets.
        </p>
        <CtaButtons className="mt-7 justify-center" />
        <p className="mt-4 text-label-sm text-muted">Free to start · Works in any browser</p>

        {/* The day-cycle character says hi, standing on the preview card */}
        <HeroFigure className="mx-auto -mb-5 mt-8 h-40 w-52 md:h-48 md:w-60" />

        {/* Preview */}
        <div className="mx-auto max-w-4xl rounded-card border border-ink/[0.06] bg-card p-4 shadow-card">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: Moon, k: 'Sleep', v: '7h 42m' },
              { icon: Utensils, k: 'Calories', v: '1,840 kcal' },
              { icon: GlassWater, k: 'Water', v: '2.1 L' },
            ].map(({ icon: Icon, k, v }) => (
              <div key={k} className="rounded-card bg-sage-mist/60 p-5 text-left">
                <div className="mb-2 flex items-center gap-2 text-muted"><Icon size={16} className="text-accent" /><span className="text-label-sm">{k}</span></div>
                <p className="tnum font-display text-headline-md text-ink">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <DayCycle />

      {/* Real screens from the demo account */}
      <section id="screens" className="mx-auto max-w-app scroll-mt-20 px-4 py-16 md:px-margin">
        <div className="text-center">
          <p className="text-label-sm uppercase tracking-widest text-accent">See it in action</p>
          <h2 className="mt-2 font-display text-headline-lg text-ink">The real app, not a mock-up</h2>
          <p className="mx-auto mt-2 max-w-xl text-body-md text-muted">These are screens from the demo account. Click “Try the demo” to explore them yourself.</p>
        </div>
        <div className="mt-10 grid gap-gutter lg:grid-cols-2">
          {SCREENS.map(({ src, title, desc }, i) => (
            <figure key={src} className={i === 0 ? 'lg:col-span-2' : undefined}>
              <div className="overflow-hidden rounded-card border border-ink/[0.06] bg-card shadow-card">
                <img src={src} alt={`${title} screen`} width="1280" height="860" loading="lazy" className="h-auto w-full" />
              </div>
              <figcaption className="mt-3 text-center text-body-sm text-muted"><span className="text-label-md text-ink">{title}</span> · {desc}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Capabilities */}
      <section id="features" className="scroll-mt-20 mx-auto max-w-app px-4 py-16 md:px-margin">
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


      {/* Stats strip */}
      <section className="mx-auto max-w-app px-4 pb-16 md:px-margin">
        <div className="grid gap-px overflow-hidden rounded-card border border-ink/[0.06] bg-ink/[0.06] sm:grid-cols-3">
          {STATS.map(({ v, k, d }) => (
            <div key={k} className="bg-card p-6 text-center">
              <p className="tnum font-display text-metric-xl text-primary">{v}</p>
              <p className="mt-1 text-label-md text-ink">{k}</p>
              <p className="mt-1 text-body-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-20 md:px-margin">
        <div className="text-center">
          <p className="text-label-sm uppercase tracking-widest text-accent">FAQ</p>
          <h2 className="mt-2 font-display text-headline-lg text-ink">Questions, answered</h2>
        </div>
        <div className="mt-8 divide-y divide-ink/[0.06] rounded-card border border-ink/[0.06] bg-card shadow-card">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group px-6 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-label-md text-ink [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-body-md text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="mx-auto max-w-app px-4 pb-20 md:px-margin">
        <div className="rounded-card bg-primary-dark px-6 py-12 text-center text-on-primary md:py-16">
          <h2 className="font-display text-headline-lg">Still deciding? Try it free</h2>
          <p className="mx-auto mt-3 max-w-md text-body-md text-on-primary/80">
            Create an account and log your first glass of water today. No card, no wearable.
          </p>
          <div className="mt-7 flex justify-center">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-on-primary px-6 py-3 text-label-md text-primary-dark hover:bg-white">
              Create your free account <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/[0.06]">
        <div className="mx-auto grid max-w-app gap-8 px-4 py-10 md:grid-cols-4 md:px-margin">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-on-primary"><Activity size={16} /></span>
              <span className="font-display text-headline-sm text-ink">VitalSync</span>
            </div>
            <p className="mt-3 max-w-xs text-body-sm text-muted">Sleep, food, water and training in one place, with an AI coach that turns your logs into tomorrow’s plan.</p>
          </div>
          <nav aria-label="Product" className="text-body-sm">
            <p className="text-label-sm text-ink">Product</p>
            <ul className="mt-3 space-y-2 text-muted">
              <li><a href="#day" className="hover:text-ink">How it works</a></li>
              <li><a href="#features" className="hover:text-ink">Features</a></li>
              <li><a href="#faq" className="hover:text-ink">FAQ</a></li>
            </ul>
          </nav>
          <nav aria-label="Account" className="text-body-sm">
            <p className="text-label-sm text-ink">Account</p>
            <ul className="mt-3 space-y-2 text-muted">
              <li><Link to="/register" className="hover:text-ink">Create account</Link></li>
              <li><Link to="/login" className="hover:text-ink">Log In</Link></li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-ink/[0.06]">
          <p className="mx-auto max-w-app px-4 py-5 text-body-sm text-muted md:px-margin">
            © 2026 VitalSync Health. Your logs stay private to your account.
          </p>
        </div>
      </footer>
    </div>
  );
}
