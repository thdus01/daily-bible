// 인터넷이 없어도 앱이 열리도록 파일을 보관합니다. 읽은 기록은 여기서 다루지 않습니다.
const CACHE = 'bible-reading-v1'
const FONT_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const page = await fetch('/', { cache: 'reload' })
      const html = await page.clone().text()
      await cache.put('/', page)
      const assets = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll([...new Set(assets)])
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})

// 화면은 늘 최신을 먼저 받고, 연결이 안 될 때만 보관한 것을 씁니다.
async function page(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put('/', response.clone())
    return response
  } catch {
    return (await cache.match('/')) || Response.error()
  }
}

// 이름에 버전이 들어 있는 파일과 글꼴은 보관한 것을 먼저 씁니다.
async function file(request) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate' && url.origin === location.origin) event.respondWith(page(request))
  else if (url.origin === location.origin || FONT_HOSTS.includes(url.hostname)) event.respondWith(file(request))
})
