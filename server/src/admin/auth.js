import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AdminSession, Audit } from './models.js';

const COOKIE = 'vitalsync_admin';
const cookieOptions = { httpOnly: true, secure: !env.isDev, sameSite: 'strict', path: '/api/admin' };
const SESSION_MS = 30 * 60 * 1000;
const dummyHash = bcrypt.hashSync(randomBytes(32).toString('hex'), 10);
const digest = (token) => createHash('sha256').update(token).digest('hex');
const publicAdmin = ({ id, name, email }) => ({ id, name, email });

export function assertAdmin(admin) {
  if (admin?.role !== 'ADMIN' || admin.status !== 'active') throw new HttpError(403, 'Administrator access required.');
}

export function requireOrigin(req, res, next) {
  if (req.get('Origin') !== new URL(env.clientUrl).origin) {
    return next(new HttpError(403, 'Invalid request origin.'));
  }
  next();
}

export async function adminLogin(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password +tokenVersion');
  const valid = await bcrypt.compare(req.body.password, user?.password || dummyHash);
  if (!valid || user?.role !== 'ADMIN' || user.status !== 'active') throw new HttpError(401, 'Invalid administrator credentials.');
  const token = randomBytes(32).toString('hex');
  await Audit.create({ action: 'admin.login', adminId: user._id });
  await AdminSession.create({
    adminId: user._id, tokenHash: digest(token), expiresAt: new Date(Date.now() + SESSION_MS),
    tokenVersion: user.tokenVersion ?? 0,
  });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS }).json(publicAdmin(user));
}

export const protectAdmin = asyncHandler(async (req, res, next) => {
  const token = req.headers.cookie?.match(/(?:^|;\s*)vitalsync_admin=([a-f0-9]{64})(?=;|$)/)?.[1];
  if (!token) throw new HttpError(401, 'Administrator sign-in required.');
  const session = await AdminSession.findOne({ tokenHash: digest(token), expiresAt: { $gt: new Date() } });
  if (!session) throw new HttpError(401, 'Administrator session expired.');
  const admin = await User.findById(session.adminId).select('+tokenVersion');
  assertAdmin(admin);
  if ((admin.tokenVersion ?? 0) !== session.tokenVersion) throw new HttpError(401, 'Administrator session expired.');
  req.admin = admin;
  req.adminSession = session;
  next();
});

export function adminMe(req, res) {
  res.json(publicAdmin(req.admin));
}

export async function adminLogout(req, res) {
  await req.adminSession.deleteOne();
  res.clearCookie(COOKIE, cookieOptions).status(204).end();
}
