import mongoose from 'mongoose';
import { Router } from 'express';
import { z } from 'zod';
import { toJSON } from './toJSON.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from './asyncHandler.js';
import { notFound } from './httpError.js';
import { isoDaysAgo } from './dates.js';

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
// ponytail: server-local date; set TZ on the host to the users' zone. Per-user timezones would need a tz field.
export const todayISO = () => isoDaysAgo(0);

export const dateNotFuture = z.string().regex(DATE_RE, 'Use YYYY-MM-DD').refine((v) => v <= isoDaysAgo(-1), 'Date cannot be in the future');
export const num = (min, max, { int = false, required = 'Required' } = {}) => z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  (int ? z.coerce.number({ invalid_type_error: required }).int('Whole number') : z.coerce.number({ invalid_type_error: required }))
    .min(min, `Min ${min}`).max(max, `Max ${max}`),
);

// Per-user daily log collection: { userId, date: YYYY-MM-DD, ...fields } with a { userId, date } index.
export function makeLogModel(name, fields, hooks) {
  const schema = new mongoose.Schema(
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      date: { type: String, required: true, match: DATE_RE },
      ...fields,
    },
    { timestamps: true, toJSON },
  );
  schema.index({ userId: 1, date: -1 });
  hooks?.(schema);
  return mongoose.model(name, schema);
}

export const listQuery = z.object({
  from: z.string().regex(DATE_RE, 'Use YYYY-MM-DD').optional(),
  to: z.string().regex(DATE_RE, 'Use YYYY-MM-DD').optional(),
}).strip();

// REST router: GET (from/to) · POST · PUT/:id · DELETE/:id, all scoped to req.user; foreign ids → 404.
export function makeLogRouter(Model, label, bodySchema) {
  const owned = (req) => ({ _id: req.params.id, userId: req.user._id });
  const router = Router();
  router.use(protect);

  router.get('/', validate({ query: listQuery }), asyncHandler(async (req, res) => {
    const { from, to } = req.validatedQuery;
    const filter = { userId: req.user._id };
    if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
    res.json(await Model.find(filter).sort({ date: -1, createdAt: -1 }));
  }));

  router.post('/', validate({ body: bodySchema }), asyncHandler(async (req, res) => {
    res.status(201).json(await Model.create({ ...req.body, userId: req.user._id }));
  }));

  router.put('/:id', validate({ body: bodySchema }), asyncHandler(async (req, res) => {
    const doc = await Model.findOne(owned(req));
    if (!doc) throw notFound(label);
    doc.set(req.body);
    await doc.save();
    res.json(doc);
  }));

  router.delete('/:id', asyncHandler(async (req, res) => {
    const doc = await Model.findOneAndDelete(owned(req));
    if (!doc) throw notFound(label);
    res.json({ id: doc.id });
  }));

  return router;
}
