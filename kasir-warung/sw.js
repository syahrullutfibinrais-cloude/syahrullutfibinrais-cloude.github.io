// Service worker Kasir Warung: menyimpan aplikasi di HP supaya bisa dibuka tanpa internet.
// Halaman aplikasi selalu diambil versi terbaru saat online; simpanan dipakai saat offline.
// Naikkan nomor versi setiap kali file aplikasi diubah.
const CACHE = 'kasir-warung-v12';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Font dan bahan scan AI (TensorFlow, model, pembaca tulisan) disimpan supaya bisa dipakai offline
  const keep = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'tfhub.dev', 'www.kaggle.com', 'storage.googleapis.com', 'tessdata.projectnaptha.com'];
  const extra = keep.includes(url.host) || url.host.endsWith('.kaggleusercontent.com');
  if (url.origin !== location.origin && !extra) return; // Spreadsheet, GitHub, dll. selalu lewat internet

  // Halaman aplikasi: internet dulu (versi terbaru), simpanan kalau offline
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
        return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // Ikon, manifest, font: simpanan dulu, perbarui di belakang
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
