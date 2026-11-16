// Session keys are separate from persistent accounts and per-user fitness records.
export const TOKEN_KEY = 'vitalsync_token';
export const USER_KEY = 'vitalsync_user';
export const SESSION_CHANGED = 'vitalsync:session-changed';
export const DATA_CHANGED = 'vitalsync:data-changed';

// "Remember me" on keeps the session in localStorage; off keeps it in sessionStorage, which the
// browser drops when the tab closes. (sessionStorage is absent in the node tests.)
const stores = () => (typeof sessionStorage === 'undefined' ? [localStorage] : [localStorage, sessionStorage]);
const holder = () => stores().find((s) => s.getItem(TOKEN_KEY)) || localStorage;
const wipe = (s) => { s.removeItem(TOKEN_KEY); s.removeItem(USER_KEY); };

export function readSession() {
  try {
    const store = holder();
    const token = store.getItem(TOKEN_KEY);
    const user = JSON.parse(store.getItem(USER_KEY));
    return token && user?.id ? { token, user } : { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
}

// `remember` is only passed at login; every other write keeps the session where it already lives.
export function writeSession({ token, user }, remember) {
  const all = stores();
  const target = remember === undefined ? holder() : remember ? localStorage : all[all.length - 1];
  all.filter((s) => s !== target).forEach(wipe);
  target.setItem(USER_KEY, JSON.stringify(user));
  target.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(SESSION_CHANGED));
}

export function clearSession() {
  stores().forEach(wipe);
  window.dispatchEvent(new Event(SESSION_CHANGED));
}

export function userStorageKey(prefix) {
  const { user } = readSession();
  return user ? `${prefix}:${user.id}` : null;
}
