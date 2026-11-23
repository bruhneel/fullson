import { useEffect, useRef, useState } from 'react';
import { Activity, BarChart3, ClipboardList, LayoutDashboard, Settings, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button, Card, Input } from '../components/ui/index.js';
import PasswordInput from '../components/auth/PasswordInput.jsx';
import { adminApi, adminError, ADMIN_SESSION_EXPIRED } from './api.js';

const navigation = [
  ['', 'Overview', LayoutDashboard],
  ['users', 'Accounts', Users],
  ['analytics', 'Analytics', BarChart3],
  ['intelligence', 'Intelligence', Sparkles],
  ['audit', 'Audit log', ClipboardList],
  ['settings', 'Settings', Settings],
];

export function AdminLogin() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      await adminApi.post('/login', { email, password });
      const from = location.state?.from;
      navigate(typeof from === 'string' && from.startsWith('/admin') ? from : '/admin', { replace: true });
    } catch (err) {
      setError(adminError(err));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-5">
      <Card className="w-full max-w-md !p-8">
        <ShieldCheck size={36} className="mb-4 text-accent" aria-hidden="true" />
        <h1 className="font-display text-display-sm text-ink">Administrator sign-in</h1>
        <p className="mb-6 mt-2 text-muted">Use your dedicated VitalSync administrator credentials.</p>
        <form onSubmit={submit} className="space-y-4">
          <Input type="email" name="email" label="Work email" autoComplete="username" required />
          <PasswordInput name="password" label="Password" autoComplete="current-password" required />
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button type="submit" loading={busy} className="w-full">Sign in to administration</Button>
        </form>
        <Link className="mt-5 inline-block text-accent hover:underline" to="/login">Back to member sign-in</Link>
      </Card>
    </main>
  );
}

export function AdminShell() {
  const [state, setState] = useState({ loading: true });
  const [messages, setMessages] = useState([]);
  const [signingOut, setSigningOut] = useState(false);
  const [retry, setRetry] = useState(0);
  const location = useLocation();

  useEffect(() => {
    const request = new AbortController();
    const expire = () => setState({ denied: true });
    window.addEventListener(ADMIN_SESSION_EXPIRED, expire);
    adminApi.get('/me', { signal: request.signal }).then(({ data }) => setState({ admin: data })).catch((error) => {
      if (request.signal.aborted) return;
      if ([401, 403].includes(error.response?.status)) expire();
      else setState({ error });
    });
    return () => {
      request.abort();
      window.removeEventListener(ADMIN_SESSION_EXPIRED, expire);
    };
  }, [retry]);

  async function signOut() {
    setSigningOut(true);
    try {
      await adminApi.post('/logout');
      setState({ denied: true });
    } catch (error) {
      toast.error(adminError(error));
    } finally {
      setSigningOut(false);
    }
  }

  if (state.denied) return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
  if (!state.admin) return (
    <main className="grid min-h-screen place-items-center bg-canvas p-5">
      <Card>
        {state.error ? (
          <div className="space-y-4">
            <p role="alert" className="text-danger">{adminError(state.error)}</p>
            <Button onClick={() => { setState({ loading: true }); setRetry(retry + 1); }}>Retry</Button>
          </div>
        ) : <p role="status">Checking administrator session…</p>}
      </Card>
    </main>
  );
  return (
    <div className="min-h-screen bg-canvas text-ink lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="border-b border-ink/10 bg-card p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:p-5">
        <div className="mb-4 flex items-center gap-2 lg:mb-8">
          <Activity size={24} className="text-accent" aria-hidden="true" />
          <strong className="font-display text-lg">VitalSync Admin</strong>
        </div>
        <nav aria-label="Administration" className="flex flex-wrap gap-1 lg:flex-col">
          {navigation.map(([path, label, Icon]) => (
            <NavLink key={label} to={'/admin' + (path ? '/' + path : '')} end={!path}
              className={({ isActive }) => 'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ' +
                (isActive ? 'bg-primary-dark text-on-primary' : 'text-muted hover:bg-sage-mist hover:text-ink')}>
              <Icon size={17} aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4 lg:mt-auto lg:block">
          <p className="break-all text-sm text-muted lg:mb-3">{state.admin.email}</p>
          <Button variant="secondary" size="sm" loading={signingOut} onClick={signOut}>Sign out</Button>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-[90rem] space-y-6 p-4 sm:p-7 lg:p-9">
        <Outlet context={{ admin: state.admin, messages, setMessages }} />
      </main>
    </div>
  );
}
