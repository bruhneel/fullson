import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, Dumbbell, LogOut, Palette, ShieldCheck, SlidersHorizontal, Star, User } from 'lucide-react';
import { ACTIVITIES, UNITS } from '../utils/workout.js';
import { deleteAccount, exportData, updateProfile, updatePassword } from '../api/userApi.js';
import { profileSchema, targetsSchema, passwordChangeSchema } from '../schemas/authSchemas.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTheme } from '../hooks/useTheme.js';
import { GENDERS, GOALS } from '../utils/options.js';
import PageHeader from '../components/PageHeader.jsx';
import PasswordInput from '../components/auth/PasswordInput.jsx';
import PasswordStrength from '../components/auth/PasswordStrength.jsx';
import { Button, Card, ConfirmDialog, Input, Modal, PillTabs, Select, Toggle } from '../components/ui/index.js';
import { REMINDER_INTERVALS, useReminderSettings } from '../hooks/useWaterReminders.js';
import { cn } from '../utils/cn.js';

const MENU = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'targets', label: 'Daily Targets', icon: SlidersHorizontal },
  { id: 'training', label: 'Training', icon: Dumbbell },
  { id: 'password', label: 'Account & security', icon: ShieldCheck },
  { id: 'reminders', label: 'Reminders', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
];

