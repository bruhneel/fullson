import { recordActivity } from '../admin/activity.js';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User, DEFAULT_TARGETS } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';
import { DEMO_EMAILS } from '../seed/demoUsers.js';

// POST /api/auth/register → { token, user }
export async function register(req, res) {
  const { confirmPassword, ...data } = req.body;
  if (DEMO_EMAILS.includes(data.email.toLowerCase())) throw new HttpError(409, 'This email is reserved for a VitalSync demo account.');
  if (await User.exists({ email: data.email.toLowerCase() })) {
    throw new HttpError(409, 'An account with this email already exists.');
  }
  const user = await User.create({ ...data, role: 'USER', status: 'active', dailyTargets: { ...DEFAULT_TARGETS }, targetWeightKg: data.weightKg });
  recordActivity(user, 'Registration');
  res.status(201).json({ token: signToken(user), user });
}

// Same cost factor as User.js; the password behind it is random and thrown away.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);

// POST /api/auth/login → { token, user }
export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password +tokenVersion');
  // Unknown email still pays for one bcrypt compare, so response time doesn't reveal which emails exist.
  const ok = await bcrypt.compare(req.body.password, user ? user.password : DUMMY_HASH);
  if (!user || !ok || user.role === 'ADMIN' || user.status !== 'active') {
    throw new HttpError(401, 'Invalid email or password.');
  }
  await User.updateOne({ _id: user._id }, { $max: { lastLoginAt: new Date() } }, { timestamps: false });
  recordActivity(user, 'Login');
  res.json({ token: signToken(user), user });
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const RESET_TTL_MS = 30 * 60 * 1000;

const canMail = Boolean(env.resendApiKey && env.mailFrom);

// Sends the reset link through Resend's HTTP API (no SDK needed). Throws on a non-2xx answer.
async function sendResetEmail(to, link) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.mailFrom,
      to,
      subject: 'Reset your VitalSync password',
      text: `Use this link to choose a new password. It expires in 30 minutes.\n\n${link}\n\nIf you didn't ask for this, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
}

// POST /api/auth/forgot-password → { ok: true } whether or not the email exists (no account probing).
export async function forgotPassword(req, res) {
  // No mail sender outside development = nobody could receive the link. Say so (for every email
  // alike) instead of claiming a link is on its way.
  if (!canMail && !env.isDev) throw new HttpError(503, 'Password reset by email isn’t set up on this server yet.');
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (user && user.role !== 'ADMIN' && user.status === 'active') {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = sha256(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_TTL_MS);
    await user.save();
    const link = `${env.clientUrl}/reset-password?token=${token}`;
    if (canMail) {
      // A failed send is logged (never the link) and still answers ok, so the reply doesn't
      // reveal whether the account exists.
      await sendResetEmail(user.email, link).catch((err) => console.error(`[auth] reset email failed: ${err.message}`));
    } else {
      console.log(`[auth] password reset link for ${user.email}: ${link}`); // development only
    }
  }
  res.json({ ok: true });
}

// POST /api/auth/reset-password → { token, user } (signs the user straight in)
export async function resetPassword(req, res) {
  const user = await User.findOne({
    resetTokenHash: sha256(req.body.token),
    resetTokenExpires: { $gt: new Date() },
  }).select('+tokenVersion');
  if (!user || user.role === 'ADMIN' || user.status !== 'active') throw new HttpError(400, 'Invalid or expired reset link.');
  user.password = req.body.password;
  user.$inc('tokenVersion', 1); // whoever had the old password is signed out
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ token: signToken(user), user });
}

// GET /api/auth/me → user
export async function me(req, res) {
  res.json(req.user);
}
