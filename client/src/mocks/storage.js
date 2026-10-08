import { demoUsers, publicUser } from './users.js';
import { readSession } from '../utils/session.js';

export const USERS_KEY = 'vitalsync_users';

// Fail visibly on storage errors instead of reporting a successful, unsaved registration/log.
export function readJson(key, fallback) {
  const raw = localStorage.getItem(key);
  return raw === null ? fallback : JSON.parse(raw);
}

export function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function readUsers() {
  const users = readJson(USERS_KEY, []);
  return [...users, ...demoUsers.filter((demo) => !users.some((u) => u.id === demo.id))];
}

// Only these fixed IDs are demos. A name, gender or profile goal never opts in.
export const isDemoUser = (user) => demoUsers.some((demo) => demo.id === user.id);

export function currentUser() {
  const { token, user } = readSession();
  if (!user || !token.startsWith(`mock.${user.id}.`)) return null;
  const account = readUsers().find((u) => u.id === user.id);
  return account ? publicUser(account) : null;
}

export function requireUser() {
  const user = currentUser();
  if (!user) throw new Error('Not signed in.');
  return user;
}

// Capture the caller before latency; a pending write must never move to a new user.
export async function userAfterDelay(ms = 300) {
  const user = requireUser();
  const token = readSession().token;
  await new Promise((resolve) => setTimeout(resolve, ms));
  if (readSession().token !== token) throw new Error('Session changed. Please try again.');
  return user;
}
