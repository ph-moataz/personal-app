const CACHE = 'notebook-v84';
/* المكتبة بقت جوّه الدفتر: library.html ملف واحد فيه كل حاجة، وبيتكاش مع باقي الدفتر
   علشان تفتح من غير نت. */
const ASSETS = ['./', './index.html', './app84.html', './library.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  /* الدفتر والمكتبة ساكنين على نفس الأصل (ph-moataz.github.io)، وكان كل واحد فيهم
     بيمسح كاش التاني أول ما يحدّث. بقى كل واحد بيمسح كاشه هو بس: notebook-* هنا،
     library-* في المكتبة. */
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.indexOf('notebook-') === 0 && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const doc = e.request.mode === 'navigate' || /\.html$/.test(url.pathname);
  if (url.pathname.indexOf('build.json') >= 0) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(() => caches.match(e.request)));
    return;
  }
  /* مكتبة مساحتي: GitHub Pages بيبعت max-age=600 على الملفات، فالمتصفح بيرجّع نسخة
     قديمة من library.html لحد 10 دقايق. بنقراها من الشبكة دايمًا (cache: 'reload'). */
  if (/\/library\.html$/.test(url.pathname)) {
    e.respondWith(
      fetch(e.request, { cache: 'reload' }).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  if (doc) {
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }))
  );
});
