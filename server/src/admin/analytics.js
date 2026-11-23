import { z } from 'zod';
import { User } from '../models/User.js';
import { Activity } from '../models/Activity.js';
import { Coverage } from './models.js';
import { measuredFeatures } from './activity.js';
import { assertAdmin } from './auth.js';
import { HttpError } from '../utils/httpError.js';

const DAY = 86400000;
export const dayKey = (date) => new Date(date).toISOString().slice(0, 10);
const midnight = (key) => new Date(key + 'T00:00:00.000Z');
const plus = (date, days) => new Date(+date + days * DAY);
const validDay = z.string().regex(/^\d{4}-\d\d-\d\d$/).refine((key) => Number.isFinite(+midnight(key)) && dayKey(midnight(key)) === key);
export const rangeSchema = z.object({ from: validDay, to: validDay }).strict().refine(
  ({ from, to }) => from <= to && to <= dayKey(new Date()) && +midnight(to) - +midnight(from) < 366 * DAY,
  'Select an ordered range of up to 366 days ending today or earlier (UTC).',
);

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
}

export const endUsers = { role: { $ne: 'ADMIN' } };
const bucket = (field) => ({ $dateTrunc: { date: field, unit: 'day', timezone: 'UTC' } });
const dateMatch = (from, to) => ({ $gte: from, $lt: to });

export function analyticsBounds(range) {
  const from = midnight(range.from);
  const to = plus(midnight(range.to), 1);
  const span = (+to - +from) / DAY;
  return { from, to, span, previous: plus(from, -span) };
}

export const fullCoverageStart = (coverage) => coverage?.startedAt
  ? plus(midnight(dayKey(coverage.startedAt)), 1)
  : null;

export function activityMovement(from) {
  return [
    { $group: { _id: { user: '$userId', day: bucket('$hour') } } },
    { $group: {
      _id: '$_id.user',
      current: { $sum: { $cond: [{ $gte: ['$_id.day', from] }, 1, 0] } },
      prior: { $sum: { $cond: [{ $lt: ['$_id.day', from] }, 1, 0] } },
    } },
  ];
}
const percent = (a, b) => b ? Math.round(a / b * 1000) / 10 : null;
const timed = (query) => query.option({ maxTimeMS: 12000 }).exec();
const cache = new Map();

export async function getAnalytics(admin, input) {
  assertAdmin(admin);
  const range = parse(rangeSchema, input);
  const key = range.from + ':' + range.to;
  const entry = cache.get(key);
  if (entry?.expires > Date.now()) return entry.pending;
  if (cache.size >= 32) cache.delete(cache.keys().next().value);
  const pending = calculate(range);
  cache.set(key, { pending, expires: Date.now() + 60000 });
  try {
    return await pending;
  } catch (error) {
    if (cache.get(key)?.pending === pending) cache.delete(key);
    throw error;
  }
}

