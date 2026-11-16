import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Droplet, Flame, Moon, Target } from 'lucide-react';
import { updateProfile } from '../api/userApi.js';
import { goalsApi } from '../api/goalsApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { fmtWeight } from '../utils/workout.js';
import { localISO } from '../schemas/logSchemas.js';
import Button from './ui/Button.jsx';

const plusDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return localISO(d); }; // local day, not UTC
const msg = (e, f) => e?.response?.data?.message || e?.message || f;

// Coach-computed daily targets. "Apply" writes dailyTargets (+ targetWeightKg); "Add as goals"
// creates water / sleep / weight goals via the normal goals API.
export default function PlanCard({ plan, disabled }) {
  const { user, updateUser } = useAuth();
  const unit = user?.unitPreference || 'kg';
  const [applied, setApplied] = useState(false);
  const [goalsAdded, setGoalsAdded] = useState(false);
  const [busy, setBusy] = useState(null);

  const apply = async () => {
    setBusy('apply');
    try {
      const patch = { dailyTargets: { calories: plan.calories, waterMl: plan.waterMl, sleepHours: plan.sleepHours } };
      if (plan.targetWeightKg) patch.targetWeightKg = plan.targetWeightKg;
      const updated = await updateProfile(patch);
      updateUser(updated);
      setApplied(true);
      toast.success('Daily targets updated');
    } catch (e) {
      toast.error(msg(e, 'Could not update targets'));
    } finally {
      setBusy(null);
    }
  };

  const addGoals = async () => {
    setBusy('goals');
    const deadline = plusDays(84);
    const goals = [
      { type: 'water', title: `Drink ${plan.waterMl.toLocaleString()} ml a day`, targetValue: plan.waterMl, unit: 'ml', deadline },
      { type: 'sleep', title: `Sleep ${plan.sleepHours} h a night`, targetValue: plan.sleepHours, unit: 'h', deadline },
      ...(plan.targetWeightKg && plan.direction !== 'maintain'
        ? [{ type: 'weight', title: `Reach ${fmtWeight(plan.targetWeightKg, unit)}`, targetValue: plan.targetWeightKg, unit: 'kg', deadline: plusDays(Math.max(28, (plan.weeksToTarget || 12) * 7)) }]
        : []),
    ];
    try {
      await Promise.all(goals.map((g) => goalsApi.create(g)));
      setGoalsAdded(true);
      toast.success((t) => (
        <span>{goals.length} goals added. <Link to="/goals" onClick={() => toast.dismiss(t.id)} className="font-semibold text-accent underline">View</Link></span>
      ));
    } catch (e) {
      toast.error(msg(e, 'Could not add goals'));
    } finally {
      setBusy(null);
    }
  };

  const Tile = ({ icon: Icon, label, value, sub }) => (
    <div className="rounded bg-sage-mist/70 p-3">
      <p className="flex items-center gap-1.5 text-label-xs uppercase tracking-wide text-muted"><Icon size={12} className="text-accent" /> {label}</p>
      <p className="tnum mt-1 font-display text-headline-sm text-ink">{value}</p>
      {sub && <p className="text-label-xs text-muted">{sub}</p>}
    </div>
  );

  return (
    <div className="mt-3 space-y-3 rounded-card bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-headline-sm text-ink">Your daily targets</h3>
        <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-label-xs text-accent">{plan.activityLabel}{plan.direction !== 'maintain' ? ` · ${plan.direction} ${Math.abs(plan.weeklyChangeKg)} kg/wk` : ' · maintain'}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile icon={Flame} label="Calories" value={`${plan.calories.toLocaleString()} kcal`} sub={`TDEE ${plan.tdee.toLocaleString()}${plan.current.calories ? ` · now ${plan.current.calories.toLocaleString()}` : ''}`} />
        <Tile icon={Target} label="Macros" value={`${plan.macros.proteinG}P / ${plan.macros.carbsG}C / ${plan.macros.fatG}F`} sub="grams per day" />
        <Tile icon={Droplet} label="Water" value={`${plan.waterMl.toLocaleString()} ml`} sub={plan.logged.avgWaterMl ? `logging ~${plan.logged.avgWaterMl.toLocaleString()} ml` : 'per day'} />
        <Tile icon={Moon} label="Sleep" value={`${plan.sleepHours} h`} sub={plan.logged.avgSleepH ? `logging ~${plan.logged.avgSleepH} h` : 'per night'} />
      </div>
      {plan.floored && <p className="text-label-xs text-muted">Calories were raised to a safe minimum for your profile — a bigger deficit isn’t recommended.</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" loading={busy === 'apply'} disabled={applied || disabled} onClick={apply}>
          {applied ? <><Check size={14} /> Targets applied</> : 'Apply as my daily targets'}
        </Button>
        <Button size="sm" variant="secondary" loading={busy === 'goals'} disabled={goalsAdded || disabled} onClick={addGoals}>
          {goalsAdded ? <><Check size={14} /> Goals added</> : <><Target size={14} /> Add as goals</>}
        </Button>
      </div>
    </div>
  );
}
