/* Service worker Admin Gudang Arsip — membuat aplikasi bisa dibuka tanpa sinyal */
const CACHE="gudang-arsip-2026-12-06-v10";
const FILES=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return;   // data ke Google tidak disentuh
  if(u.pathname.endsWith("app-template.txt"))return;                 // template untuk file HTML: selalu langsung dari internet
  if(u.pathname.includes("/dashboard-gbu/"))return;                  // Dashboard GBU (folder terpisah): tidak disimpan oleh aplikasi arsip
  if(u.pathname.includes("/kasir-warung/"))return;                   // Kasir Warung (folder terpisah, punya service worker sendiri)
  // Halaman: ambil versi terbaru dari internet, kalau gagal pakai simpanan (offline)
  if(e.request.mode==="navigate"||u.pathname.endsWith("/")||u.pathname.endsWith("index.html")){
    e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put("index.html",cp));return r}).catch(()=>caches.match("index.html").then(r=>r||caches.match("./"))));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const cp=n.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return n})));
});
