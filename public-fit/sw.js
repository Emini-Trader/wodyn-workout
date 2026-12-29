// Service worker planu Fit (zastępuje public/sw.js tylko w tym wariancie).
// Różnice: przy instalacji pobiera od razu całą aplikację i wszystkie ilustracje, więc offline działa po pierwszym uruchomieniu.
// Po zmianie któregokolwiek obrazu podbij wersję – ilustracje są serwowane z cache bez odświeżania w tle.
const CACHE = 'wodyn-fit-v2'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg']
const IMAGES = [
  ...['A', 'B', 'C1', 'C2', 'D1', 'D2', 'E1', 'E2'].map((code) => `/exercises/fit-a-${code}.webp`),
  ...['A', 'B', 'C1', 'C2', 'D1', 'D2', 'E1', 'E2'].map((code) => `/exercises/fit-b-${code}.webp`),
]

async function install() {
  // nazwy plików JS i CSS mają hash z builda – odczytujemy je z aktualnego HTML
  const res = await fetch('/index.html', { cache: 'no-cache' })
  if (!res.ok) throw new Error(`index.html: ${res.status}`)
  const assets = (await res.text()).match(/\/assets\/[^"]+/g) ?? []
  const cache = await caches.open(CACHE)
  // addAll zapisuje wszystko albo nic: przy błędzie zostaje poprzednia wersja, a instalacja ponowi się przy następnym otwarciu
  await cache.addAll([...SHELL, ...assets, ...IMAGES].map((url) => new Request(url, { cache: 'no-cache' })))
  await self.skipWaiting()
}

self.addEventListener('install', (e) => e.waitUntil(install()))

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  const fromNetwork = (key) =>
    fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone()
        e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)))
      }
      return res
    })

  // HTML: najpierw sieć (świeża wersja), przy braku zasięgu – kopia z cache
  if (req.mode === 'navigate') {
    e.respondWith(fromNetwork('/index.html').catch(() => caches.match('/index.html')))
    return
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      // pliki z hashem w nazwie i ilustracje: z cache, bez żądania do sieci
      if (hit && /^\/(assets|exercises)\//.test(url.pathname)) return hit
      // pozostałe zasoby statyczne: cache, a w tle aktualizacja
      const net = fromNetwork(req)
      if (!hit) return net
      e.waitUntil(net.catch(() => {}))
      return hit
    }),
  )
})
