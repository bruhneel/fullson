import { getStore, saveStore, isoDaysAgo } from './seed.js';
import { computeGoals } from './goals.js';
import { requireUser, userAfterDelay } from './storage.js';

const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
const mean = (arr, key) => (arr.length ? sum(arr, key) / arr.length : 0);
const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const between = (arr, lo, hi) => arr.filter((x) => x.date >= lo && x.date <= hi);
const fmtHM = (h) => `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;

function stats(user) {
  const data = getStore(user);
  const target = user.dailyTargets || {};
  const today = isoDaysAgo(0);
  const thisWeek = between(data.workouts, isoDaysAgo(6), today);
  const lastWeek = between(data.workouts, isoDaysAgo(13), isoDaysAgo(7));
  const sleep7 = between(data.sleep, isoDaysAgo(6), today);
  const waterDays = Array.from({ length: 7 }, (_, i) => sum(data.water.filter((w) => w.date === isoDaysAgo(i)), 'amountMl'));
  const waterHitDays = waterDays.filter((ml) => ml >= (target.waterMl || 2500)).length;

  // Sets per muscle group this week, from strength sessions' logged exercises.
  const muscleSets = {};
  thisWeek.filter((w) => Array.isArray(w.exercises)).forEach((w) => w.exercises.forEach((ex) => {
    const done = ex.sets.filter((s) => s.done).length;
    (ex.muscles || []).forEach((m) => { muscleSets[m] = (muscleSets[m] || 0) + done; });
  }));
  const topMuscle = Object.entries(muscleSets).sort((a, b) => b[1] - a[1])[0] || null;

  return {
    data,
    target,
    workoutsThisWeek: thisWeek.length,
    workoutsLastWeek: lastWeek.length,
    minutesThisWeek: sum(thisWeek, 'durationMin'),
    caloriesToday: sum(data.meals.filter((m) => m.date === today), 'calories'),
    mealsToday: data.meals.filter((m) => m.date === today).length,
    avgSleep7: round(mean(sleep7, 'durationH'), 1),
    sleepNights7: sleep7.length,
    avgQuality7: round(mean(sleep7, 'quality'), 1),
    avgWater7: round(mean(waterDays.map((amountMl) => ({ amountMl })), 'amountMl')),
    waterLoggedDays: waterDays.filter(Boolean).length,
    waterHitRate: Math.round((waterHitDays / 7) * 100),
    topMuscle,
  };
}

// Insight cards computed only from logged data. `empty: true` → the page shows a neutral state.
export function computeInsights(user) {
  const s = stats(user);
  const delta = s.workoutsThisWeek - s.workoutsLastWeek;
  const calTarget = s.target.calories || 0;
  return [
    {
      key: 'workouts', label: 'Weekly workouts',
      value: `${s.workoutsThisWeek}`, sub: `vs ${s.workoutsLastWeek} last week`, delta,
      empty: s.workoutsThisWeek === 0 && s.workoutsLastWeek === 0,
    },
    {
      key: 'energy', label: 'Daily energy balance',
      value: s.mealsToday ? `${s.caloriesToday.toLocaleString()} / ${calTarget.toLocaleString()} kcal` : '—',
      sub: s.mealsToday ? `${Math.max(0, calTarget - s.caloriesToday).toLocaleString()} kcal remaining today` : 'No meals logged today',
      empty: !s.mealsToday,
    },
    {
      key: 'muscle', label: 'Most-trained muscle (7d)',
      value: s.topMuscle ? s.topMuscle[0] : '—',
      sub: s.topMuscle ? `${s.topMuscle[1]} sets this week` : 'No strength sets logged this week',
      empty: !s.topMuscle,
    },
    {
      key: 'sleep', label: 'Avg sleep (7d)',
      value: s.sleepNights7 ? fmtHM(s.avgSleep7) : '—',
      sub: s.sleepNights7 ? `${s.sleepNights7} nights · quality ${s.avgQuality7}/5` : 'No sleep logged',
      empty: !s.sleepNights7,
    },
    {
      key: 'water', label: 'Water goal hit rate (7d)',
      value: s.waterLoggedDays ? `${s.waterHitRate}%` : '—',
      sub: s.waterLoggedDays ? `${(s.target.waterMl || 2500).toLocaleString()} ml target` : 'No water logged',
      empty: !s.waterLoggedDays,
    },
  ];
}

// ── Program recommendations ───────────────────────────────────────────────
const E = (name, sets, reps, muscles) => ({ name, sets, reps, muscles });
const PROGRAMS = {
  upperLower: {
    name: '4-Day Upper/Lower Split', goal: 'Hypertrophy & Progressive Overload', daysPerWeek: 4, equipment: 'Full gym', durationMin: 60,
    days: [
      { name: 'Upper A', muscles: ['Chest', 'Back'], exercises: [E('Barbell Bench Press', 4, '6-8', ['Chest', 'Triceps']), E('Pendlay Barbell Row', 4, '8', ['Upper Back']), E('Incline Dumbbell Press', 3, '10-12', ['Upper Chest']), E('Standing Overhead Press', 3, '8-10', ['Shoulders']), E('Triceps Rope Pushdown', 3, '12', ['Triceps'])] },
      { name: 'Lower A', muscles: ['Quads', 'Posterior Chain'], exercises: [E('Back Squat', 3, '5', ['Quads', 'Glutes']), E('Romanian Deadlift', 3, '8', ['Hamstrings']), E('Bulgarian Split Squat', 3, '10', ['Quads', 'Glutes']), E('Leg Curl', 3, '12', ['Hamstrings']), E('Standing Calf Raise', 4, '15', ['Calves'])] },
      { name: 'Upper B', muscles: ['Shoulders', 'Back'], exercises: [E('Standing Overhead Press', 4, '6', ['Shoulders']), E('Weighted Chin-ups', 3, '8', ['Lats', 'Biceps']), E('Cable Lateral Raises', 3, '12-15', ['Lateral Deltoids']), E('Seated Cable Row', 3, '10', ['Upper Back']), E('Dumbbell Curls', 3, '12', ['Biceps'])] },
      { name: 'Lower B', muscles: ['Hamstrings', 'Calves'], exercises: [E('Conventional Deadlift', 3, '4', ['Posterior Chain']), E('Leg Press', 3, '10', ['Quads']), E('Hamstring Curls', 3, '12', ['Hamstrings']), E('Walking Lunges', 3, '12', ['Glutes']), E('Seated Calf Raise', 4, '15', ['Calves'])] },
    ],
  },
  dumbbell3: {
    name: '3-Day Dumbbell Full Body', goal: 'Strength & Muscle', daysPerWeek: 3, equipment: 'Dumbbells only', durationMin: 45,
    days: [
      { name: 'Day A', muscles: ['Full body'], exercises: [E('Goblet Squat', 4, '10', ['Quads', 'Glutes']), E('Dumbbell Bench Press', 4, '8-10', ['Chest']), E('One-arm Dumbbell Row', 3, '10', ['Lats']), E('Dumbbell Romanian Deadlift', 3, '10', ['Hamstrings'])] },
      { name: 'Day B', muscles: ['Full body'], exercises: [E('Dumbbell Reverse Lunge', 3, '10', ['Quads', 'Glutes']), E('Dumbbell Shoulder Press', 4, '8', ['Shoulders']), E('Chest-supported Row', 3, '12', ['Upper Back']), E('Dumbbell Hip Thrust', 3, '12', ['Glutes'])] },
      { name: 'Day C', muscles: ['Full body'], exercises: [E('Dumbbell Front Squat', 4, '8', ['Quads']), E('Incline Dumbbell Press', 3, '10', ['Upper Chest']), E('Renegade Row', 3, '8', ['Back', 'Core']), E('Dumbbell Curl & Overhead Extension', 3, '12', ['Biceps', 'Triceps'])] },
    ],
  },
  beginner: {
    name: 'Beginner Full Body', goal: 'General fitness', daysPerWeek: 3, equipment: 'Full gym', durationMin: 40,
    days: [
      { name: 'Full Body A', muscles: ['Full body'], exercises: [E('Goblet Squat', 3, '10', ['Quads']), E('Machine Chest Press', 3, '10', ['Chest']), E('Lat Pulldown', 3, '10', ['Lats']), E('Plank', 3, '30s', ['Core'])] },
      { name: 'Full Body B', muscles: ['Full body'], exercises: [E('Leg Press', 3, '12', ['Quads']), E('Dumbbell Shoulder Press', 3, '10', ['Shoulders']), E('Seated Cable Row', 3, '12', ['Upper Back']), E('Glute Bridge', 3, '15', ['Glutes'])] },
      { name: 'Full Body C', muscles: ['Full body'], exercises: [E('Romanian Deadlift', 3, '10', ['Hamstrings']), E('Push-ups', 3, '10', ['Chest']), E('Assisted Pull-ups', 3, '8', ['Lats']), E('Dead Bug', 3, '10', ['Core'])] },
    ],
  },
};
const ORDER = ['upperLower', 'dumbbell3', 'beginner'];
let regen = 0;

function pickProgram(m) {
  if (/regenerate/.test(m)) { regen += 1; return PROGRAMS[ORDER[regen % ORDER.length]]; }
  if (/dumbbell|home|no gym/.test(m)) return PROGRAMS.dumbbell3;
  if (/beginner|new to|start(ing)? out/.test(m)) return PROGRAMS.beginner;
  if (/\b3\b|three/.test(m)) return PROGRAMS.dumbbell3;
  return PROGRAMS.upperLower;
}

// Mirrors the server Coach: product answers and a fixed refusal for unrelated questions.
const PRODUCT = 'VitalSync is a personal fitness and wellness tracker. You log strength workouts set by set from a library of more than 370 exercises (with saved routines and a rest timer), other sessions such as running, cycling, swimming, yoga or HIIT, plus meals, water, sleep and body weight. The dashboard shows your day at a glance, Goals tracks progress toward targets, Analytics shows trends, Profile lets you edit targets, download your data or delete your account, and I can answer questions about your logs, calculate daily calorie and macro targets, and build training programs you can save as routines. Everything is logged manually; there are no wearable or device integrations.';
const OFF_TOPIC = 'Sorry, I can only help with health, fitness, nutrition, sleep, hydration and your VitalSync data. Try asking about your workouts, meals, goals or how VitalSync works.';
const HEALTH = /\b(hi|hello|hey|thanks)\b|\b(thank you|split|program|routine|plan|goal|progress|target|track|sleep|rest|tired|recover|water|hydrat|drink|workout|train|exercise|gym|lift|squat|bench|run|cardio|walk|swim|cycl|yoga|hiit|muscle|strength|stretch|calor|kcal|protein|carb|fat|diet|meal|eat|food|nutri|weight|body|bmi|health|fit|wellness|energy|stress|week|summary|overall|how am i|suggest|next|streak|log)/;

function reply(user, message) {
  const s = stats(user);
  const m = message.toLowerCase();
  if (/(what|tell me about|explain).*(vital ?sync|this app)|^(vital ?sync|what can you do)/.test(m)) return { text: PRODUCT };
  if (!HEALTH.test(m)) return { text: OFF_TOPIC };
  const hasLogs = ['workouts', 'meals', 'water', 'sleep', 'weight'].some((key) => s.data[key].length);
  if (!hasLogs) return { text: 'You have no fitness logs yet. Log a workout, meal, water or sleep to get insights based on your data.' };
  const trendWord = (d) => (d > 0 ? `up from ${s.workoutsLastWeek}` : d < 0 ? `down from ${s.workoutsLastWeek}` : `level with last week`);

  if (/(split|program|routine|full body|dumbbell|plan for|build me|regenerate)/.test(m)) {
    const program = pickProgram(m);
    return {
      text: `You've logged ${s.workoutsThisWeek} workouts this week${s.topMuscle ? `, mostly hitting ${s.topMuscle[0].toLowerCase()}` : ''}. `
        + `Here's a ${program.daysPerWeek}-day ${program.name.toLowerCase()} using ${program.equipment.toLowerCase()} — save it to start any day from your Routines.`,
      program,
    };
  }
  if (/(goal|progress|target|on track)/.test(m)) {
    const goals = computeGoals(user);
    const done = goals.filter((g) => g.status === 'completed').length;
    const over = goals.filter((g) => g.status === 'overdue');
    const lead = goals.slice().sort((a, b) => b.progress - a.progress)[0];
    return { text: `You have ${goals.length} goals — ${done} completed${over.length ? `, ${over.length} overdue` : ''}. `
      + (lead ? `Your strongest is “${lead.title}” at ${lead.progressReal}%. ` : '')
      + (over.length ? `Consider re-scoping “${over[0].title}” — its deadline has passed.` : 'Keep the momentum going!') };
  }
  if (/(sleep|rest|tired|recovery)/.test(m)) {
    if (!s.sleepNights7) return { text: 'No sleep is logged this week yet. Log a night to review your recovery.' };
    return { text: `Over the last 7 nights you've averaged ${s.sleepNights7 ? fmtHM(s.avgSleep7) : 'no logged'} sleep at ${s.avgQuality7 || '—'}/5 quality. `
      + (s.avgSleep7 && s.avgSleep7 < (s.target.sleepHours || 8) ? `That's below your ${s.target.sleepHours || 8}h target — an earlier bedtime could help recovery.` : `You're at or above your ${s.target.sleepHours || 8}h target — nicely done.`) };
  }
  if (/(water|hydrat|drink)/.test(m)) {
    return { text: `You've hit your ${s.target.waterMl || 2500} ml water goal on ${s.waterHitRate}% of the last 7 days, averaging ${s.avgWater7} ml/day. `
      + (s.waterHitRate < 70 ? 'Try front-loading water earlier in the day to close the gap.' : 'Solid hydration consistency.') };
  }
  if (/(suggest|workout|train|exercise|next)/.test(m)) {
    if (!s.workoutsThisWeek) return { text: 'No workouts are logged this week yet. Log a session before I can assess your training load.' };
    const recent = new Set(between(s.data.workouts, isoDaysAgo(2), isoDaysAgo(0)).map((w) => w.type));
    const pick = recent.has('Strength') ? 'a Cardio or mobility session' : 'a Strength session';
    return { text: `You've logged ${s.workoutsThisWeek} workouts (${s.minutesThisWeek} min) this week. Based on your recent sessions, I'd suggest ${pick} next to balance your load — keep intensity moderate if sleep has been short.` };
  }
  if (/(week|summary|overall|how am i)/.test(m)) {
    return { text: `This week: ${s.workoutsThisWeek} workouts (${trendWord(s.workoutsThisWeek - s.workoutsLastWeek)}), ${s.minutesThisWeek} active minutes, `
      + `${s.sleepNights7 ? fmtHM(s.avgSleep7) : 'no'} average sleep, and ${s.waterHitRate}% water-goal days. `
      + (s.workoutsThisWeek >= s.workoutsLastWeek ? 'Trending in the right direction 💪' : 'A lighter week — a short session today would keep your streak alive.') };
  }
  return { text: `I can break down your week, build you a training split, suggest a workout, or check your sleep, hydration and goal progress. `
    + `Right now you're at ${s.workoutsThisWeek} workouts this week and ${s.sleepNights7 ? fmtHM(s.avgSleep7) : 'no logged'} average sleep — what would you like to dig into?` };
}

export async function chatMock({ message }) {
  const user = await userAfterDelay(700);
  const { text, program } = reply(user, message);
  const data = getStore(user);
  data.history.push({ role: 'user', content: message }, { role: 'assistant', content: text, program });
  saveStore(user, data);
  return { reply: text, program, insights: computeInsights(user) };
}

export async function getHistoryMock() {
  const user = requireUser();
  return { history: getStore(user).history, insights: computeInsights(user) };
}
