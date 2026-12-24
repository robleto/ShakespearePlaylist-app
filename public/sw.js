/*
 * The passport's service worker. It keeps the book readable with a weak
 * or missing signal (a theatre lobby, a basement venue):
 *  - pages: network first, falling back to the last copy seen;
 *  - Next's hashed build files, fonts and artwork: cache first, since a
 *    given URL never changes;
 *  - the API, auth and anything cross-origin: untouched.
 * Stamps themselves live in localStorage and sync on their own.
 */
const VERSION = 'v2'
const PAGES = `pages-${VERSION}`
const ASSETS = `assets-${VERSION}`

// Keep the cover on hand, so an unvisited page offline still opens the book.
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        await (await caches.open(PAGES)).add('/')
      } catch {
        // Offline at install: the cover gets cached on the next visit.
      }
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, ASSETS])
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key)
      await self.clients.claim()
    })()
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req))
    return
  }
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/brand/') ||
    url.pathname.startsWith('/plates/') ||
    /\.(?:woff2?|png|jpe?g|svg|webp)$/.test(url.pathname)
  ) {
    event.respondWith(cacheFirst(req))
  }
})

async function networkFirst(req) {
  const cache = await caches.open(PAGES)
  try {
    const res = await fetch(req)
    if (res.ok) cache.put(req, res.clone())
    return res
  } catch {
    return (
      (await cache.match(req, { ignoreSearch: true })) ||
      (await cache.match('/')) ||
      new Response('You are offline, and this page has not been opened on this device yet.', {
        status: 503,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      })
    )
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(ASSETS)
  const hit = await cache.match(req)
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok) cache.put(req, res.clone())
  return res
}
