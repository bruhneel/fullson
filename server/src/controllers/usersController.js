import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';

// PUT /api/users/me → updated user
export async function updateMe(req, res) {
  const patch = req.body;
  const user = req.user;
  if (patch.email && patch.email.toLowerCase() !== user.email) {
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
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new HttpError(400, 'Current password is incorrect.');
  }
  user.password = req.body.newPassword;
  await user.save();
  res.json({ ok: true });
}
