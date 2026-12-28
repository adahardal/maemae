// maemae service worker: only shows notifications. It does not cache anything,
// so the page always comes fresh from GitHub Pages (the app checks for new versions itself).
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.title || 'maemae', {
    body: d.body || '', icon: 'apple-touch-icon.png', badge: 'apple-touch-icon.png', data: {url: './'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true})
    .then(ws => ws.length ? ws[0].focus() : clients.openWindow(e.notification.data?.url || './')));
});
