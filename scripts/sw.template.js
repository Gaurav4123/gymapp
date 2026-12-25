// Saves every file of the app on the phone, so that it works without internet.
// The build fills in FILES: path -> hash. CORE is saved at once, the other exercises when they are first used.
// Only changed files are downloaded again.
const FILES = __FILES__
const CORE = __CORE__
const CACHE = 'gymapp'
const base = new URL('./', self.location).href
const keyOf = (path) => `${base}${path}?v=${FILES[path]}`

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const have = new Set((await cache.keys()).map((r) => r.url))
      const missing = CORE.filter((path) => !have.has(new URL(keyOf(path)).href))
      const next = async () => {
        for (let path = missing.pop(); path !== undefined; path = missing.pop()) {
          const response = await fetch(base + path, { cache: 'no-cache' })
          if (!response.ok) throw new Error(`${response.status} for ${path}`)
          await cache.put(keyOf(path), response)
        }
      }
      await Promise.all(Array.from({ length: 6 }, next))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const wanted = new Set(Object.keys(FILES).map((path) => new URL(keyOf(path)).href))
      for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request)
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = request.url.split(/[?#]/)[0]
  if (request.method !== 'GET' || !url.startsWith(base)) return
  const path = decodeURIComponent(url.slice(base.length)) || 'index.html'
  if (!Object.hasOwn(FILES, path)) return
  event.respondWith(
    caches
      .open(CACHE)
      .then(async (cache) => {
        const saved = await cache.match(keyOf(path))
        if (saved) return saved
        const response = await fetch(request)
        if (response.ok) event.waitUntil(cache.put(keyOf(path), response.clone()).catch(() => {}))
        return response
      }),
  )
})
