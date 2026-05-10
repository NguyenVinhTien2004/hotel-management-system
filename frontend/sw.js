// Service Worker - Network First, không cache HTML
const CACHE_NAME = 'cay-dua-hotel-v3';

// Chỉ cache assets tĩnh (ảnh, font) - KHÔNG cache HTML/CSS/JS
const STATIC_ASSETS = [
  '/images/icon-192.png',
  '/images/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    // Xóa tất cả cache cũ
    caches.keys().then(keys =>
      Promise.all(keys.map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API requests: luôn lấy từ network, không cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // HTML files: luôn lấy từ network (không cache)
  if (event.request.destination === 'document' || url.pathname.endsWith('.html') || url.pathname === '/') {
    event.respondWith(fetch(event.request));
    return;
  }

  // CSS/JS files: luôn lấy từ network (không cache)
  if (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Ảnh: cache-first
  if (event.request.destination === 'image') {
    event.respondWith(
      caches.match(event.request).then(cached => {
        return cached || fetch(event.request).then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        });
      })
    );
    return;
  }

  // Còn lại: network first
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
