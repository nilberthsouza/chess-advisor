// Funciona offline: rede primeiro nas páginas, cache primeiro no restante.
const CACHE = 'chess-advisor-v3';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data)) return;
  e.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        e.data.map(async (url) => {
          if (!(await cache.match(url))) await cache.add(url).catch(() => {});
        }),
      ),
    ),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;
  // Nomes com hash (assets/) nunca mudam; o resto é revalidado na rede quando houver.
  const imutavel = new URL(request.url).pathname.includes('/assets/');
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const salvo = await cache.match(request, { ignoreVary: true });
      if (imutavel && salvo) return salvo;
      try {
        const resposta = await fetch(request);
        if (resposta.ok) await cache.put(request, resposta.clone());
        return resposta;
      } catch (erro) {
        if (salvo) return salvo;
        throw erro;
      }
    })(),
  );
});
