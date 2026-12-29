// Guarda la aplicación en el celular para que abra sin internet
const CAJA = "tienda-1";
const PAGINA = "./";
const PIEZAS = [
  "https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/ponyfill.js",
  "https://fastly.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/reader/zxing_reader.wasm",
  "https://cdn.jsdelivr.net/npm/@fontsource/lilita-one@5.3.1/index.css",
  "https://cdn.jsdelivr.net/npm/@fontsource/lilita-one@5.3.1/files/lilita-one-latin-400-normal.woff2",
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CAJA).then((caja) => caja.addAll([PAGINA, ...PIEZAS])));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const nombre of await caches.keys()) if (nombre !== CAJA) await caches.delete(nombre);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(abrirPagina());
  else if (PIEZAS.includes(e.request.url)) e.respondWith(abrirPieza(e.request));
});

// La página: primero la más nueva. Si no hay internet en 3 segundos, la guardada
async function abrirPagina() {
  const caja = await caches.open(CAJA);
  const guardada = await caja.match(PAGINA);
  const nueva = fetch(PAGINA, { cache: "no-cache" }).then(async (r) => {
    if (r.ok) await caja.put(PAGINA, r.clone());
    else if (guardada) return guardada;
    return r;
  });
  if (!guardada) return nueva;
  const espera = new Promise((listo) => setTimeout(() => listo(guardada), 3000));
  return Promise.race([nueva.catch(() => guardada), espera]);
}

// Las piezas nunca cambian: primero la guardada
async function abrirPieza(pedido) {
  const caja = await caches.open(CAJA);
  return (await caja.match(pedido.url)) || fetch(pedido.url);
}
