import { useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { login } from '../api/authApi.js';
import { loginSchema } from '../schemas/authSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { DEMO_PASSWORD, demoUsers } from '../mocks/users.js';
import AuthShell from '../components/auth/AuthShell.jsx';
import PasswordInput from '../components/auth/PasswordInput.jsx';
import { Button, Input } from '../components/ui/index.js';

const DEMO_EMAILS = new Set(demoUsers.map(({ email }) => email));

export default function Login() {
  const pending = useRef(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const {
    register: field,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  const doLogin = async (values) => {
    if (pending.current) return;
    pending.current = true;
    try {
      const res = await login(values);
      setSession(res, Boolean(values.remember));
      toast.success(`Welcome back, ${res.user.name.split(' ')[0]}!`);
      navigate(DEMO_EMAILS.has(values.email.toLowerCase()) ? '/dashboard' : from, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Login failed');
    } finally {
      pending.current = false;
    }
  };

  const fillDemo = (u) => {
    if (pending.current || isSubmitting) return;
    setValue('email', u.email);
    setValue('password', DEMO_PASSWORD);
    handleSubmit(doLogin)();
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-headline-lg text-ink">Welcome back</h1>
          <p className="text-body-md text-muted">
            Log in to pick up where you left off.
          </p>
        </div>

        <form onSubmit={handleSubmit(doLogin)} className="space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@vitalsync.dev"
            error={errors.email?.message}
            {...field('email')}
          />
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            placeholder="••••••••"
            helper="8+ characters"
            error={errors.password?.message}
            {...field('password')}
          />

          <div className="flex items-center justify-between text-body-sm">
            <label className="flex items-center gap-2 text-muted">
              <input type="checkbox" className="h-4 w-4 accent-primary" {...field('remember')} />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-accent hover:underline">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full">
            Log in
          </Button>
        </form>

        <Link to="/admin/login" className="block text-center text-body-sm font-medium text-accent hover:underline">Admin sign-in</Link>

        <div className="flex items-center gap-3 text-label-xs uppercase tracking-widest text-muted">
          <span className="h-px flex-1 bg-ink/10" /> Demo accounts <span className="h-px flex-1 bg-ink/10" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {demoUsers.map((u) => (
            <Button key={u.id} variant="secondary" size="sm" disabled={isSubmitting} onClick={() => fillDemo(u)}>
              {u.gender === 'male' ? '♂' : '♀'} {u.name.split(' ')[0]}
            </Button>
          ))}
        </div>

        <p className="text-center text-body-sm text-muted">
          Don’t have an account?{' '}
          <Link to="/register" className="font-medium text-accent hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
