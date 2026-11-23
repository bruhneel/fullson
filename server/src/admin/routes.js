import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Activity } from '../models/Activity.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { loginSchema } from '../validators/auth.js';
import { validate } from '../middleware/validate.js';
import { adminLogin, adminLogout, adminMe, protectAdmin, requireOrigin } from './auth.js';
import { Audit, Coverage } from './models.js';
import { activityMovement, analyticsBounds, endUsers, fullCoverageStart, getAnalytics, parse, rangeSchema } from './analytics.js';
import { answerAdmin } from './assistant.js';

const router = Router();
const limit = (max, admin = false) => rateLimit({
  windowMs: 15 * 60 * 1000, limit: max, standardHeaders: 'draft-7', legacyHeaders: false,
  ...(admin && { keyGenerator: (req) => req.admin.id }),
  message: { message: 'Request limit reached. Try again in 15 minutes.' },
});
const safe = (fn) => asyncHandler(async (req, res, next) => {
  try {
    await fn(req, res, next);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('[admin] request failed', error.name);
    res.status(503).json({ message: 'The administrative service is temporarily unavailable.' });
  }
});

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD') return requireOrigin(req, res, next);
  next();
});
router.post('/login', limit(20), validate({ body: loginSchema }), limitAccount(), safe(adminLogin));
router.use(protectAdmin);
router.get('/me', adminMe);
router.post('/logout', safe(adminLogout));
router.use(limit(180, true));
router.get('/analytics', safe(async (req, res) => res.json(await getAnalytics(req.admin, req.query))));

function limitAccount() {
  return rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false,
    keyGenerator: (req) => req.body.email.toLowerCase(), skipSuccessfulRequests: true,
    message: { message: 'Too many attempts for this account.' },
  });
}

const status = z.enum(['active', 'inactive', 'suspended']);
const pageQuery = {
  page: z.coerce.number().int().min(1).max(5000).default(1),
};
const listQuery = z.object({
  ...pageQuery,
  search: z.string().trim().max(100).optional(),
  status: status.optional(),
  sort: z.enum(['recent', 'oldest', 'activity', 'name', 'engagement']).default('recent'),
  activity: z.enum(['recent', 'quiet', 'unknown', 'declining']).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
}).strict();
const accountFields = 'name email createdAt status lastActiveAt lastLoginAt';
const serialize = ({ _id, status = 'active', ...user }) => ({ id: _id, status, ...user });
const PAGE_SIZE = 25;
const objectId = z.string().regex(/^[a-f\d]{24}$/i);

router.get('/users', safe(async (req, res) => {
  const { page, search, status: filter, sort, activity, from, to } = parse(listQuery, req.query);
  const since = new Date(Date.now() - 30 * 86400000);
  const filterQuery = { ...endUsers };
  if (filter === 'active') filterQuery.status = { $in: ['active', null] };
  else if (filter) filterQuery.status = filter;
  if (activity && activity !== 'declining') filterQuery.lastActiveAt = { recent: { $gte: since }, quiet: { $lt: since }, unknown: null }[activity];
  if (search) {
    const escaped = search.split('').map((c) => '\\^$.*+?()[]{}|'.includes(c) ? '\\' + c : c).join('');
    filterQuery.$or = [{ name: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }];
  }
  if (activity === 'declining' || sort === 'engagement') {
    const range = parse(rangeSchema, { from, to });
    const { from: start, to: end, previous } = analyticsBounds(range);
    const coverage = fullCoverageStart(await Coverage.findById('platform').lean());
    if (!coverage || coverage > (activity === 'declining' ? previous : start)) {
      throw new HttpError(422, 'There is insufficient activity coverage for this account ranking. Choose a more recent range.');
    }
    const [result] = await Activity.aggregate([
      { $match: { hour: { $gte: activity === 'declining' ? previous : start, $lt: end } } },
      ...activityMovement(start),
      activity === 'declining'
        ? { $match: { $expr: { $lt: ['$current', '$prior'] } } }
        : { $match: { current: { $gt: 0 } } },
      { $lookup: {
        from: User.collection.name, localField: '_id', foreignField: '_id', as: 'account',
        pipeline: [{ $match: filterQuery }, { $project: Object.fromEntries(accountFields.split(' ').map((field) => [field, 1])) }],
      } },
      { $unwind: '$account' },
      { $facet: {
        count: [{ $count: 'total' }],
        users: [
          { $sort: activity === 'declining' ? { prior: -1, current: 1, _id: 1 } : { current: -1, _id: 1 } },
          { $skip: (page - 1) * PAGE_SIZE }, { $limit: PAGE_SIZE },
          { $replaceWith: { $mergeObjects: ['$account', { activeDays: '$current', priorDays: activity === 'declining' ? '$prior' : null }] } },
        ],
      } },
    ]).allowDiskUse(true).option({ maxTimeMS: 8000 });
    return res.json({ total: result?.count[0]?.total || 0, page, pageSize: PAGE_SIZE, users: (result?.users || []).map(serialize), range });
  }
  const ordering = { recent: '-createdAt -_id', oldest: 'createdAt _id', activity: '-lastActiveAt -_id', name: 'name _id' };
  const [total, users] = await Promise.all([
    User.countDocuments(filterQuery).maxTimeMS(5000),
    User.find(filterQuery).select(accountFields).sort(ordering[sort]).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).maxTimeMS(5000).lean(),
  ]);
  res.json({ total, page, pageSize: PAGE_SIZE, users: users.map(serialize) });
}));

