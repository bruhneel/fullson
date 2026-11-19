import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { Goal } from '../models/Goal.js';
import { isoDaysAgo, listDays } from '../utils/dates.js';

// Every per-user log collection with a YYYY-MM-DD `date`.
const LOGS = { workouts: Session, meals: Meal, water: Water, sleep: Sleep, weight: Weight };
const KINDS = Object.keys(LOGS);
// ponytail: whole user list in one response and in the AI prompt; paginate + give the AI a
// query tool instead once there are more than a few hundred accounts.
const MAX_USERS = 500;
const USER_FIELDS = 'name email role gender age heightCm weightKg targetWeightKg goal unitPreference dailyTargets createdAt';

const tally = (rows, key) => rows.reduce((t, r) => ({ ...t, [r[key]]: (t[r[key]] || 0) + 1 }), {});

// One row per user: profile plus log counts (all time / last 30 days) and the last day they logged.
async function userRows(since) {
  const [users, goals, ...perLog] = await Promise.all([
    User.find().select(USER_FIELDS).sort({ createdAt: -1 }).limit(MAX_USERS).lean(),
    Goal.aggregate([{ $group: { _id: '$userId', n: { $sum: 1 } } }]),
    ...KINDS.map((k) => LOGS[k].aggregate([{ $group: {
      _id: '$userId',
      total: { $sum: 1 },
      last30: { $sum: { $cond: [{ $gte: ['$date', since] }, 1, 0] } },
      lastDate: { $max: '$date' },
    } }])),
  ]);
  const goalsBy = Object.fromEntries(goals.map((g) => [String(g._id), g.n]));
  const byKind = KINDS.map((k, i) => [k, Object.fromEntries(perLog[i].map((r) => [String(r._id), r]))]);

  return users.map((u) => {
    const id = String(u._id);
    const logs = Object.fromEntries(byKind.map(([k, rows]) => [k, { total: rows[id]?.total || 0, last30: rows[id]?.last30 || 0 }]));
    const lastActive = byKind.map(([, rows]) => rows[id]?.lastDate).filter(Boolean).sort().at(-1) || null;
    return {
      id,
      name: u.name,
      email: u.email,
      role: u.role || 'user',
      gender: u.gender,
      age: u.age,
      heightCm: u.heightCm,
      weightKg: u.weightKg,
      targetWeightKg: u.targetWeightKg ?? null,
      goal: u.goal,
      unitPreference: u.unitPreference,
      dailyTargets: u.dailyTargets,
      joined: u.createdAt ? u.createdAt.toISOString().slice(0, 10) : null,
      goals: goalsBy[id] || 0,
      logs,
      totalLogs: KINDS.reduce((a, k) => a + logs[k].total, 0),
      logsLast30: KINDS.reduce((a, k) => a + logs[k].last30, 0),
      lastActive,
    };
  });
}

// Per day for the last 30 days: distinct users who logged anything + log count per kind.
async function dailyActivity(since) {
  const perLog = await Promise.all(KINDS.map((k) => LOGS[k].aggregate([
    { $match: { date: { $gte: since } } },
    { $group: { _id: '$date', n: { $sum: 1 }, users: { $addToSet: '$userId' } } },
  ])));
  const days = Object.fromEntries(listDays(since, isoDaysAgo(0)).map((d) => [d, { date: d, users: new Set(), ...Object.fromEntries(KINDS.map((k) => [k, 0])) }]));
  KINDS.forEach((k, i) => perLog[i].forEach((r) => {
    const day = days[r._id];
    if (!day) return; // future-dated row
    day[k] = r.n;
    r.users.forEach((u) => day.users.add(String(u)));
  }));
  return Object.values(days).map(({ users, ...d }) => ({ ...d, activeUsers: users.size }));
}

// GET /api/admin/overview payload, also the AI assistant's context.
export async function overview() {
  const since = isoDaysAgo(29);
  const [users, daily] = await Promise.all([userRows(since), dailyActivity(since)]);
  const week = isoDaysAgo(6);
  const stats = {
    totalUsers: users.length,
    admins: users.filter((u) => u.role === 'admin').length,
    newUsers7: users.filter((u) => u.joined >= week).length,
    newUsers30: users.filter((u) => u.joined >= since).length,
    activeUsers7: users.filter((u) => u.lastActive >= week).length,
    activeUsers30: users.filter((u) => u.lastActive >= since).length,
    neverLogged: users.filter((u) => !u.lastActive).length,
    logsTotal: Object.fromEntries(KINDS.map((k) => [k, users.reduce((a, u) => a + u.logs[k].total, 0)])),
    logsLast30: Object.fromEntries(KINDS.map((k) => [k, users.reduce((a, u) => a + u.logs[k].last30, 0)])),
    goalsSet: users.reduce((a, u) => a + u.goals, 0),
    byGoal: tally(users, 'goal'),
    byGender: tally(users, 'gender'),
  };
  return { today: isoDaysAgo(0), stats, daily, users, truncated: users.length === MAX_USERS };
}

// Users the question names (full name, first name or email), so the AI can load their detail.
export function mentionedUsers(users, message, limit = 3) {
  const t = message.toLowerCase();
  const hit = (u) => {
    const name = u.name.toLowerCase();
    const first = name.split(/\s+/)[0];
    return t.includes(u.email) || t.includes(name) || (first.length >= 3 && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(t));
  };
  return users.filter(hit).slice(0, limit);
}
