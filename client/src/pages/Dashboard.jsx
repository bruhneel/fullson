import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { ChevronRight, Droplet, Dumbbell, Flame, Scale } from 'lucide-react';
import { getDashboard } from '../api/dashboardApi.js';
import { waterApi } from '../api/waterApi.js';
import { todayISO } from '../schemas/logSchemas.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../hooks/useAuth.js';
import { Button, Card, EmptyState, Loader } from '../components/ui/index.js';
import BodyFigure from '../components/BodyFigure.jsx';
import GetStarted from '../components/GetStarted.jsx';
import { useStreakMilestone } from '../hooks/useStreakMilestone.js';
import WaterRing from '../components/WaterRing.jsx';
import { QUICK_WATER } from '../utils/options.js';
import { CHART, axisTick, describeSeries, tooltipStyle } from '../utils/chart.js';

// Quick-add hydration: optimistic ring update, no navigation. `onLogged` refreshes the rest of the
// dashboard (body overview %, Health Stats tile) once the entry is saved.
function HydrationCard({ value, goal, onLogged }) {
  const [ml, setMl] = useState(value);
  const [busy, setBusy] = useState(false);
  useEffect(() => setMl(value), [value]);
  const add = async (amount) => {
    setBusy(true);
    setMl((v) => v + amount);
    try {
      await waterApi.create({ date: todayISO(), amountMl: amount });
      toast.success(`+${amount} ml logged`);
      onLogged();
    } catch (e) {
      setMl((v) => v - amount);
      toast.error(e?.response?.data?.message || e.message || 'Could not log water');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Hydration" action={<CardLink to="/log/water">View history</CardLink>}>
      <WaterRing value={ml} target={goal} size="sm" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {QUICK_WATER.map((q) => (
          <Button key={q} size="sm" disabled={busy} onClick={() => add(q)}>+{q}</Button>
        ))}
      </div>
    </Card>
  );
}

function CardLink({ to, children }) {
  return (
    <Link to={to} className="flex items-center gap-1 text-label-sm text-accent hover:underline">
      {children} <ChevronRight size={14} />
    </Link>
  );
}

function StatTile({ to, icon: Icon, label, value, unit }) {
  const inner = (
    <div className="rounded-card bg-sage-mist/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-muted">
        <Icon size={16} className="text-accent" />
        <span className="text-label-sm">{label}</span>
      </div>
      <p className="tnum font-display text-headline-sm text-ink">
        {value}
        {unit && <span className="ml-1 text-body-sm text-muted">{unit}</span>}
      </p>
    </div>
  );
  return to ? (
    <Link to={to} className="block transition-transform hover:-translate-y-0.5">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, refetch, refresh } = useFetch(getDashboard, []);
  const firstName = user?.name?.split(' ')[0] || 'there';
  useStreakMilestone(user?.id, data?.streak);

  // Only the first load blanks the page; background refetches keep the current data on screen.
  if (loading && !data) return <Loader block label="Loading your dashboard…" />;
  if (error && !data) {
    return (
      <Card className="mx-auto mt-10 max-w-md text-center">
        <p className="mb-3 text-body-md text-danger">Couldn’t load your dashboard.</p>
        <Button onClick={refetch}>Retry</Button>
      </Card>
    );
  }

  const { nutrition, healthStats, activity, progress, badges, upcoming, week, streak } = data;

  return (
    <div className="space-y-gutter">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-headline-lg text-ink">Welcome back, {firstName}!</h1>
          <p className="text-body-md text-muted">Today’s health overview</p>
        </div>
        {streak > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1.5 text-label-md text-amber-700 dark:text-amber-300" title="Consecutive days with something logged">
            <Flame size={16} /> <span><span className="tnum">{streak}</span>-day streak</span>
          </span>
        )}
      </header>

      <GetStarted userId={user?.id || user?._id} data={data} />

      <div className="grid gap-gutter lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-gutter">
          <Card title="Nutrition Balance" action={<CardLink to="/log/nutrition">Today</CardLink>}>
            <div className="flex items-end justify-between">
              <div>
                <p className="tnum font-display text-metric-xl text-ink">
                  {nutrition.consumed.toLocaleString()}
                </p>
                <p className="text-body-sm text-muted">kcal consumed</p>
              </div>
              <span className="rounded-full bg-sage-soft px-3 py-1 text-label-sm text-accent">
                {nutrition.remaining} left
              </span>
            </div>
            {nutrition.bars.every((d) => !d.value) ? (
              <EmptyState title="No meals logged" description="Log a meal to see your nutrition history." />
            ) : <>
            <p className="sr-only">{describeSeries('Calories per day, last 14 days', nutrition.bars, { unit: 'kcal' })}</p>
            <div className="mt-4 h-24" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nutrition.bars} barCategoryGap={3}>
                  <Tooltip cursor={{ fill: 'transparent' }} contentStyle={tooltipStyle} />
                  <Bar dataKey="value" fill={CHART.blue} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            </>}
          </Card>

          <Card title="Health Stats" action={<span className="text-label-sm text-muted">Today</span>}>
            <div className="grid grid-cols-3 gap-3">
              <StatTile to="/log/water" icon={Droplet} label="Water" value={healthStats.water.value} unit={healthStats.water.unit} />
              <StatTile to="/log/workouts" icon={Dumbbell} label="Burned" value={healthStats.caloriesBurned.value} unit={healthStats.caloriesBurned.unit} />
              <StatTile to="/body" icon={Scale} label="Weight" value={healthStats.weight.value} unit={healthStats.weight.unit} />
            </div>
          </Card>

          <HydrationCard value={healthStats.water.value} goal={healthStats.water.goal} onLogged={refresh} />

        </div>

        {/* Center: body figure + progress */}
        <div className="space-y-gutter">
          <Card title="Body Overview">
            <BodyFigure metrics={badges} sleepGoalH={user?.dailyTargets?.sleepHours ?? 8} />
          </Card>

          <Card title="Your last 7 days">
            <dl className="grid grid-cols-2 gap-3">
              {[
                ['Workouts', week.workouts],
                ['Avg sleep', week.avgSleepH == null ? '—' : `${week.avgSleepH}h`],
                ['Water goal hit', `${week.waterDaysHit}/7 days`],
                ['Avg calories', week.avgCalories == null ? '—' : `${week.avgCalories.toLocaleString()} kcal`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-card bg-sage-mist/60 p-3">
                  <dt className="text-label-sm text-muted">{k}</dt>
                  <dd className="tnum mt-0.5 font-display text-headline-sm text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card title="Progress Statistics" action={<CardLink to="/goals">Goals</CardLink>}>
            <div className="flex items-center gap-4">
              <p className="tnum font-display text-metric-xl text-primary">{progress.percent}%</p>
              <p className="text-body-sm text-muted">{progress.total ? 'of your goals completed' : 'No goals yet'}</p>
            </div>
            <div className="mt-4 flex gap-2">
              {Array.from({ length: 7 }, (_, i) => (
                <span
                  key={i}
                  className={`h-3 w-3 rounded-full ${
                    i < Math.round((progress.percent / 100) * 7) ? 'bg-primary' : 'bg-sage-mist'
                  }`}
                />
              ))}
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-gutter">
          <Card title="Today’s Activity" action={<span className="text-label-sm text-muted">This week</span>}>
            {activity.every((d) => !d.value) ? (
              <EmptyState title="No workouts logged" description="Log a workout to see your activity." />
            ) : <>
            <p className="sr-only">{describeSeries('Active minutes per day, this week', activity, { unit: 'min' })}</p>
            <div className="h-40" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activity} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="act" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART.blue} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={CHART.blue} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} min`, 'Active']} />
                  <Area type="monotone" dataKey="value" stroke={CHART.blue} strokeWidth={2.5} fill="url(#act)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            </>}
          </Card>

          <Card
            title="Upcoming Workouts"
            action={<CardLink to="/log/workouts">View all</CardLink>}
          >
            {upcoming.length === 0 ? (
              <EmptyState title="No upcoming workouts" description="Create a routine to plan your training." />
            ) : <ul className="divide-y divide-ink/[0.06]">
              {upcoming.map((w) => (
                <li key={w.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-sage-mist text-accent">
                      <Dumbbell size={16} />
                    </span>
                    <div>
                      <p className="text-label-md text-ink">{w.name}</p>
                      <p className="text-body-sm text-muted">{w.when}</p>
                    </div>
                  </div>
                  <span className="tnum text-body-sm text-muted">{w.time}</span>
                </li>
              ))}
            </ul>}
          </Card>
        </div>
      </div>
    </div>
  );
}
