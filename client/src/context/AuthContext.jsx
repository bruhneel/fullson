import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY, USER_KEY, SESSION_CHANGED, readSession, writeSession, clearSession } from '../utils/session.js';
import { currentUser, USERS_KEY } from '../mocks/storage.js';

export const AuthContext = createContext(null);
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

function restoreSession() {
  const session = readSession();
  if (!USE_MOCK || !session.token) return session;
  // An old in-memory registration has no persistent credential record; don't invent an account.
  try {
    const user = currentUser();
    return user ? { ...session, user } : { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [{ token, user }, setState] = useState(restoreSession);

  const setSession = useCallback((session, remember) => {
    writeSession(session, remember);
    setState(session);
  }, []);

  const updateUser = useCallback((patch) => {
    const session = readSession();
    if (session.user && (!patch.id || patch.id === session.user.id)) {
      const next = { ...session, user: { ...session.user, ...patch } };
      writeSession(next);
      setState(next);
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setState({ token: null, user: null });
  }, []);

  useEffect(() => {
    const sync = () => setState(restoreSession());
    const onStorage = (e) => {
      if (e.key === null || [TOKEN_KEY, USER_KEY, USERS_KEY].includes(e.key)) sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(SESSION_CHANGED, sync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(SESSION_CHANGED, sync);
    };
  }, []);

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token && user), setSession, updateUser, logout }),
    [token, user, setSession, updateUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
