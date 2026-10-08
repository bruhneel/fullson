import { publicUser } from './users.js';
import { USERS_KEY, readUsers, writeJson, userAfterDelay } from './storage.js';
import { DEFAULT_TARGETS } from '../utils/options.js';

const normalizeEmail = (email) => String(email).trim().toLowerCase();
const makeToken = (user) => `mock.${user.id}.${crypto.randomUUID()}`;
const conflict = () => Object.assign(new Error('An account with this email already exists.'), { status: 409 });

// Browser-local offline authentication. Persist a salted verifier, never a new user's password.
async function passwordRecord(password, salt = crypto.randomUUID()) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 210000, hash: 'SHA-256' }, key, 256);
  return { salt, hash: Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('') };
}

async function matchesPassword(user, password) {
  if (user.auth) return (await passwordRecord(password, user.auth.salt)).hash === user.auth.hash;
  return user.password === password; // built-in demo credentials only
}

export async function loginMock({ email, password }) {
  const user = readUsers().find((u) => normalizeEmail(u.email) === normalizeEmail(email));
  if (!user || !(await matchesPassword(user, password))) {
    throw Object.assign(new Error('Invalid email or password.'), { status: 401 });
  }
  return { token: makeToken(user), user: publicUser(user) };
}

export async function registerMock(payload) {
  const email = normalizeEmail(payload.email);
  const auth = await passwordRecord(payload.password);
  const users = readUsers();
  if (users.some((u) => normalizeEmail(u.email) === email)) throw conflict();
  const { name, age, gender, heightCm, weightKg, goal } = payload;
  const user = {
    id: `u_${crypto.randomUUID()}`, email, auth, name, age, gender, heightCm, weightKg, goal,
    dailyTargets: { ...DEFAULT_TARGETS },
    targetWeightKg: weightKg,
    unitPreference: 'kg',
    favoriteActivityTypes: [],
  };
  writeJson(USERS_KEY, [...users, user]);
  return { token: makeToken(user), user: publicUser(user) };
}

export async function updateProfileMock(patch) {
  const current = await userAfterDelay();
  const users = readUsers();
  const user = users.find((u) => u.id === current.id);
  const email = patch.email === undefined ? user.email : normalizeEmail(patch.email);
  if (users.some((u) => u.id !== user.id && normalizeEmail(u.email) === email)) throw conflict();
  const fields = ['name', 'age', 'gender', 'heightCm', 'weightKg', 'goal', 'dailyTargets', 'targetWeightKg', 'unitPreference', 'favoriteActivityTypes'];
  for (const key of fields) if (patch[key] !== undefined) user[key] = patch[key];
  user.email = email;
  writeJson(USERS_KEY, users);
  return publicUser(user);
}

export async function updatePasswordMock({ currentPassword, newPassword }) {
  const current = await userAfterDelay();
  const user = readUsers().find((u) => u.id === current.id);
  if (!(await matchesPassword(user, currentPassword))) {
    throw Object.assign(new Error('Current password is incorrect.'), { status: 400 });
  }
  const auth = await passwordRecord(newPassword);
  const users = readUsers();
  const account = users.find((u) => u.id === current.id);
  account.auth = auth;
  delete account.password;
  writeJson(USERS_KEY, users);
  return { ok: true };
}
