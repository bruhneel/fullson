import { useEffect, useState } from 'react';
import { getDashboard } from '../api/dashboardApi.js';

const KEY = 'vitalsync_water_reminders';
const LAST = 'vitalsync_water_reminded_at';
const DAY = { from: 8, to: 21 }; // only remind between 08:00 and 21:00 local time

export const REMINDER_INTERVALS = [
  { value: 1, label: 'Every hour' },
  { value: 2, label: 'Every 2 hours' },
  { value: 3, label: 'Every 3 hours' },
];

const read = () => {
  try { return { enabled: false, everyH: 2, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { enabled: false, everyH: 2 }; }
};

// Device-level reminder settings (stored in localStorage, like the theme).
export function useReminderSettings() {
  const [settings, setSettings] = useState(read);
  const save = (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  };
  return [settings, save];
}

// Checks once a minute and, when a reminder is due and today's water is below target, shows a
// system notification. ponytail: runs only while VitalSync is open (a tab or the installed app);
// reminders with the app fully closed need Web Push from the server.
export function useWaterReminders() {
  useEffect(() => {
    if (!('Notification' in window)) return undefined;
    const tick = async () => {
      const { enabled, everyH } = read();
      const now = new Date();
      if (!enabled || Notification.permission !== 'granted') return;
      if (now.getHours() < DAY.from || now.getHours() >= DAY.to) return;
      if (now - Number(localStorage.getItem(LAST) || 0) < everyH * 3600_000) return;
      localStorage.setItem(LAST, String(now.getTime()));
      try {
        const { healthStats: { water } } = await getDashboard();
        if (water.value >= water.goal) return;
        const reg = await navigator.serviceWorker?.getRegistration();
        const body = `${water.value.toLocaleString()} of ${water.goal.toLocaleString()} ml so far today.`;
        const opts = { body, icon: '/icon-192.png', tag: 'water', data: { url: '/log/water' } };
        if (reg) reg.showNotification('Time for some water', opts);
        else new Notification('Time for some water', opts);
      } catch { /* offline or signed out: skip this one */ }
    };
    const id = setInterval(tick, 60_000);
    tick();
    return () => clearInterval(id);
  }, []);
}
