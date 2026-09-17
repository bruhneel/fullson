import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck } from 'lucide-react';
import { login } from '../api/authApi.js';
import { loginSchema } from '../schemas/authSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { DEMO_PASSWORD, demoUsers } from '../mocks/users.js';
import AuthShell from '../components/auth/AuthShell.jsx';
import PasswordInput from '../components/auth/PasswordInput.jsx';
import { Button, Input } from '../components/ui/index.js';

export default function Login() {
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
    try {
      const res = await login(values);
      setSession(res);
      toast.success(`Welcome back, ${res.user.name.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Login failed');
    }
  };

  const fillDemo = (u) => {
    setValue('email', u.email);
    setValue('password', DEMO_PASSWORD);
    handleSubmit(doLogin)();
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-3 py-1 text-label-sm text-accent">
            <ShieldCheck size={14} /> Biometric Access Portal
          </span>
          <h1 className="font-display text-headline-lg text-ink">Welcome back</h1>
          <p className="text-body-md text-muted">
            Log in to continue your progress and view your live metrics.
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
            <button
              type="button"
              onClick={() => toast('Password recovery is not part of this demo.', { icon: 'ℹ️' })}
              className="text-accent hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full">
            Log in
          </Button>
        </form>

        <div className="flex items-center gap-3 text-label-xs uppercase tracking-widest text-muted">
          <span className="h-px flex-1 bg-ink/10" /> Or continue with <span className="h-px flex-1 bg-ink/10" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {['Google', 'Apple Health'].map((provider) => (
            <Button
              key={provider}
              variant="secondary"
              onClick={() => toast(`${provider} sign-in is coming soon.`, { icon: 'ℹ️' })}
            >
              {provider}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-label-xs uppercase tracking-widest text-muted">
          <span className="h-px flex-1 bg-ink/10" /> Demo accounts <span className="h-px flex-1 bg-ink/10" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {demoUsers.map((u) => (
            <Button key={u.id} variant="secondary" size="sm" onClick={() => fillDemo(u)}>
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
