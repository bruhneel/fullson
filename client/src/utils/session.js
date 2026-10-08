// Session keys are separate from persistent accounts and per-user fitness records.
export const TOKEN_KEY = 'vitalsync_token';
export const USER_KEY = 'vitalsync_user';
export const SESSION_CHANGED = 'vitalsync:session-changed';
export const DATA_CHANGED = 'vitalsync:data-changed';

export function readSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem(USER_KEY));
    return token && user?.id ? { token, user } : { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
}

export function writeSession({ token, user }) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(SESSION_CHANGED));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(SESSION_CHANGED));
}

export function userStorageKey(prefix) {
  const { user } = readSession();
  return user ? `${prefix}:${user.id}` : null;
}
