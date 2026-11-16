// Daily-target planner. Every number is computed here (never by the model) from the profile,
// the requested activity level / pace and what the user has actually logged.
const round = (n, step = 1) => Math.round(n / step) * step;

export const ACTIVITY = {
  sedentary: { label: 'Sedentary', factor: 1.2 },
  light: { label: 'Lightly active', factor: 1.375 },
  moderate: { label: 'Moderately active', factor: 1.55 },
  very: { label: 'Very active', factor: 1.725 },
};
export const PACE = {
  gentle: { label: 'Gentle', kgPerWeek: 0.25 },
  moderate: { label: 'Moderate', kgPerWeek: 0.5 },
  faster: { label: 'Faster', kgPerWeek: 0.75 },
};
const KCAL_PER_KG = 7700;
const FLOOR = { male: 1500, female: 1200, other: 1350 };

// Sessions/week over the last 30 days → activity level when the user doesn't say.
export function activityFromLogs(sessionsLast30) {
  const perWeek = (sessionsLast30 / 30) * 7;
  if (perWeek < 1) return 'sedentary';
  if (perWeek < 3) return 'light';
  if (perWeek < 5) return 'moderate';
  return 'very';
}

// Mifflin-St Jeor BMR.
export function bmr({ gender, weightKg, heightCm, age }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return gender === 'male' ? base + 5 : gender === 'female' ? base - 161 : base - 78;
}

export function computePlan(user, { activityLevel, pace, sessionsLast30 = 0, avgWaterMl = null, avgSleepH = null }) {
  const level = ACTIVITY[activityLevel] ? activityLevel : activityFromLogs(sessionsLast30);
  const paceKey = PACE[pace] ? pace : 'moderate';
  const goal = user.goal;
  const weightKg = user.weightKg;
  const basal = bmr(user);
  const tdee = basal * ACTIVITY[level].factor;

  let direction = 'maintain';
  let kgPerWeek = 0;
  if (goal === 'lose_weight') { direction = 'lose'; kgPerWeek = PACE[paceKey].kgPerWeek; }
  if (goal === 'build_muscle') { direction = 'gain'; kgPerWeek = Math.min(PACE[paceKey].kgPerWeek, 0.5); }

  let delta = (kgPerWeek * KCAL_PER_KG) / 7;
  // Safety: deficits capped at 20% of TDEE and never below the sex-specific floor.
  if (direction === 'lose') delta = Math.min(delta, tdee * 0.2);
  let calories = direction === 'lose' ? tdee - delta : direction === 'gain' ? tdee + delta : tdee;
  const floor = FLOOR[user.gender] || FLOOR.other;
  const floored = calories < floor;
  if (floored) calories = floor;
  // Ceilings match what PUT /users/me accepts (validators/users.js), so "Apply" can't be rejected.
  calories = Math.min(8000, round(calories, 10));

  // Macros: protein by body weight (higher in a deficit), fat 25–30 % of kcal, carbs fill the rest.
  const proteinPerKg = direction === 'lose' ? 2.0 : direction === 'gain' ? 1.8 : 1.6;
  const proteinG = round(weightKg * proteinPerKg, 5);
  const fatG = round((calories * (direction === 'lose' ? 0.25 : 0.3)) / 9, 5);
  const carbsG = Math.max(0, round((calories - proteinG * 4 - fatG * 9) / 4, 5));

  // Water: ~35 ml/kg plus ~400 ml per training day averaged over the week. Sleep: 7–9 h band.
  const trainingDaysPerWeek = Math.min(7, Math.round((sessionsLast30 / 30) * 7));
  const waterMl = Math.min(8000, round(weightKg * 35 + (trainingDaysPerWeek * 400) / 7, 50));
  const sleepHours = goal === 'build_muscle' ? 8 : 7.5;

  const weeklyChange = direction === 'maintain' ? 0 : Math.round(((calories - tdee) * 7) / KCAL_PER_KG * 100) / 100;
  const targetWeightKg = user.targetWeightKg ?? null;
  const weeksToTarget = targetWeightKg && weeklyChange
    ? Math.max(1, Math.round(Math.abs(targetWeightKg - weightKg) / Math.abs(weeklyChange)))
    : null;

  return {
    activityLevel: level,
    activityLabel: ACTIVITY[level].label,
    pace: direction === 'maintain' ? null : paceKey,
    direction,
    bmr: Math.round(basal),
    tdee: Math.round(tdee),
    calories,
    macros: { proteinG, carbsG, fatG },
    waterMl,
    sleepHours,
    weeklyChangeKg: weeklyChange,
    targetWeightKg,
    weeksToTarget,
    floored,
    current: { calories: user.dailyTargets?.calories ?? null, waterMl: user.dailyTargets?.waterMl ?? null, sleepHours: user.dailyTargets?.sleepHours ?? null },
    logged: { avgWaterMl, avgSleepH },
  };
}
