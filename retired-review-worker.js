/* Remove only the retired preview worker/cache and send its open pages to production. */
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
    const path = new URL(self.registration.scope).pathname;
    if (path !== '/kjv-review/') return;
    const prefix = 'quickbible-offline-' + encodeURIComponent(path) + '-';
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix)).map(key => caches.delete(key)));
    await self.registration.unregister();
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await Promise.all(windows.filter(client => new URL(client.url).pathname.startsWith(path)).map(client => client.navigate('/')));
})()));
