import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Droplet, Dumbbell, Flame, Moon, Plus, Scale, Target, Timer, X } from 'lucide-react';
import { goalsApi } from '../api/goalsApi.js';
import { goalSchema, goalCreateSchema, GOAL_TYPES, todayISO } from '../schemas/logSchemas.js';
import { useCrud } from '../hooks/useCrud.js';
import { fmtDate } from '../utils/format.js';
import { cn } from '../utils/cn.js';
import PageHeader from '../components/PageHeader.jsx';
import RowActions from '../components/RowActions.jsx';
import {
  Button, Card, ConfirmDialog, EmptyState, Input, KpiCard, Loader, Modal, PillTabs, Select,
} from '../components/ui/index.js';

const TYPE_ICON = {
  weight: Scale, workout_minutes: Timer, workout_sessions: Dumbbell,
  calories: Flame, water: Droplet, sleep: Moon, custom: Target,
};
const TYPE_LABEL = Object.fromEntries(GOAL_TYPES.map((t) => [t.value, t.label]));
const UNIT_FOR = Object.fromEntries(GOAL_TYPES.map((t) => [t.value, t.unit]));
const STATUS = {
  in_progress: { label: 'In Progress', cls: 'bg-sage-mist text-accent' },
  completed: { label: 'Completed', cls: 'bg-primary/10 text-primary' },
  overdue: { label: 'Overdue', cls: 'bg-danger/10 text-danger' },
};
const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
];
const BLANK = { type: '', title: '', targetValue: '', unit: '', current: '', deadline: '' };

export default function Goals() {
  const { items, loading, error, saving, create, update, remove } = useCrud(goalsApi);
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const editingRef = useRef(false);

  const { register: field, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
    defaultValues: BLANK,
    resolver: (values, ctx, opts) => zodResolver(editingRef.current ? goalSchema : goalCreateSchema)(values, ctx, opts),
  });
  const type = watch('type');

  const openAdd = () => { editingRef.current = false; setEditing(null); reset(BLANK); setOpen(true); };
  const openEdit = (g) => {
    editingRef.current = true;
    setEditing(g);
    reset({ type: g.type, title: g.title, targetValue: g.targetValue, unit: g.unit, current: g.current ?? '', deadline: g.deadline });
    setOpen(true);
  };
  const onTypeChange = (e) => {
    const v = e.target.value;
    setValue('type', v, { shouldValidate: true });
    if (v !== 'custom') setValue('unit', UNIT_FOR[v], { shouldValidate: true });
  };
  const onSubmit = async (v) => {
    const payload = { ...v };
    if (v.type !== 'custom') delete payload.current;
    const ok = editing ? await update(editing.id, payload) : await create(payload);
    if (ok) setOpen(false);
  };

  const active = items.filter((g) => g.status === 'in_progress').length;
  const completed = items.filter((g) => g.status === 'completed').length;
  const rate = items.length ? Math.round((completed / items.length) * 100) : 0;
  const shown = filter === 'all' ? items : items.filter((g) => g.status === filter);

  return (
    <div className="space-y-gutter">
      <PageHeader
        title="Goals"
        subtitle="Set measurable wellness benchmarks and track them to completion."
        action={<Button onClick={openAdd}><Plus size={16} /> New goal</Button>}
      />

      {loading ? (
        <Loader block label="Loading goals…" />
      ) : error ? (
        <Card className="text-center"><p className="text-danger">Could not load goals.</p></Card>
      ) : (
        <>
          <div className="grid gap-gutter sm:grid-cols-3">
            <KpiCard label="Active" value={active} />
            <KpiCard label="Completed" value={completed} />
            <KpiCard label="Completion rate" value={rate} unit="%" progress={rate} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <PillTabs size="sm" value={filter} onChange={setFilter} tabs={FILTERS} />
            <span className="text-label-sm text-muted">{shown.length} of {items.length}</span>
          </div>

          {shown.length === 0 ? (
            <Card>
              <EmptyState icon={Target} title={filter === 'all' ? 'No goals yet' : 'Nothing here'} description={filter === 'all' ? 'Create your first goal to start tracking progress.' : 'No goals match this filter.'} action={filter === 'all' && <Button size="sm" onClick={openAdd}>New goal</Button>} />
            </Card>
          ) : (
            <div className="grid gap-gutter lg:grid-cols-2">
              {shown.map((g) => {
                const Icon = TYPE_ICON[g.type] || Target;
                const st = STATUS[g.status];
                return (
                  <Card key={g.id} className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-sage-mist text-accent"><Icon size={18} /></span>
                        <div>
                          <p className="text-label-md font-semibold text-ink">{g.title}</p>
                          <p className="text-label-xs text-muted">{TYPE_LABEL[g.type]}</p>
                        </div>
                      </div>
                      <span className={cn('rounded-full px-2.5 py-1 text-label-xs font-semibold', st.cls)}>{st.label}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-label-sm">
                        <span className="tnum text-ink">{g.current}{g.unit && ` ${g.unit}`} <span className="text-muted">/ {g.targetValue}{g.unit && ` ${g.unit}`}</span></span>
                        <span className={cn('tnum font-semibold', g.progressReal >= 100 ? 'text-primary' : 'text-accent')}>{g.progressReal}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sage-mist">
                        <div className={cn('h-full rounded-full', g.status === 'overdue' ? 'bg-danger' : 'bg-primary')} style={{ width: `${g.progress}%` }} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-label-sm text-muted">Due {fmtDate(g.deadline, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      <RowActions onEdit={() => openEdit(g)} onDelete={() => setConfirm(g)} />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit goal' : 'Create goal'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleSubmit(onSubmit)}>{editing ? 'Save goal' : 'Save goal'}</Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Select label="Goal category" placeholder="Select a type" options={GOAL_TYPES.map((t) => ({ value: t.value, label: t.label }))} error={errors.type?.message} value={type} onChange={onTypeChange} />
          <Input label="Goal title" placeholder="Run 100 km in October" error={errors.title?.message} {...field('title')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Target value" type="number" step="any" placeholder="100" error={errors.targetValue?.message} {...field('targetValue')} />
            <Input label="Unit" placeholder="km" error={errors.unit?.message} {...field('unit')} />
          </div>
          {type === 'custom' && (
            <Input label="Current value" type="number" step="any" placeholder="0" helper="Custom goals track a manual current value." error={errors.current?.message} {...field('current')} />
          )}
          <Input label="Target deadline" type="date" min={editing ? undefined : todayISO()} error={errors.deadline?.message} {...field('deadline')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(null)}
        loading={saving}
        title="Delete goal?"
        message={confirm ? `“${confirm.title}” will be permanently removed.` : ''}
        onConfirm={async () => { if (await remove(confirm.id)) setConfirm(null); }}
      />
    </div>
  );
}
