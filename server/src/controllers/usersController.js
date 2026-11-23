import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { Routine } from '../models/Routine.js';
import { Goal } from '../models/Goal.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';

import { Activity } from '../models/Activity.js';

// Every collection holding per-user documents (keyed by userId). Add new ones here.
const OWNED = [Session, Routine, Goal, Meal, Water, Sleep, Weight];
import { HttpError } from '../utils/httpError.js';
import { signToken } from '../middleware/auth.js';
import { DEMO_EMAILS } from '../seed/demoUsers.js';

// The demo accounts are shared and their password is public, so a visitor must not be able to
// lock everyone else out (change the email or password) or delete them.
function forbidOnDemo(user) {
  if (DEMO_EMAILS.includes(user.email)) throw new HttpError(403, 'Not available on the demo account.');
}

// PUT /api/users/me → updated user
export async function updateMe(req, res) {
  const { currentPassword, ...patch } = req.body;
  const user = req.user;
  if (patch.email && patch.email.toLowerCase() !== user.email) {
    forbidOnDemo(user);
    if (DEMO_EMAILS.includes(patch.email.toLowerCase())) throw new HttpError(409, 'This email is reserved for a VitalSync demo account.');
    // The email is the account-recovery address, so a stolen session alone must not move it.
    const { password } = await User.findById(user._id).select('+password');
    if (!currentPassword || !(await bcrypt.compare(currentPassword, password))) {
      throw new HttpError(400, 'Enter your current password to change your email.');
    }
    if (await User.exists({ email: patch.email.toLowerCase(), _id: { $ne: user._id } })) {
      throw new HttpError(409, 'An account with this email already exists.');
    }
  }
  if (patch.dailyTargets) {
    user.dailyTargets = { ...user.dailyTargets.toObject?.() ?? user.dailyTargets, ...patch.dailyTargets };
    delete patch.dailyTargets;
  }
  Object.assign(user, patch);
  await user.save();
  res.json(user);
}

// PUT /api/users/me/password → { ok: true } (400 if current is wrong)
export async function updatePassword(req, res) {
  forbidOnDemo(req.user);
  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new HttpError(400, 'Current password is incorrect.');
  }
  user.password = req.body.newPassword;
  user.$inc('tokenVersion', 1); // signs out every other device
  await user.save();
  res.json({ ok: true, token: signToken(user) }); // this device stays signed in
}

// GET /api/users/me/export → everything this user has logged, as one JSON document.
export async function exportMe(req, res) {
  const uid = req.user._id;
  const strip = ({ userId, __v, ...doc }) => doc;
  const [sessions, routines, goals, meals, water, sleep, weight] = await Promise.all(
    OWNED.map((Model) => Model.find({ userId: uid }).sort({ createdAt: 1 }).lean()),
  );
  const date = new Date().toISOString().slice(0, 10);
  res.attachment(`vitalsync-export-${date}.json`);
  res.json({
    exportedAt: new Date().toISOString(),
    user: req.user,
    ...Object.fromEntries(Object.entries({ sessions, routines, goals, meals, water, sleep, weight }).map(([k, v]) => [k, v.map(strip)])),
  });
}

// DELETE /api/users/me { password } → 204. Removes the account and everything it logged.
export async function deleteMe(req, res) {
  forbidOnDemo(req.user);
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.password))) {
    throw new HttpError(400, 'Password is incorrect.');
  }
  await Promise.all([Activity, ...OWNED].map((Model) => Model.deleteMany({ userId: user._id })));
  await user.deleteOne();
  res.status(204).end();
}
