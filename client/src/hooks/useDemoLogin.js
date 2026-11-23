import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { login } from '../api/authApi.js';
import { DEMO_PASSWORD, demoUsers } from '../mocks/users.js';
import { useAuth } from './useAuth.js';

// One-click sign-in to the seeded demo account (the same one the login page's demo buttons use).
export function useDemoLogin() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      setSession(await login({ email: demoUsers[0].email, password: DEMO_PASSWORD }));
      navigate('/dashboard');
    } catch (e) {
      toast.error(e?.response?.data?.message || 'The demo is unavailable right now.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return { start, busy };
}