function initials(name) {
  if (!name) return 'VS';
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export default function Profile() {
  const { user, updateUser, logout, setSession } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [section, setSection] = useState('profile');
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [reminders, saveReminders] = useReminderSettings();
  const [deleting, setDeleting] = useState(false); // modal open
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '', email: user?.email || '', age: user?.age ?? '',
      gender: user?.gender || '', heightCm: user?.heightCm ?? '', weightKg: user?.weightKg ?? '', goal: user?.goal || '',
      currentPassword: '',
    },
  });
  const targetsForm = useForm({
    resolver: zodResolver(targetsSchema),
    defaultValues: {
      waterMl: user?.dailyTargets?.waterMl ?? '', calories: user?.dailyTargets?.calories ?? '',
      sleepHours: user?.dailyTargets?.sleepHours ?? '', targetWeightKg: user?.targetWeightKg ?? '',
    },
  });
  const passwordForm = useForm({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  // The server only accepts a new email together with the current password.
  const emailChanged = (profileForm.watch('email') || '').trim().toLowerCase() !== (user?.email || '').toLowerCase();
  const saveProfile = async ({ currentPassword, ...v }) => {
    if (emailChanged && !currentPassword) {
      profileForm.setError('currentPassword', { message: 'Enter your current password to change your email' });
      return;
    }
    try {
      const updated = await updateProfile(emailChanged ? { ...v, currentPassword } : v);
      profileForm.resetField('currentPassword');
      updateUser(updated);
      toast.success('Profile updated');
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not update profile');
    }
  };
  const saveTargets = async (v) => {
    try {
      const patch = { dailyTargets: { waterMl: v.waterMl, calories: v.calories, sleepHours: v.sleepHours }, targetWeightKg: v.targetWeightKg };
      const updated = await updateProfile(patch);
      updateUser(updated);
      toast.success('Daily targets saved');
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not save targets');
    }
  };
  const savePrefs = async (patch, ok) => {
    const prev = { unitPreference: user?.unitPreference, favoriteActivityTypes: user?.favoriteActivityTypes };
    updateUser(patch);
    try {
      await updateProfile(patch);
      toast.success(ok);
    } catch (e) {
      updateUser(prev);
      toast.error(e?.response?.data?.message || e.message || 'Could not save preferences');
    }
  };
  const favorites = user?.favoriteActivityTypes || [];
  const toggleFavorite = (type) => savePrefs(
    { favoriteActivityTypes: favorites.includes(type) ? favorites.filter((t) => t !== type) : [...favorites, type] },
    'Favorites updated',
  );
  const savePassword = async (v) => {
    try {
      const res = await updatePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword });
      // The server signs out other devices; swap in this device's fresh token.
      if (res?.token) setSession({ token: res.token, user });
      toast.success('Password updated. Other devices were signed out.');
      passwordForm.reset();
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not update password');
    }
  };

  const toggleReminders = async (on) => {
    if (on) {
      if (!('Notification' in window)) return toast.error('This browser doesn’t support notifications');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return toast.error('Allow notifications for VitalSync in your browser settings first');
    }
    saveReminders({ enabled: on });
    toast.success(on ? 'Hydration reminders on' : 'Hydration reminders off');
  };

  const [exporting, setExporting] = useState(false);
  const downloadData = async () => {
    setExporting(true);
    try {
      await exportData();
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not export your data');
    } finally {
      setExporting(false);
    }
  };

  const removeAccount = async () => {
    setDeleteBusy(true);
    try {
      await deleteAccount(deletePassword);
      logout();
      toast.success('Your account and data were deleted');
      navigate('/', { replace: true });
    } catch (e) {
      toast.error(e?.response?.data?.message || e.message || 'Could not delete account');
      setDeleteBusy(false);
    }
  };

  const pf = profileForm.register;
  const tf = targetsForm.register;
  const wf = passwordForm.register;

  return (
    <div className="space-y-gutter">
      <PageHeader title="Profile & Settings" subtitle="Manage your health details, biometric parameters and account security." />

      <div className="grid gap-gutter lg:grid-cols-3">
        {/* Left: identity + menu */}
        <Card className="space-y-5 lg:col-span-1">
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-primary-deep text-headline-md font-semibold text-on-primary">{initials(user?.name)}</span>
            <div>
              <p className="font-display text-headline-sm text-ink">{user?.name}</p>
              <p className="text-body-sm text-muted">{user?.email}</p>
            </div>
            <span className="rounded-full bg-sage-mist px-3 py-1 text-label-xs text-accent">VitalSync member</span>
          </div>

          <nav className="space-y-1">
            {MENU.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-label-md transition-colors',
                  section === id ? 'bg-sage-soft text-accent font-semibold' : 'text-ink hover:bg-sage-mist',
                )}
              >
                <Icon size={16} className={section === id ? 'text-accent' : 'text-muted'} /> {label}
              </button>
            ))}
            <button type="button" onClick={() => setConfirmLogout(true)} className="flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-label-md text-danger hover:bg-danger/10">
              <LogOut size={16} /> Logout
            </button>
          </nav>
        </Card>

        {/* Right: active section */}
        <div className="lg:col-span-2">
          {section === 'profile' && (
            <Card title="Profile details">
              <form onSubmit={profileForm.handleSubmit(saveProfile)} className="space-y-4" noValidate>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Full name" error={profileForm.formState.errors.name?.message} {...pf('name')} />
                  <Input label="Email address" type="email" error={profileForm.formState.errors.email?.message} {...pf('email')} />
                </div>
                {emailChanged && (
                  <PasswordInput label="Current password" autoComplete="current-password" helper="Needed to change your email address" error={profileForm.formState.errors.currentPassword?.message} {...pf('currentPassword')} />
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input label="Age" type="number" error={profileForm.formState.errors.age?.message} {...pf('age')} />
                  <Select label="Gender" placeholder="Select" options={GENDERS} error={profileForm.formState.errors.gender?.message} {...pf('gender')} />
                  <Input label="Height (cm)" type="number" error={profileForm.formState.errors.heightCm?.message} {...pf('heightCm')} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Weight (kg)" type="number" step="0.1" error={profileForm.formState.errors.weightKg?.message} {...pf('weightKg')} />
                  <Select label="Fitness goal" placeholder="Select" options={GOALS} error={profileForm.formState.errors.goal?.message} {...pf('goal')} />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" loading={profileForm.formState.isSubmitting}>Save changes</Button>
                </div>
              </form>
            </Card>
          )}

          {section === 'targets' && (
            <Card title="Daily targets">
              <form onSubmit={targetsForm.handleSubmit(saveTargets)} className="space-y-4" noValidate>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Water (ml)" type="number" error={targetsForm.formState.errors.waterMl?.message} {...tf('waterMl')} />
                  <Input label="Calories (kcal)" type="number" error={targetsForm.formState.errors.calories?.message} {...tf('calories')} />
                  <Input label="Sleep (hours)" type="number" step="0.1" error={targetsForm.formState.errors.sleepHours?.message} {...tf('sleepHours')} />
                  <Input label="Target weight (kg)" type="number" step="0.1" error={targetsForm.formState.errors.targetWeightKg?.message} {...tf('targetWeightKg')} />
                </div>
                <p className="text-body-sm text-muted">These drive the goals on your Dashboard, Water, Nutrition, Sleep and Weight pages.</p>
                <div className="flex justify-end">
                  <Button type="submit" loading={targetsForm.formState.isSubmitting}>Save targets</Button>
                </div>
              </form>
            </Card>
          )}

          {section === 'training' && (
            <Card title="Training preferences">
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-label-md text-ink">Weight unit</p>
                    <p className="text-body-sm text-muted">Default for every Active Workout. Weights are stored in kg and converted for display.</p>
                  </div>
                  <PillTabs value={user?.unitPreference || 'kg'} onChange={(u) => savePrefs({ unitPreference: u }, `Weights shown in ${u}`)} tabs={UNITS.map((u) => ({ value: u, label: u }))} />
                </div>
                <div>
                  <p className="text-label-md text-ink">Favorite activities</p>
                  <p className="mb-3 text-body-sm text-muted">Pinned under the Favorites tab when starting a new session.</p>
                  <div className="flex flex-wrap gap-2">
                    {ACTIVITIES.map((a) => {
                      const on = favorites.includes(a.type);
                      const Icon = a.icon;
                      return (
                        <button key={a.type} type="button" aria-pressed={on} onClick={() => toggleFavorite(a.type)} className={cn('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-label-sm transition-colors', on ? 'border-primary bg-primary text-on-primary' : 'border-ink/10 bg-sage-mist text-ink hover:border-primary/40')}>
                          <Icon size={14} /> {a.label} {on && <Star size={12} fill="currentColor" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          )}

          {section === 'password' && (
            <Card title="Change password">
              <form onSubmit={passwordForm.handleSubmit(savePassword)} className="space-y-4" noValidate>
                <PasswordInput label="Current password" autoComplete="current-password" error={passwordForm.formState.errors.currentPassword?.message} {...wf('currentPassword')} />
                <div className="space-y-1.5">
                  <PasswordInput label="New password" autoComplete="new-password" helper="Min 8 characters, 1 uppercase, 1 number, 1 special character" error={passwordForm.formState.errors.newPassword?.message} {...wf('newPassword')} />
                  <PasswordStrength value={passwordForm.watch('newPassword')} />
                </div>
                <PasswordInput label="Confirm new password" autoComplete="new-password" error={passwordForm.formState.errors.confirmPassword?.message} {...wf('confirmPassword')} />
                <div className="flex justify-end">
                  <Button type="submit" loading={passwordForm.formState.isSubmitting}>Update password</Button>
                </div>
              </form>
            </Card>
          )}

          {section === 'password' && (
            <Card title="Your data" className="mt-gutter">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="max-w-md text-body-sm text-muted">Download everything you’ve logged (profile, workouts, routines, meals, water, sleep, weight and goals) as a JSON file.</p>
                <Button variant="secondary" loading={exporting} onClick={downloadData}>Download my data</Button>
              </div>
            </Card>
          )}

          {section === 'password' && (
            <Card title="Delete account" className="mt-gutter border-danger/20">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="max-w-md text-body-sm text-muted">Permanently delete your account and everything you’ve logged: workouts, routines, meals, water, sleep, weight and goals. This can’t be undone.</p>
                <Button variant="danger" onClick={() => setDeleting(true)}>Delete account</Button>
              </div>
            </Card>
          )}

          {section === 'reminders' && (
            <Card title="Hydration reminders">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-label-md text-ink">Remind me to drink water</p>
                    <p className="text-body-sm text-muted">A notification between 8 AM and 9 PM when you’re behind your daily target. Works while VitalSync is open in a tab or installed as an app. Saved to this device.</p>
                  </div>
                  <Toggle checked={reminders.enabled} onChange={toggleReminders} label="Hydration reminders" />
                </div>
                <Select
                  label="How often"
                  options={REMINDER_INTERVALS}
                  value={reminders.everyH}
                  disabled={!reminders.enabled}
                  onChange={(e) => saveReminders({ everyH: Number(e.target.value) })}
                />
              </div>
            </Card>
          )}

          {section === 'appearance' && (
            <Card title="Appearance">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-label-md text-ink">Theme</p>
                  <p className="text-body-sm text-muted">Switch between light and dark. Saved to this device.</p>
                </div>
                <PillTabs
                  value={theme}
                  onChange={setTheme}
                  tabs={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
                />
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={deleting}
        onClose={() => { setDeleting(false); setDeletePassword(''); }}
        title="Delete your account?"
        footer={(
          <>
            <Button variant="secondary" onClick={() => { setDeleting(false); setDeletePassword(''); }}>Cancel</Button>
            <Button variant="danger" loading={deleteBusy} disabled={!deletePassword} onClick={removeAccount}>Delete forever</Button>
          </>
        )}
      >
        <p className="mb-4 text-body-md text-muted">All of your data will be removed permanently. Enter your password to confirm.</p>
        <PasswordInput label="Password" autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
      </Modal>

      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title="Log out?"
        message="You’ll need to sign in again to access your dashboard."
        confirmLabel="Log out"
        onConfirm={() => { logout(); navigate('/login', { replace: true }); }}
      />
    </div>
  );
}
