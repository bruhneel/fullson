import { getStore, isoDaysAgo } from './seed.js';
import { computeGoals } from './goals.js';
import { USER_KEY } from '../api/client.js';

const delay = (ms = 700) => new Promise((r) => setTimeout(r, ms));

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
const mean = (arr, key) => (arr.length ? sum(arr, key) / arr.length : 0);
const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const between = (arr, lo, hi) => arr.filter((x) => x.date >= lo && x.date <= hi);
const fmtHM = (h) => `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;

// Per-session chat history, kept in module memory so it survives navigation (resets on reload).
const histories = new Map();
function history(userId) {
  if (!histories.has(userId)) histories.set(userId, []);
  return histories.get(userId);
}

function stats(user) {
  const data = getStore(user);
  const target = user.dailyTargets || {};
  const thisWeek = between(data.workouts, isoDaysAgo(6), isoDaysAgo(0));
  const lastWeek = between(data.workouts, isoDaysAgo(13), isoDaysAgo(7));
  const sleep7 = between(data.sleep, isoDaysAgo(6), isoDaysAgo(0));
  const waterHitDays = Array.from({ length: 7 }, (_, i) => {
    const iso = isoDaysAgo(i);
    return sum(data.water.filter((w) => w.date === iso), 'amountMl') >= (target.waterMl || 2500);
  }).filter(Boolean).length;
  return {
    data,
    target,
    workoutsThisWeek: thisWeek.length,
    workoutsLastWeek: lastWeek.length,
    minutesThisWeek: sum(thisWeek, 'durationMin'),
    avgSleep7: round(mean(sleep7, 'durationH'), 1),
    avgQuality7: round(mean(sleep7, 'quality'), 1),
    avgWater7: round(mean(Array.from({ length: 7 }, (_, i) => ({ amountMl: sum(data.water.filter((w) => w.date === isoDaysAgo(i)), 'amountMl') })), 'amountMl')),
    waterHitRate: Math.round((waterHitDays / 7) * 100),
  };
}

export function computeInsights(user) {
  const s = stats(user);
  const delta = s.workoutsThisWeek - s.workoutsLastWeek;
  return [
    {
      key: 'workouts',
      label: 'Weekly workouts',
      value: `${s.workoutsThisWeek}`,
      sub: `vs ${s.workoutsLastWeek} last week`,
      delta,
    },
    {
      key: 'sleep',
      label: 'Avg sleep (7d)',
      value: s.avgSleep7 ? fmtHM(s.avgSleep7) : '—',
      sub: `quality ${s.avgQuality7 || '—'}/5`,
      delta: 0,
    },
    {
      key: 'water',
      label: 'Water goal hit rate',
      value: `${s.waterHitRate}%`,
      sub: `${s.target.waterMl || 2500} ml target`,
      delta: 0,
    },
  ];
}

function reply(user, message) {
  const s = stats(user);
  const m = message.toLowerCase();
  const trendWord = (d) => (d > 0 ? `up from ${s.workoutsLastWeek}` : d < 0 ? `down from ${s.workoutsLastWeek}` : `level with last week`);

  if (/(goal|progress|target|on track)/.test(m)) {
    const goals = computeGoals(user);
    const done = goals.filter((g) => g.status === 'completed').length;
    const over = goals.filter((g) => g.status === 'overdue');
    const lead = goals.slice().sort((a, b) => b.progress - a.progress)[0];
    return `You have ${goals.length} goals — ${done} completed${over.length ? `, ${over.length} overdue` : ''}. `
      + (lead ? `Your strongest is “${lead.title}” at ${lead.progressReal}%. ` : '')
      + (over.length ? `Consider re-scoping “${over[0].title}” — its deadline has passed.` : 'Keep the momentum going!');
  }
  if (/(sleep|rest|tired|recovery)/.test(m)) {
    return `Over the last 7 nights you've averaged ${s.avgSleep7 ? fmtHM(s.avgSleep7) : 'no logged'} sleep at ${s.avgQuality7 || '—'}/5 quality. `
      + (s.avgSleep7 && s.avgSleep7 < (s.target.sleepHours || 8) ? `That's below your ${s.target.sleepHours || 8}h target — an earlier bedtime could help recovery.` : `You're at or above your ${s.target.sleepHours || 8}h target — nicely done.`);
  }
  if (/(water|hydrat|drink)/.test(m)) {
    return `You've hit your ${s.target.waterMl || 2500} ml water goal on ${s.waterHitRate}% of the last 7 days, averaging ${s.avgWater7} ml/day. `
      + (s.waterHitRate < 70 ? 'Try front-loading water earlier in the day to close the gap.' : 'Solid hydration consistency.');
  }
  if (/(suggest|workout|train|exercise|next)/.test(m)) {
    const recent = new Set(between(s.data.workouts, isoDaysAgo(2), isoDaysAgo(0)).map((w) => w.type));
    const pick = recent.has('Strength') ? 'a Cardio or mobility session' : 'a Strength session';
    return `You've logged ${s.workoutsThisWeek} workouts (${s.minutesThisWeek} min) this week. Based on your recent sessions, I'd suggest ${pick} next to balance your load — keep intensity moderate if sleep has been short.`;
  }
  if (/(week|summary|overall|how am i)/.test(m)) {
    return `This week: ${s.workoutsThisWeek} workouts (${trendWord(s.workoutsThisWeek - s.workoutsLastWeek)}), ${s.minutesThisWeek} active minutes, `
      + `${s.avgSleep7 ? fmtHM(s.avgSleep7) : 'no'} average sleep, and ${s.waterHitRate}% water-goal days. `
      + (s.workoutsThisWeek >= s.workoutsLastWeek ? 'Trending in the right direction 💪' : 'A lighter week — a short session today would keep your streak alive.');
  }
  return `I can break down your week, suggest a workout, or check your sleep, hydration and goal progress. `
    + `Right now you're at ${s.workoutsThisWeek} workouts this week and ${s.avgSleep7 ? fmtHM(s.avgSleep7) : 'no logged'} average sleep — what would you like to dig into?`;
}

export async function chatMock({ message }) {
  await delay();
  const user = currentUser();
  if (!user) throw new Error('Not signed in.');
  const text = reply(user, message);
  const h = history(user.id);
  h.push({ role: 'user', content: message }, { role: 'assistant', content: text });
  return { reply: text, insights: computeInsights(user) };
}

export async function getHistoryMock() {
  const user = currentUser();
  if (!user) return { history: [], insights: [] };
  return { history: [...history(user.id)], insights: computeInsights(user) };
}
