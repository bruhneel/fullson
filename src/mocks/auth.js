import { demoUsers, publicUser } from './users.js';
import { USER_KEY } from '../api/client.js';
import { DEFAULT_TARGETS } from '../utils/options.js';

// In-session user store (seeded with the demo accounts). New registrations + profile edits persist
// for the session so the flow visibly works; a reload resets to the seeds.
const users = [...demoUsers];

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));
const makeToken = (user) => `mock.${user.id}.${Date.now()}`;

function currentUserId() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))?.id || null;
  } catch {
    return null;
  }
}

export async function loginMock({ email, password }) {
  await delay();
  const user = users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user || user.password !== password) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }
  return { token: makeToken(user), user: publicUser(user) };
}

export async function registerMock(payload) {
  await delay();
  if (users.some((u) => u.email.toLowerCase() === String(payload.email).toLowerCase())) {
    const err = new Error('An account with this email already exists.');
    err.status = 409;
    throw err;
  }
  const { confirmPassword, ...rest } = payload;
  const user = {
    id: `u_${Date.now()}`,
    ...rest,
    dailyTargets: { ...DEFAULT_TARGETS },
    targetWeightKg: rest.weightKg,
    unitPreference: 'kg',
    favoriteActivityTypes: [],
  };
  users.push(user);
  return { token: makeToken(user), user: publicUser(user) };
}

// PUT /api/users/me — merge editable profile fields (incl. dailyTargets/targetWeightKg).
export async function updateProfileMock(patch) {
  await delay();
  const id = currentUserId();
  const user = users.find((u) => u.id === id);
  if (!user) throw new Error('Not signed in.');
  const { password, email, ...safe } = patch; // password never changes here; email handled below
  if (email) user.email = email;
  Object.assign(user, safe);
  return publicUser(user);
}

// PUT /api/users/me/password — verify current, then set new.
export async function updatePasswordMock({ currentPassword, newPassword }) {
  await delay();
  const id = currentUserId();
  const user = users.find((u) => u.id === id);
  if (!user) throw new Error('Not signed in.');
  if (user.password !== currentPassword) {
    const err = new Error('Current password is incorrect.');
    err.status = 400;
    throw err;
  }
  user.password = newPassword;
  return { ok: true };
}
