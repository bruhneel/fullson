import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { User, DEFAULT_TARGETS } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';
import { freshenDemo } from '../seed/demoReset.js';

// POST /api/auth/register → { token, user }
export async function register(req, res) {
  const { confirmPassword, ...data } = req.body;
  if (await User.exists({ email: data.email.toLowerCase() })) {
    throw new HttpError(409, 'An account with this email already exists.');
  }
  const user = await User.create({ ...data, dailyTargets: { ...DEFAULT_TARGETS }, targetWeightKg: data.weightKg });
  res.status(201).json({ token: signToken(user), user });
}

// POST /api/auth/login → { token, user }
export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password +tokenVersion');
  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new HttpError(401, 'Invalid email or password.');
  }
  await freshenDemo(user);
  res.json({ token: signToken(user), user });
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const RESET_TTL_MS = 30 * 60 * 1000;

// POST /api/auth/forgot-password → { ok: true } whether or not the email exists (no account probing).
export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = sha256(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_TTL_MS);
    await user.save();
    const link = `${env.clientUrl}/reset-password?token=${token}`;
    // ponytail: no mail provider yet. Dev prints the link; production needs an email sender here
    // (e.g. Resend/SES) before reset works — never log reset links outside development.
    if (env.isDev) console.log(`[auth] password reset link for ${user.email}: ${link}`);
  }
  res.json({ ok: true });
}

// POST /api/auth/reset-password → { token, user } (signs the user straight in)
export async function resetPassword(req, res) {
  const user = await User.findOne({
    resetTokenHash: sha256(req.body.token),
    resetTokenExpires: { $gt: new Date() },
  }).select('+tokenVersion');
  if (!user) throw new HttpError(400, 'Invalid or expired reset link.');
  user.password = req.body.password;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1; // whoever had the old password is signed out
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ token: signToken(user), user });
}

// GET /api/auth/me → user
export async function me(req, res) {
  res.json(req.user);
}