router.get('/users/:id', safe(async (req, res) => {
  const id = parse(objectId, req.params.id);
  const user = await User.findOne({ ...endUsers, _id: id }).select(accountFields).lean();
  if (!user) throw new HttpError(404, 'Account not found.');
  const [events, usage] = await Promise.all([
    Activity.find({ userId: id }).select('hour feature -_id').sort('-hour').limit(50).lean(),
    Activity.aggregate([
      { $match: { userId: user._id, hour: { $gte: new Date(Date.now() - 30 * 86400000) } } },
      { $group: { _id: '$feature', hours: { $sum: 1 } } }, { $sort: { hours: -1, _id: 1 } },
    ]).option({ maxTimeMS: 5000 }),
  ]);
  res.json({ ...serialize(user), events, usage });
}));

router.patch('/users/:id/status', safe(async (req, res) => {
  const id = parse(objectId, req.params.id);
  const change = parse(z.object({ status, confirm: z.literal(true) }).strict(), req.body);
  let changed;
  await mongoose.connection.transaction(async (session) => {
    const account = await User.findOne({ ...endUsers, _id: id }).select(accountFields).session(session).lean();
    if (!account) throw new HttpError(404, 'Account not found.');
    const previous = account.status || 'active';
    changed = { ...account, status: change.status };
    if (previous === change.status) return;
    await User.updateOne({ _id: id, ...endUsers }, {
      $set: { status: change.status },
      $inc: { tokenVersion: 1 },
      $unset: { resetTokenHash: 1, resetTokenExpires: 1 },
    }, { session });
    await Audit.create([{ adminId: req.admin._id, action: 'account.status', target: account._id, metadata: { previous, status: change.status } }], { session });
  });
  res.json(serialize(changed));
}));

router.get('/audit', safe(async (req, res) => {
  const { page } = parse(z.object(pageQuery).strict(), req.query);
  const entries = await Audit.find().sort('-createdAt -_id').skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE + 1).maxTimeMS(5000).lean();
  res.json({ entries: entries.slice(0, PAGE_SIZE), hasMore: entries.length > PAGE_SIZE });
}));

router.post('/reports', limit(30, true), safe(async (req, res) => {
  const data = await getAnalytics(req.admin, req.body);
  await Audit.create({ adminId: req.admin._id, action: 'report.csv', metadata: data.range });
  const fields = ['date', 'registrations', 'totalUsers', 'dau', 'wau', 'mau', 'retention', 'retentionEligible', 'retentionReturned'];
  const csv = [fields.join(','), ...data.series.map((row) => fields.map((field) => row[field] ?? '').join(','))].join('\r\n');
  res.attachment('platform-analytics.csv').type('text/csv').send(csv);
}));

const chatSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  range: rangeSchema,
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2400) }).strict()).max(8),
}).strict();
router.post('/assistant', limit(20, true), safe(async (req, res) => {
  const result = await answerAdmin(req.admin, parse(chatSchema, req.body));
  await Audit.create({ adminId: req.admin._id, action: 'assistant.query' });
  res.json(result);
}));

router.use((error, req, res, next) => {
  if (error instanceof HttpError || res.headersSent) return next(error);
  console.error('[admin] middleware failed', error.name);
  res.status(503).json({ message: 'The administrative service is temporarily unavailable.' });
});

export default router;
