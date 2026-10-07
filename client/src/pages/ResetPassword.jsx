import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { resetPassword } from '../api/authApi.js';
import { resetSchema } from '../schemas/authSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import AuthShell from '../components/auth/AuthShell.jsx';
import PasswordInput from '../components/auth/PasswordInput.jsx';
import PasswordStrength from '../components/auth/PasswordStrength.jsx';
import { Button } from '../components/ui/index.js';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const submit = async ({ password }) => {
    try {
      setSession(await resetPassword(token, password));
      toast.success('Password updated. You’re signed in.');
      navigate('/dashboard', { replace: true });
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not reset password');
    }
  };

  return (
    <AuthShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-headline-lg text-ink">Choose a new password</h1>
          <p className="text-body-md text-muted">You’ll be signed in as soon as it’s saved.</p>
        </div>

        {token ? (
          <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <PasswordInput label="New password" autoComplete="new-password" helper="Min 8 characters, 1 uppercase, 1 number, 1 special character" error={errors.password?.message} {...register('password')} />
              <PasswordStrength value={watch('password')} />
            </div>
            <PasswordInput label="Confirm new password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
            <Button type="submit" loading={isSubmitting} className="w-full">Save password</Button>
          </form>
        ) : (
          <p role="alert" className="text-body-md text-danger">This reset link is missing its token. Request a new one.</p>
        )}

        <p className="text-center text-body-sm text-muted">
          <Link to="/forgot-password" className="font-medium text-accent hover:underline">Request a new link</Link>
        </p>
      </div>
    </AuthShell>
  );
}
