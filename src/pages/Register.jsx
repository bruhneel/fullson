import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { register as registerApi } from '../api/authApi.js';
import { registerSchema } from '../schemas/authSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { GENDERS, GOALS } from '../utils/options.js';
import AuthShell from '../components/auth/AuthShell.jsx';
import PasswordInput from '../components/auth/PasswordInput.jsx';
import PasswordStrength from '../components/auth/PasswordStrength.jsx';
import { Button, Input, Select } from '../components/ui/index.js';

function SectionLabel({ n, children }) {
  return (
    <div className="flex items-center gap-2 pt-2 text-label-sm uppercase tracking-wide text-muted">
      <span className="grid h-5 w-5 place-items-center rounded-full bg-sage-soft text-label-xs text-accent">
        {n}
      </span>
      {children}
    </div>
  );
}

export default function Register() {
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const {
    register: field,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      age: '',
      gender: '',
      heightCm: '',
      weightKg: '',
      goal: '',
    },
  });

  const onSubmit = async (values) => {
    try {
      const res = await registerApi(values);
      setSession(res);
      toast.success(`Account created — welcome, ${res.user.name.split(' ')[0]}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Registration failed');
    }
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-mist px-3 py-1 text-label-sm text-accent">
            <UserPlus size={14} /> Biometric Registration
          </span>
          <h1 className="font-display text-headline-lg text-ink">Create your account</h1>
          <p className="text-body-md text-muted">Start tracking in under a minute.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <SectionLabel n={1}>Account credentials</SectionLabel>
          <Input label="Full name" placeholder="Aarav Sharma" error={errors.name?.message} {...field('name')} />
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@vitalsync.dev"
            error={errors.email?.message}
            {...field('email')}
          />
          <div className="space-y-1.5">
            <PasswordInput
              label="Password"
              autoComplete="new-password"
              helper="Min 8 characters, 1 uppercase, 1 number, 1 special character"
              error={errors.password?.message}
              {...field('password')}
            />
            <PasswordStrength value={watch('password')} />
          </div>
          <PasswordInput
            label="Confirm password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...field('confirmPassword')}
          />

          <SectionLabel n={2}>Body profile &amp; baseline</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Age" type="number" placeholder="28" error={errors.age?.message} {...field('age')} />
            <Select label="Gender" placeholder="Select" options={GENDERS} error={errors.gender?.message} {...field('gender')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Height (cm)" type="number" placeholder="178" error={errors.heightCm?.message} {...field('heightCm')} />
            <Input label="Weight (kg)" type="number" placeholder="74" error={errors.weightKg?.message} {...field('weightKg')} />
          </div>
          <Select label="Fitness goal" placeholder="Select a goal" options={GOALS} error={errors.goal?.message} {...field('goal')} />

          <Button type="submit" loading={isSubmitting} className="w-full">
            Create account
          </Button>
        </form>

        <p className="text-center text-body-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