async function calculate(range) {
  const { from, to, span, previous } = analyticsBounds(range);
  const today = midnight(dayKey(new Date()));
  const activityStart = plus(from, -29);
  const [registration, active, usage, coverage, accountCounts, inactivity, retention] = await Promise.all([
    timed(User.aggregate([
      { $match: { ...endUsers, createdAt: dateMatch(previous, to) } },
      { $group: { _id: bucket('$createdAt'), registrations: { $sum: 1 } } },
    ])),
    timed(Activity.aggregate([
      { $match: { hour: dateMatch(activityStart, to) } },
      { $group: { _id: { user: '$userId', day: bucket('$hour') } } },
      // Each activity day contributes until the next active day, at most 30 days.
      { $setWindowFields: {
        partitionBy: '$_id.user', sortBy: { '_id.day': 1 },
        output: { nextActivity: { $shift: { output: '$_id.day', by: 1, default: null } } },
      } },
      { $project: { day: '$_id.day', age: { $range: [0, { $min: [30, {
        $ifNull: [{ $dateDiff: { startDate: '$_id.day', endDate: '$nextActivity', unit: 'day' } }, 30],
      }] }] } } },
      { $unwind: '$age' },
      { $set: { date: { $dateAdd: { startDate: '$day', unit: 'day', amount: '$age' } } } },
      { $match: { date: dateMatch(from, to) } },
      { $group: {
        _id: '$date',
        dau: { $sum: { $cond: [{ $eq: ['$age', 0] }, 1, 0] } },
        wau: { $sum: { $cond: [{ $lt: ['$age', 7] }, 1, 0] } },
        mau: { $sum: 1 },
      } },
    ]).allowDiskUse(true)),
    timed(Activity.aggregate([
      { $match: { hour: dateMatch(previous, to) } },
      { $facet: {
        features: [
          { $group: { _id: { feature: '$feature', current: { $gte: ['$hour', from] }, user: '$userId' }, hours: { $sum: 1 } } },
          { $group: { _id: { name: '$_id.feature', current: '$_id.current' }, users: { $sum: 1 }, hours: { $sum: '$hours' } } },
        ],
        engaged: [
          { $group: { _id: { user: '$userId', current: { $gte: ['$hour', from] } } } },
          { $lookup: { from: User.collection.name, localField: '_id.user', foreignField: '_id', pipeline: [{ $project: { createdAt: 1 } }], as: 'account' } },
          { $group: { _id: '$_id.current', users: { $sum: 1 }, newUsers: { $sum: {
            $cond: [{ $gte: [{ $first: '$account.createdAt' }, { $cond: ['$_id.current', from, previous] }] }, 1, 0],
          } } } },
        ],
        movement: [
          ...activityMovement(from),
          { $match: { $expr: { $lt: ['$current', '$prior'] } } },
          { $count: 'users' },
        ],
        activityHours: [
          { $match: { hour: { $gte: from } } },
          { $group: { _id: { user: '$userId', hour: '$hour' } } },
          { $group: { _id: { $hour: '$_id.hour' }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
      } },
    ]).allowDiskUse(true)),
    Coverage.findById('platform').lean(),
    timed(User.aggregate([
      { $match: endUsers },
      { $group: { _id: null, total: { $sum: 1 }, existingBefore: { $sum: { $cond: [{ $lt: ['$createdAt', from] }, 1, 0] } } } },
    ])),
    User.countDocuments({ ...endUsers, $or: [{ lastLoginAt: { $lt: plus(new Date(), -30) } }, { lastLoginAt: null, createdAt: { $lt: plus(new Date(), -30) } }] }).maxTimeMS(12000),
    timed(User.aggregate([
      { $match: { ...endUsers, createdAt: dateMatch(from, new Date(Math.min(+to, +plus(today, -7)))) } },
      { $set: { signupDay: bucket('$createdAt') } },
      { $lookup: {
        from: Activity.collection.name, localField: '_id', foreignField: 'userId',
        let: { target: { $dateAdd: { startDate: '$signupDay', unit: 'day', amount: 7 } } },
        pipeline: [
          { $match: { $expr: { $and: [
            { $gte: ['$hour', '$$target'] },
            { $lt: ['$hour', { $dateAdd: { startDate: '$$target', unit: 'day', amount: 1 } }] },
          ] } } }, { $limit: 1 },
        ], as: 'returned',
      } },
      { $group: { _id: '$signupDay', eligible: { $sum: 1 }, returned: { $sum: { $size: '$returned' } } } },
    ])),
  ]);
  const fullCoverageFrom = fullCoverageStart(coverage);
  const covered = (date) => fullCoverageFrom && date >= fullCoverageFrom;
  const currentCovered = Boolean(covered(from));
  const previousCovered = Boolean(covered(previous));
  const counts = accountCounts[0] || { total: 0, existingBefore: 0 };
  const names = [...measuredFeatures].sort();
  const byReg = new Map(registration.map((row) => [dayKey(row._id), row.registrations]));
  const byActive = new Map(active.map((row) => [dayKey(row._id), row]));
  const byRetention = new Map(retention.map((row) => [dayKey(row._id), row]));
  let growth = counts.existingBefore;
  const series = Array.from({ length: span }, (_, i) => {
    const date = plus(from, i);
    const key = dayKey(date);
    const count = byReg.get(key) || 0;
    const users = byActive.get(key);
    const cohort = covered(date) ? byRetention.get(key) : null;
    growth += count;
    return {
      date: key, registrations: count, totalUsers: growth,
      dau: covered(date) ? users?.dau || 0 : null,
      wau: covered(plus(date, -6)) ? users?.wau || 0 : null,
      mau: covered(plus(date, -29)) ? users?.mau || 0 : null,
      retention: cohort ? percent(cohort.returned, cohort.eligible) : null,
      retentionEligible: cohort?.eligible || 0, retentionReturned: cohort?.returned || 0,
    };
  });
  const totals = (field) => series.reduce((sum, row) => sum + row[field], 0);
  const registrations = totals('registrations');
  const previousRegistrations = registration.filter((row) => row._id < from).reduce((sum, row) => sum + row.registrations, 0);
  const engaged = (current) => usage[0]?.engaged.find((row) => row._id === current);
  const activeCount = currentCovered ? engaged(true)?.users || 0 : null;
  const previousActive = previousCovered ? engaged(false)?.users || 0 : null;
  const newActive = currentCovered ? engaged(true)?.newUsers || 0 : null;
  const featureCount = (name, current) => usage[0]?.features.find((row) => row._id.name === name && row._id.current === current);
  return {
    range, previous: { from: dayKey(previous), to: dayKey(plus(from, -1)) },
    activityCoverageFrom: fullCoverageFrom ? dayKey(fullCoverageFrom) : null,
    totalUsers: counts.total, registrations, previousRegistrations,
    registrationChange: percent(registrations - previousRegistrations, previousRegistrations),
    growthRate: percent(registrations, counts.existingBefore),
    activeCount, previousActive, activeChange: activeCount === null ? null : percent(activeCount - (previousActive ?? 0), previousActive),
    decliningActivity: currentCovered && previousCovered ? usage[0]?.movement[0]?.users || 0 : null,
    newActive, returningActive: activeCount === null ? null : activeCount - newActive,
    dau: series.at(-1).dau, wau: series.at(-1).wau, mau: series.at(-1).mau,
    retention: percent(totals('retentionReturned'), totals('retentionEligible')),
    retentionEligible: totals('retentionEligible'), retentionReturned: totals('retentionReturned'),
    noRecordedLogin30d: covered(plus(new Date(), -30)) ? inactivity : null,
    features: names.map((name) => ({
      name, users: currentCovered ? featureCount(name, true)?.users || 0 : null,
      previousUsers: previousCovered ? featureCount(name, false)?.users || 0 : null,
      hours: currentCovered ? featureCount(name, true)?.hours || 0 : null,
    })),
    hours: currentCovered ? Array.from({ length: 24 }, (_, hour) => ({
      hour: String(hour).padStart(2, '0') + ':00', count: usage[0]?.activityHours.find((row) => row._id === hour)?.count || 0,
    })) : [],
    series,
  };
}
