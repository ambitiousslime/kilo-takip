// İnternet varsa güncel dosyayı al, yoksa kayıtlı kopyayla aç.
const DEPO = 'kilo-takip-d6cc1f7e76'; // yayinla.py her yayında yeni ad verir
const DOSYALAR = [
  './', 'index.html', 'stil.css', 'app.js', 'hesap.js', 'arac.js',
  'kurulum.js', 'egzersiz.js', 'oruc.js', 'seri.js', 'dolap.js', 'his.js', 'kaydir.js', 'manifest.webmanifest', 'ikon-180.png', 'ikon-192.png',
  'ikon-512.png', 'yazi/fredoka-tr-400.woff2', 'yazi/fredoka-tr-700.woff2', 'gorsel/bitkin-arka.webp', 'gorsel/bitkin-on.webp', 'gorsel/bitkin-orta.webp',
  'gorsel/e-eliptik.webp', 'gorsel/e-futbol.webp', 'gorsel/e-ip.webp', 'gorsel/e-kosu.webp', 'gorsel/e-kurek.webp', 'gorsel/e-yuruyus.webp',
  'gorsel/e-yuzme.webp', 'gorsel/i-aksam.webp', 'gorsel/i-ara.webp', 'gorsel/i-ates.webp', 'gorsel/i-avokado.webp', 'gorsel/i-ayakkabi.webp',
  'gorsel/i-ayar.webp', 'gorsel/i-bardak.webp', 'gorsel/i-bisiklet.webp', 'gorsel/i-dolukase.webp', 'gorsel/i-ekmek.webp', 'gorsel/i-erkek.webp',
  'gorsel/i-ev.webp', 'gorsel/i-halter.webp', 'gorsel/i-kadin.webp', 'gorsel/i-kahvalti.webp', 'gorsel/i-kaplumbaga.webp', 'gorsel/i-kase.webp',
  'gorsel/i-koltuk.webp', 'gorsel/i-kopek.webp', 'gorsel/i-ogle.webp', 'gorsel/i-sise.webp', 'gorsel/i-sure.webp', 'gorsel/i-tarti.webp',
  'gorsel/i-tavsan.webp', 'gorsel/i-tavuk.webp', 'gorsel/istah-arka.webp', 'gorsel/istah-on.webp', 'gorsel/istah-orta.webp', 'gorsel/k-boy.webp',
  'gorsel/k-kos.webp', 'gorsel/k-kutu.webp', 'gorsel/k-madalya.webp', 'gorsel/k-merak.webp', 'gorsel/k-otur.webp', 'gorsel/k-pasta.webp',
  'gorsel/k-saat.webp', 'gorsel/k-sevinc.webp', 'gorsel/k-su.webp', 'gorsel/k-tarti.webp', 'gorsel/k-uyku.webp', 'gorsel/k-yemek.webp',
  'gorsel/normal-arka.webp', 'gorsel/normal-on.webp', 'gorsel/normal-orta.webp',
  'gorsel/i-altin.webp', 'gorsel/i-gozluk.webp', 'gorsel/i-kemik.webp', 'gorsel/i-rozet.webp', 'gorsel/i-takvim.webp', 'gorsel/t-fular.webp', 'gorsel/t-gozluk.webp', 'gorsel/t-kaptan.webp', 'gorsel/t-kovboy.webp', 'gorsel/t-papyon.webp', 'gorsel/t-parti.webp', 'gorsel/t-sef.webp', 'gorsel/t-tac.webp',
];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(DEPO).then((c) => c.addAll(DOSYALAR.map((x) => new Request(x, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('kilo-takip-') && x !== DEPO).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(DEPO).then((c) => c.put(e.request, k))); } return r; })
    .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
