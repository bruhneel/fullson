import { verifyToken } from '../utils/jwt.js';
import { store } from '../storage/store.js';
import { User } from '../models/User.js';
import mongoose from 'mongoose';

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyToken(token);
    let user = null;

    if (mongoose.connection.readyState === 1) {
      user = await User.findById(decoded.id).select('-password');
      if (user) {
        req.user = user.toJSON();
        return next();
      }
    }

    // Check store
    const storeUser = store.findUserById(decoded.id);
    if (!storeUser) {
      return res.status(401).json({ message: 'User not found or session expired.' });
    }

    req.user = store.toPublicUser(storeUser);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}
