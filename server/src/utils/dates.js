import { AsyncLocalStorage } from 'node:async_hooks';

const pad = (n) => String(n).padStart(2, '0');

export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// The caller's IANA time zone for the current request (set from the X-Time-Zone header in app.js).
// "Today" must be the user's calendar day, not the server's: hosted servers usually run on UTC.
export const requestZone = new AsyncLocalStorage();

// Today's YYYY-MM-DD in `timeZone`, or null if the zone is missing/unknown.
function todayIn(timeZone) {
  if (!timeZone) return null;
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return null;
  }
}

// YYYY-MM-DD for N days ago (0 = today) in the requester's zone, else the server's local time.
export function isoDaysAgo(n) {
  const today = todayIn(requestZone.getStore());
  if (today) {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - n);
    return d.toISOString().slice(0, 10);
  }
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return toISODate(d);
}

export const weekday = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

// Every YYYY-MM-DD from `from` to `to` inclusive.
export function listDays(from, to) {
  const out = [];
  const d = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (d <= end) {
    out.push(toISODate(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}
