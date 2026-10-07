import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Plus, Utensils, X } from 'lucide-react';
import { mealApi } from '../api/mealApi.js';
import { mealSchema, MEAL_TYPES, todayISO } from '../schemas/logSchemas.js';
import { useCrud } from '../hooks/useCrud.js';
import { useAuth } from '../hooks/useAuth.js';
import { fmtDate } from '../utils/format.js';
import { describeParts, tooltipStyle } from '../utils/chart.js';
import PageHeader from '../components/PageHeader.jsx';
import RowActions from '../components/RowActions.jsx';
import {
  Button, Card, ChartCard, ChoicePills, ConfirmDialog, EmptyState, Input, KpiCard, Loader,
} from '../components/ui/index.js';

// Macro targets are fixed defaults; the calorie target comes from the user's daily targets.
const MACRO_TARGETS = { proteinG: 150, carbsG: 245, fatG: 65 };
const MACRO_COLORS = { Protein: '#2F5D3A', Carbs: '#8FB39A', Fat: '#C0392B' };
const mealOptions = MEAL_TYPES.map((t) => ({ value: t, label: t }));
const BLANK = { date: todayISO(), type: '', name: '', calories: '', proteinG: '', carbsG: '', fatG: '' };

export default function Meals() {
  const { user } = useAuth();
  const calorieTarget = user?.dailyTargets?.calories || 2150;
  const { items, loading, error, saving, create, update, remove } = useCrud(mealApi);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const {
    register: field, handleSubmit, reset, watch, setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(mealSchema), defaultValues: BLANK });

  const startAdd = () => { setEditing(null); reset(BLANK); };
  const startEdit = (it) => {
    setEditing(it);
    reset({ ...BLANK, ...it });
    document.getElementById('meal-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const onSubmit = async (v) => {
    const ok = editing ? await update(editing.id, v) : await create(v);
    if (ok) startAdd();
  };

  const today = items.filter((m) => m.date === todayISO());
  const totals = today.reduce(
    (a, m) => ({ calories: a.calories + m.calories, proteinG: a.proteinG + m.proteinG, carbsG: a.carbsG + m.carbsG, fatG: a.fatG + m.fatG }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
  const macros = [
    { name: 'Protein', value: totals.proteinG },
    { name: 'Carbs', value: totals.carbsG },
    { name: 'Fat', value: totals.fatG },
  ];
  const hasMacros = macros.some((m) => m.value > 0);
  const groups = MEAL_TYPES.map((t) => ({ type: t, meals: today.filter((m) => m.type === t) })).filter((g) => g.meals.length);
  const pct = (v, t) => Math.round((v / t) * 100);

  return (
    <div className="space-y-gutter">
      <PageHeader title="Nutrition" subtitle="Log meals and balance your macros against your daily targets." />

      {loading ? (
        <Loader block label="Loading meals…" />
      ) : error ? (
        <Card className="text-center"><p className="text-danger">Could not load meals.</p></Card>
      ) : (
        <>
          <div className="grid gap-gutter sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Calories" value={totals.calories.toLocaleString()} unit={`/ ${calorieTarget}`} progress={pct(totals.calories, calorieTarget)} />
            <KpiCard label="Protein" value={totals.proteinG} unit={`/ ${MACRO_TARGETS.proteinG} g`} progress={pct(totals.proteinG, MACRO_TARGETS.proteinG)} />
            <KpiCard label="Carbs" value={totals.carbsG} unit={`/ ${MACRO_TARGETS.carbsG} g`} progress={pct(totals.carbsG, MACRO_TARGETS.carbsG)} />
            <KpiCard label="Fat" value={totals.fatG} unit={`/ ${MACRO_TARGETS.fatG} g`} progress={pct(totals.fatG, MACRO_TARGETS.fatG)} />
          </div>

          <div className="grid gap-gutter lg:grid-cols-2">
            {/* Log form + macro donut */}
            <div className="space-y-gutter">
              <Card id="meal-form" title={editing ? 'Edit meal' : 'Log a meal'} action={
                editing && <button type="button" onClick={startAdd} className="inline-flex items-center gap-1 text-label-sm text-muted hover:text-ink"><X size={14} /> Cancel</button>
              }>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  <ChoicePills
                    label="Meal type"
                    options={mealOptions}
                    value={watch('type')}
                    onChange={(v) => setValue('type', v, { shouldValidate: true })}
                    error={errors.type?.message}
                  />
                  <Input label="Food name" placeholder="Grilled chicken bowl" error={errors.name?.message} {...field('name')} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Calories" type="number" error={errors.calories?.message} {...field('calories')} />
                    <Input label="Date" type="date" max={todayISO()} error={errors.date?.message} {...field('date')} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Input label="Protein (g)" type="number" error={errors.proteinG?.message} {...field('proteinG')} />
                    <Input label="Carbs (g)" type="number" error={errors.carbsG?.message} {...field('carbsG')} />
                    <Input label="Fat (g)" type="number" error={errors.fatG?.message} {...field('fatG')} />
                  </div>
                  <Button type="submit" loading={saving} className="w-full">
                    <Plus size={16} /> {editing ? 'Save changes' : 'Add meal'}
                  </Button>
                </form>
              </Card>

              <ChartCard title="Macro split" empty={!hasMacros} emptyText="Log a meal to see today’s macro split." summary={describeParts('Today’s macros', macros, 'g')}>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={macros} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                        {macros.map((m) => <Cell key={m.name} fill={MACRO_COLORS[m.name]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} g`, '']} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>

            {/* Today's meals grouped by type */}
            <Card title="Today’s meals" action={<span className="text-label-sm text-muted">{fmtDate(todayISO())} · {totals.calories.toLocaleString()} kcal</span>}>
              {groups.length === 0 ? (
                <EmptyState icon={Utensils} title="No meals logged today" description="Add a meal from the form to start tracking." />
              ) : (
                <div className="space-y-5">
                  {groups.map((g) => (
                    <div key={g.type}>
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-label-md font-semibold text-ink">{g.type}</h4>
                        <span className="text-label-sm text-muted">{g.meals.reduce((a, m) => a + m.calories, 0)} kcal</span>
                      </div>
                      <ul className="divide-y divide-ink/[0.06]">
                        {g.meals.map((m) => (
                          <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-label-md text-ink">{m.name}</p>
                              <p className="text-label-xs text-muted">P {m.proteinG}g · C {m.carbsG}g · F {m.fatG}g</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="tnum text-body-sm text-muted">{m.calories} kcal</span>
                              <RowActions onEdit={() => startEdit(m)} onDelete={() => setConfirm(m)} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete meal?"
        message={confirm ? `“${confirm.name}” will be permanently removed.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </div>
  );
}
