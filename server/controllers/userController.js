import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { store } from '../storage/store.js';

export async function getMe(req, res) {
  try {
    const userId = req.user.id;
    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId).select('-password');
      if (!user) return res.status(404).json({ message: 'User not found.' });
      return res.json(user.toJSON());
    }

    const user = store.findUserById(userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    return res.json(store.toPublicUser(user));
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ message: 'Server error retrieving user.' });
  }
}

export async function updateProfile(req, res) {
  try {
    const userId = req.user.id;
    const patch = req.body;

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ message: 'User not found.' });

      if (patch.name) user.name = patch.name.trim();
      if (patch.email) user.email = patch.email.toLowerCase().trim();
      if (patch.age) user.age = Number(patch.age);
      if (patch.gender) user.gender = patch.gender;
      if (patch.heightCm) user.heightCm = Number(patch.heightCm);
      if (patch.weightKg) user.weightKg = Number(patch.weightKg);
      if (patch.goal) user.goal = patch.goal;
      if (patch.targetWeightKg != null) user.targetWeightKg = Number(patch.targetWeightKg);
      if (patch.dailyTargets) {
        user.dailyTargets = { ...user.dailyTargets.toObject(), ...patch.dailyTargets };
      }

      await user.save();
      return res.json(user.toJSON());
    }

    const updated = store.updateUser(userId, patch);
    if (!updated) return res.status(404).json({ message: 'User not found.' });
    return res.json(store.toPublicUser(updated));
  } catch (err) {
    console.error('updateProfile error:', err);
    return res.status(500).json({ message: 'Server error updating profile.' });
  }
}

export async function updatePassword(req, res) {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters.' });
    }

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ message: 'User not found.' });

      const match = await user.comparePassword(currentPassword);
      if (!match) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }

      user.password = newPassword;
      await user.save();
      return res.json({ ok: true });
    }

    const user = store.findUserById(userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const match = bcrypt.compareSync(currentPassword, user.password);
    if (!match) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    store.updateUser(userId, { password: newPassword });
    return res.json({ ok: true });
  } catch (err) {
    console.error('updatePassword error:', err);
    return res.status(500).json({ message: 'Server error updating password.' });
  }
}
