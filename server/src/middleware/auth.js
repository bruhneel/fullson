import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Bearer JWT → req.user (full document, password excluded). 401 on anything wrong.
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Not authenticated.');
  const { sub, tv = 0 } = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(sub).select('+tokenVersion');
  // tv mismatch = signed before the latest password change/reset, so that session is over.
  if (!user || (user.tokenVersion ?? 0) !== tv) throw new HttpError(401, 'Not authenticated.');
  req.user = user;
  next();
});

// After `protect`: only admins pass.
export const adminOnly = (req, res, next) => next(req.user.role === 'admin' ? undefined : new HttpError(403, 'Admins only.'));

export const signToken = (user) => jwt.sign({ sub: user.id, tv: user.tokenVersion ?? 0 }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
