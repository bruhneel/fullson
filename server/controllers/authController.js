import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { store } from '../storage/store.js';
import { signToken } from '../utils/jwt.js';

const GENDER_VALUES = ['male', 'female', 'other'];
const GOAL_VALUES = ['lose_weight', 'build_muscle', 'improve_endurance', 'maintain', 'general_fitness'];

export async function register(req, res) {
  try {
    const { name, email, password, age, gender, heightCm, weightKg, goal } = req.body;

    // Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters.' });
    }
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ message: 'A valid email is required.' });
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    if (!GENDER_VALUES.includes(gender)) {
      return res.status(400).json({ message: 'A valid gender is required.' });
    }
    if (!GOAL_VALUES.includes(goal)) {
      return res.status(400).json({ message: 'A valid fitness goal is required.' });
    }

    const ageNum = Number(age);
    const heightNum = Number(heightCm);
    const weightNum = Number(weightKg);

    if (isNaN(ageNum) || ageNum < 10 || ageNum > 100) {
      return res.status(400).json({ message: 'Age must be between 10 and 100.' });
    }
    if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) {
      return res.status(400).json({ message: 'Height must be between 100 and 250 cm.' });
    }
    if (isNaN(weightNum) || weightNum < 30 || weightNum > 300) {
      return res.status(400).json({ message: 'Weight must be between 30 and 300 kg.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check duplicate in MongoDB if active
    if (mongoose.connection.readyState === 1) {
      const existingMongo = await User.findOne({ email: normalizedEmail });
      if (existingMongo) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      const user = new User({
        name: name.trim(),
        email: normalizedEmail,
        password,
        gender,
        age: ageNum,
        heightCm: heightNum,
        weightKg: weightNum,
        goal,
        dailyTargets: { waterMl: 2500, calories: 2150, sleepHours: 8 },
        targetWeightKg: weightNum,
      });

      await user.save();
      const publicUser = user.toJSON();
      const token = signToken(user);
      return res.status(201).json({ token, user: publicUser });
    }

    // Otherwise use local datastore
    const existing = store.findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const created = store.createUser({
      name: name.trim(),
      email: normalizedEmail,
      password,
      gender,
      age: ageNum,
      heightCm: heightNum,
      weightKg: weightNum,
      goal,
      dailyTargets: { waterMl: 2500, calories: 2150, sleepHours: 8 },
      targetWeightKg: weightNum,
    });

    const publicUser = store.toPublicUser(created);
    const token = signToken(created);
    return res.status(201).json({ token, user: publicUser });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ message: 'Internal server error during registration.' });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const match = await user.comparePassword(password);
      if (!match) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const token = signToken(user);
      return res.status(200).json({ token, user: user.toJSON() });
    }

    // Local datastore
    const user = store.findUserByEmail(normalizedEmail);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const match = bcrypt.compareSync(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.status(200).json({ token, user: store.toPublicUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Internal server error during login.' });
  }
}
