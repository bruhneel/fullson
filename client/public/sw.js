// Minimal service worker: makes VitalSync installable and lets reminders show as system
// notifications. It deliberately caches nothing, so deploys and the Vite dev server are never stale.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// Tapping a reminder focuses an open VitalSync window, or opens one on the Water log.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/log/water';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      const win = wins.find((w) => new URL(w.url).origin === self.location.origin);
      return win ? win.focus().then((w) => w.navigate(url)) : self.clients.openWindow(url);
    }),
  );
});
