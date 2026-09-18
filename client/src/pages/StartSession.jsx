import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Star, X } from 'lucide-react';
import { sessionsApi } from '../api/sessionsApi.js';
import { updateProfile } from '../api/userApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { useFetch } from '../hooks/useFetch.js';
import { ACTIVITIES } from '../utils/workout.js';
import { cn } from '../utils/cn.js';
import RoutinePicker from '../components/RoutinePicker.jsx';
import { Card, EmptyState, Loader, PillTabs } from '../components/ui/index.js';

export default function StartSession() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState('all');
  const [picker, setPicker] = useState(false);
  const { data: sessions, loading } = useFetch(sessionsApi.list, []);
  const favorites = user?.favoriteActivityTypes || [];

  // Recent = distinct types in order of most recently logged.
  const recent = [...new Set((sessions || []).map((s) => s.type))];
  const shown = tab === 'all'
    ? ACTIVITIES
    : tab === 'recent'
      ? recent.map((t) => ACTIVITIES.find((a) => a.type === t)).filter(Boolean)
      : ACTIVITIES.filter((a) => favorites.includes(a.type));

  const toggleFavorite = async (type) => {
    const next = favorites.includes(type) ? favorites.filter((t) => t !== type) : [...favorites, type];
    updateUser({ favoriteActivityTypes: next });
    try {
      await updateProfile({ favoriteActivityTypes: next });
    } catch (e) {
      updateUser({ favoriteActivityTypes: favorites });
      toast.error('Could not update favorites');
    }
  };

  const choose = (a) => (a.strength ? setPicker(true) : navigate(`/log/workouts/new/${a.type}`));

  return (
    <div className="mx-auto max-w-2xl">
      <Card padded={false}>
        <div className="border-b border-ink/[0.06] p-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-label-sm text-muted">Workouts / New</span>
            <button type="button" onClick={() => navigate('/log/workouts')} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-sage-mist text-muted hover:text-ink"><X size={16} /></button>
          </div>
          <h1 className="font-display text-headline-md text-ink">Start New Session</h1>
          <p className="text-body-sm text-muted">What are you doing today?</p>
          <PillTabs
            size="sm"
            className="mt-4"
            value={tab}
            onChange={setTab}
            tabs={[{ value: 'all', label: `All (${ACTIVITIES.length})` }, { value: 'recent', label: 'Recent' }, { value: 'favorites', label: 'Favorites' }]}
          />
        </div>

        <div className="p-6">
          {loading && tab === 'recent' ? (
            <Loader block label="Loading recent…" />
          ) : shown.length === 0 ? (
            <EmptyState title={tab === 'recent' ? 'Nothing logged yet' : 'No favorites yet'} description={tab === 'recent' ? 'Your most recently logged activity types will appear here.' : 'Tap the star on an activity to pin it here.'} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shown.map((a) => {
                const Icon = a.icon;
                const fav = favorites.includes(a.type);
                return (
                  <div key={a.type} className={cn('relative rounded-card border bg-card transition-colors hover:bg-sage-mist/60', a.strength ? 'border-primary bg-sage-mist/40' : 'border-ink/[0.08]')}>
                    <button type="button" onClick={() => choose(a)} className="flex w-full flex-col items-start p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-card">
                      <span className={cn('mb-2.5 grid h-10 w-10 place-items-center rounded', a.strength ? 'bg-primary text-on-primary' : 'bg-sage-mist text-accent')}><Icon size={20} /></span>
                      <span className={cn('text-label-md font-semibold', a.strength ? 'text-accent' : 'text-ink')}>{a.label}</span>
                      {a.strength ? (
                        <span className="mt-1 rounded-sm bg-sage-soft px-2 py-0.5 text-label-xs text-accent">✦ {a.descriptor}</span>
                      ) : (
                        <span className="mt-1 text-label-xs text-muted">{a.descriptor}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(a.type)}
                      aria-label={fav ? `Remove ${a.label} from favorites` : `Add ${a.label} to favorites`}
                      aria-pressed={fav}
                      className={cn('absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full transition-colors', fav ? 'text-primary' : 'text-muted/60 hover:text-muted')}
                    >
                      <Star size={15} fill={fav ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 border-t border-ink/[0.06] pt-5">
            <button type="button" onClick={() => setPicker(true)} className="inline-flex items-center gap-1.5 text-label-sm font-semibold text-accent hover:underline">
              Or start directly from a saved routine <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </Card>

      <RoutinePicker open={picker} onClose={() => setPicker(false)} />
    </div>
  );
}
