import { useState } from 'react';
import { Bookmark, Check, ChevronDown, ChevronUp, Clock, Dumbbell, Sparkles } from 'lucide-react';
import { cn } from '../utils/cn.js';
import Button from './ui/Button.jsx';

// AI program recommendation rendered inside an assistant bubble.
export default function ProgramCard({ program, saved, saving, onSave, onRegenerate, disabled }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="mt-3 space-y-3 rounded-card bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Dumbbell size={20} className="text-accent" />
          <h3 className="font-display text-headline-sm text-ink">{program.name}</h3>
        </div>
        <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-label-xs text-accent">Tailored plan</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {[`Goal: ${program.goal}`, `${program.daysPerWeek} days / week`, program.equipment].map((t) => (
          <span key={t} className="rounded-full bg-sage-mist px-2.5 py-0.5 text-label-xs text-muted">{t}</span>
        ))}
        {program.durationMin && <span className="inline-flex items-center gap-1 text-label-xs text-muted"><Clock size={12} /> ~{program.durationMin} min / session</span>}
      </div>

      <div className="space-y-1.5">
        {program.days.map((d, i) => {
          const isOpen = open === i;
          return (
            <div key={d.name} className="rounded bg-sage-mist/70">
              <button type="button" onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left">
                <span className="flex items-center gap-2">
                  <span className={cn('h-2 w-2 rounded-full', isOpen ? 'bg-primary' : 'bg-sage')} />
                  <span className="text-label-md font-semibold text-ink">{d.name}</span>
                </span>
                <span className="flex items-center gap-1.5 text-label-xs text-muted">
                  {!isOpen && <span className="hidden sm:inline">{d.exercises.length} exercises · {d.exercises.slice(0, 2).map((e) => `${e.name} ${e.sets}×${e.reps}`).join(', ')}…</span>}
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>
              {isOpen && (
                <ul className="space-y-1 px-3 pb-3 pl-7">
                  {d.exercises.map((e) => (
                    <li key={e.name} className="flex items-center justify-between gap-3 text-body-sm">
                      <span className="text-ink">{e.name}</span>
                      <span className="tnum whitespace-nowrap text-label-xs text-muted">{e.sets} sets × {e.reps} reps</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" loading={saving} disabled={saved || disabled} onClick={onSave}>
          {saved ? <><Check size={14} /> Added ✓</> : <><Bookmark size={14} /> Save to My Programs</>}
        </Button>
        <Button size="sm" variant="secondary" disabled={disabled} onClick={onRegenerate}><Sparkles size={14} className="text-accent" /> Regenerate</Button>
      </div>
    </div>
  );
}
