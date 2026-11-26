// Retire the old cache so authentication and API responses always reach the server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('find360-')).map(key => caches.delete(key)));
    await self.clients.claim();
})()));
