/* LearnBlox offline cache service worker.
   Uses relative URLs so the same file works at `/` and `/LearnBlox/`. */
const CACHE = 'learnblox-v2'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(['./', './index.html', './manifest.webmanifest', './favicon.svg', './favicon.png', './icon-192.png', './icon-512.png', './icon-192-maskable.png', './icon-512-maskable.png', './apple-touch-icon.png']),
    ),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request)
      try {
        const fresh = await fetch(request)
        if (fresh && fresh.ok) {
          cache.put(request, fresh.clone())
        }
        return fresh
      } catch {
        if (cached) return cached
        if (request.mode === 'navigate') {
          const fallback = (await cache.match('./index.html')) || (await cache.match('./'))
          if (fallback) return fallback
        }
        throw new Error('Offline and no cache match')
      }
    }),
  )
})
