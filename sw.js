/* Public application files only. Account API responses never enter this cache. */
const PREFIX = 'quickbible-offline-' + encodeURIComponent(new URL(self.registration.scope).pathname) + '-';
const CACHE = PREFIX + 'v4';
const FILES = ['./', './index.html', './reader-store.js', './web.xml', './kjv.xml', './ref.csv',
    './apple-touch-icon.png', './favicon.ico', './clock.svg', './cog.svg', './copy.svg', './highlighter.svg',
    './left.svg', './lines.svg', './moon.svg', './person.svg', './play.svg', './random.svg', './reference.svg', './right.svg', './sun.svg', './versions.svg',
];
const PUBLIC_SDK = [
    'https://www.gstatic.com/firebasejs/7.2.1/firebase-app.js',
    'https://www.gstatic.com/firebasejs/7.2.1/firebase-auth.js',
    'https://www.gstatic.com/firebasejs/3.1.0/firebase-database.js'];
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
    const request = event.request, url = new URL(request.url);
    if (request.method !== 'GET') return;
    const appFile = url.origin === self.location.origin && FILES.some(file => new URL(file, self.registration.scope).pathname === url.pathname);
    const publicFont = ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname);
    const publicSDK = PUBLIC_SDK.includes(url.href);
    const navigation = request.mode === 'navigate' && url.origin === self.location.origin && url.pathname === new URL(self.registration.scope).pathname;
    if (!appFile && !publicFont && !publicSDK && !navigation) return;
    event.respondWith(caches.open(CACHE).then(async cache => {
        const cached = await cache.match(navigation ? './index.html' : request, { ignoreSearch: appFile });
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
        return response;
    }));
});
