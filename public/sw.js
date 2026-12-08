const VERSION = 'playforge-v1';
const STATIC = VERSION + '-static';
const PAGES = VERSION + '-pages';
const CORE = ['/offline.html', '/playforge-logo.svg', '/favicon.svg', '/icons/pesp-icon-192.png',
  '/icons/pesp-icon-512.png', '/icons/pesp-maskable-512.png', '/icons/pesp-apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(STATIC).then(cache => cache.addAll(CORE.map(path => new Request(path, {cache: 'reload'})))));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'GET_UPGRADE_RECEIPT' && event.ports[0]) {
    event.waitUntil(caches.open(STATIC).then(async cache =>
      event.ports[0].postMessage(Boolean(await cache.match('/__playforge_upgrade__')))));
  }
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    if (keys.includes('delta-v2-static')) {
      const cache = await caches.open(STATIC);
      await cache.put('/__playforge_upgrade__', new Response('1'));
    }
    for (const key of keys) {
      if (/^(delta|playforge)-v\d+-(static|pages)$/.test(key) && key !== STATIC && key !== PAGES)
        await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

function publicPage(path) {
  return path === '/' || /^\/(eventos|torneos|en-vivo|clasificaciones|calendario|anuncios|instalar|qr|demo|display|overlay)(\/|$)/.test(path);
}

async function navigate(request) {
  const pages = await caches.open(PAGES);
  let response;
  try {
    response = await fetch(request);
  } catch {
    return await pages.match(request) || (await caches.open(STATIC)).match('/offline.html');
  }
  // Only an explicitly public HTML response can be replayed to a different session.
  if (response.ok && !response.redirected && response.headers.get('Content-Type')?.includes('text/html')
      && /\bpublic\b/i.test(response.headers.get('Cache-Control') || '')
      && !/private|no-store|no-cache/i.test(response.headers.get('Cache-Control') || '')
      && !/cookie|authorization|\*/i.test(response.headers.get('Vary') || '')) {
    try {
      await pages.put(request, response.clone());
      const keys = await pages.keys();
      if (keys.length > 30) await pages.delete(keys[0]);
    } catch { /* Storage limits must not interrupt an online navigation. */ }
  } else {
    await pages.delete(request);
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.search ||
      request.headers.get('Authorization') || request.headers.get('RSC')) return;
  if (request.mode === 'navigate' && publicPage(url.pathname)) {
    event.respondWith(navigate(request));
  } else if (CORE.includes(url.pathname)) {
    event.respondWith(caches.open(STATIC).then(async cache => await cache.match(request) || fetch(request)));
  }
});
