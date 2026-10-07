import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MailCheck } from 'lucide-react';
import { forgotPassword } from '../api/authApi.js';
import { forgotSchema } from '../schemas/authSchemas.js';
import AuthShell from '../components/auth/AuthShell.jsx';
import { Button, Input } from '../components/ui/index.js';

export default function ForgotPassword() {
  const [sentTo, setSentTo] = useState(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const submit = async ({ email }) => {
    try {
      await forgotPassword(email);
      setSentTo(email);
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not send the reset link');
    }
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-headline-lg text-ink">Reset your password</h1>
          <p className="text-body-md text-muted">Enter your account email and we’ll send you a link to choose a new password.</p>
        </div>

        {sentTo ? (
          <div role="status" className="flex gap-3 rounded-card bg-sage-mist p-4">
            <MailCheck size={20} className="mt-0.5 shrink-0 text-accent" />
            <p className="text-body-md text-ink">
              If an account exists for <strong>{sentTo}</strong>, a reset link is on its way. It expires in 30 minutes.
              {import.meta.env.DEV && <span className="mt-1 block text-body-sm text-muted">Dev mode: the link is printed in the server console.</span>}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
            <Input label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
            <Button type="submit" loading={isSubmitting} className="w-full">Send reset link</Button>
          </form>
        )}

        <p className="text-center text-body-sm text-muted">
          Remembered it? <Link to="/login" className="font-medium text-accent hover:underline">Back to log in</Link>
        </p>
      </div>
    </AuthShell>
  );
}
