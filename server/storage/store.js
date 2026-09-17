import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const DEMO_PASSWORD = 'Demo@1234';

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function getInitialData() {
  const maleHash = hashPassword(DEMO_PASSWORD);
  const femaleHash = hashPassword(DEMO_PASSWORD);

  return {
    users: [
      {
        id: 'u_male',
        name: 'Aarav Sharma',
        email: 'demo.male@vitalsync.app',
        password: maleHash,
        gender: 'male',
        age: 28,
        heightCm: 178,
        weightKg: 74,
        goal: 'build_muscle',
        dailyTargets: { waterMl: 3000, calories: 2150, sleepHours: 8 },
        targetWeightKg: 78,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'u_female',
        name: 'Diya Nair',
        email: 'demo.female@vitalsync.app',
        password: femaleHash,
        gender: 'female',
        age: 26,
        heightCm: 165,
        weightKg: 58,
        goal: 'lose_weight',
        dailyTargets: { waterMl: 2500, calories: 1900, sleepHours: 8 },
        targetWeightKg: 55,
        createdAt: new Date().toISOString(),
      },
    ],
    workouts: [],
    meals: [],
    water: [],
    sleep: [],
    weight: [],
    goals: [],
  };
}

class Store {
  constructor() {
    this.data = null;
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      } else {
        this.data = getInitialData();
        this.save();
      }
    } catch (err) {
      console.error('Error reading db.json, initializing fresh data:', err);
      this.data = getInitialData();
      this.save();
    }
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving db.json:', err);
    }
  }

  // Users
  findUserByEmail(email) {
    if (!email) return null;
    return this.data.users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    ) || null;
  }

  findUserById(id) {
    if (!id) return null;
    return this.data.users.find((u) => u.id === id) || null;
  }

  createUser(userData) {
    const newUser = {
      id: `u_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      name: userData.name,
      email: userData.email.toLowerCase().trim(),
      password: userData.password.startsWith('$2') ? userData.password : hashPassword(userData.password),
      gender: userData.gender,
      age: Number(userData.age),
      heightCm: Number(userData.heightCm),
      weightKg: Number(userData.weightKg),
      goal: userData.goal,
      dailyTargets: userData.dailyTargets || { waterMl: 2500, calories: 2150, sleepHours: 8 },
      targetWeightKg: userData.targetWeightKg != null ? Number(userData.targetWeightKg) : Number(userData.weightKg),
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  updateUser(id, patch) {
    const user = this.findUserById(id);
    if (!user) return null;

    if (patch.name !== undefined) user.name = patch.name;
    if (patch.email !== undefined) user.email = patch.email.toLowerCase().trim();
    if (patch.age !== undefined) user.age = Number(patch.age);
    if (patch.gender !== undefined) user.gender = patch.gender;
    if (patch.heightCm !== undefined) user.heightCm = Number(patch.heightCm);
    if (patch.weightKg !== undefined) user.weightKg = Number(patch.weightKg);
    if (patch.goal !== undefined) user.goal = patch.goal;
    if (patch.targetWeightKg !== undefined) user.targetWeightKg = Number(patch.targetWeightKg);
    if (patch.dailyTargets !== undefined) {
      user.dailyTargets = { ...user.dailyTargets, ...patch.dailyTargets };
    }
    if (patch.password !== undefined) {
      user.password = patch.password.startsWith('$2') ? patch.password : hashPassword(patch.password);
    }

    this.save();
    return user;
  }

  toPublicUser(user) {
    if (!user) return null;
    const { password, ...rest } = user;
    return rest;
  }

  // Generic Resource CRUD
  getItems(collection, userId) {
    if (!this.data[collection]) this.data[collection] = [];
    return this.data[collection].filter((item) => item.userId === userId);
  }

  getItem(collection, id, userId) {
    if (!this.data[collection]) this.data[collection] = [];
    return this.data[collection].find((item) => item.id === id && item.userId === userId) || null;
  }

  createItem(collection, itemData, userId) {
    if (!this.data[collection]) this.data[collection] = [];
    const newItem = {
      id: `${collection[0]}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      ...itemData,
      userId,
      createdAt: new Date().toISOString(),
    };
    this.data[collection].push(newItem);
    this.save();
    return newItem;
  }

  updateItem(collection, id, itemData, userId) {
    if (!this.data[collection]) this.data[collection] = [];
    const index = this.data[collection].findIndex((item) => item.id === id && item.userId === userId);
    if (index === -1) return null;
    const updated = {
      ...this.data[collection][index],
      ...itemData,
      id,
      userId,
      updatedAt: new Date().toISOString(),
    };
    this.data[collection][index] = updated;
    this.save();
    return updated;
  }

  deleteItem(collection, id, userId) {
    if (!this.data[collection]) this.data[collection] = [];
    const index = this.data[collection].findIndex((item) => item.id === id && item.userId === userId);
    if (index === -1) return false;
    this.data[collection].splice(index, 1);
    this.save();
    return true;
  }
}

export const store = new Store();
