// Strength math shared by sessions + exercise history. Only completed working sets count:
// warm-ups never contribute to volume, PRs or e1RM.
export const isWorkingSet = (s) => s.done && s.type !== 'warmup' && s.weightKg != null && s.reps > 0;

// Epley estimated 1RM.
export const e1rm = (weightKg, reps) => Math.round(weightKg * (1 + reps / 30) * 10) / 10;

export const bestSetOf = (sets = []) =>
  sets.filter(isWorkingSet).reduce((best, s) => {
    const est = e1rm(s.weightKg, s.reps);
    return !best || est > best.e1rm ? { weightKg: s.weightKg, reps: s.reps, e1rm: est } : best;
  }, null);

export function sessionTotals(exercises = []) {
  let volumeKg = 0;
  let totalSets = 0;
  let totalReps = 0;
  for (const ex of exercises) {
    for (const s of ex.sets || []) {
      if (!isWorkingSet(s)) continue;
      volumeKg += s.weightKg * s.reps;
      totalSets += 1;
      totalReps += s.reps;
    }
  }
  return { volumeKg: Math.round(volumeKg), totalSets, totalReps };
}
