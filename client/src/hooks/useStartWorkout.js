import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { sessionsApi } from '../api/sessionsApi.js';
import { useAuth } from './useAuth.js';
import { buildActiveSession, loadActive, previousByExercise, saveActive } from '../utils/workout.js';

// The single entry point into the Active Workout flow. Used by the Start New Session page,
// the routine picker and the Workouts › Routines tab so every Start button behaves the same.
export function useStartWorkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [starting, setStarting] = useState(false);

  const start = async (routine = null, day = null) => {
    if (loadActive()) {
      toast('Resuming your in-progress workout.');
      navigate('/log/workouts/active');
      return;
    }
    setStarting(true);
    try {
      const sessions = await sessionsApi.list();
      saveActive(buildActiveSession({ routine, day, unit: user?.unitPreference || 'kg', previous: previousByExercise(sessions) }));
      navigate('/log/workouts/active');
    } catch (e) {
      toast.error(e?.message || 'Could not start workout');
    } finally {
      setStarting(false);
    }
  };

  return { start, starting };
}
