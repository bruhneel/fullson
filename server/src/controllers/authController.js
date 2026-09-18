import { User, DEFAULT_TARGETS } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';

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
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new HttpError(401, 'Invalid email or password.');
  }
  res.json({ token: signToken(user), user });
}

// GET /api/auth/me → user
export async function me(req, res) {
  res.json(req.user);
}
