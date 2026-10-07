import { useEffect } from 'react';
import toast from 'react-hot-toast';

const MILESTONES = [7, 30, 100, 365];

// Celebrates each streak milestone once per user (remembered on this device).
export function useStreakMilestone(userId, streak) {
  useEffect(() => {
    if (!userId || !streak) return;
    const reached = MILESTONES.filter((m) => streak >= m).pop();
    if (!reached) return;
    const key = `vitalsync_streak_${userId}_${reached}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch {
      return; // storage blocked: skip rather than celebrate on every visit
    }
    toast.success(`${reached}-day streak! You’ve logged something every day for ${reached} days.`, { icon: '🔥', duration: 5000 });
  }, [userId, streak]);
}
