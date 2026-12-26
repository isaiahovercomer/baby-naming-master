/* 寶寶命名大師的離線小程式：讓網站可以安裝到主畫面，沒有網路時也能打開看過的頁面
   - 網頁本身：先抓網路上最新的，抓不到才用存下來的
   - 程式、資料、圖片、字型：先用存下來的，同時在背景更新
   - 搜尋紀錄、熱門排行、LINE 登入：不經過這裏 */
const CACHE = 'bn-v12';
// 兩頁共用的程式和名字資料也先存起來，首頁和名字資料庫切換時不用再下載
const CORE = ['./', 'index.html', 'names.html', 'assets/style.css?v=45', 'manifest.webmanifest', 'img/icon-192.png', 'img/icon-512.png',
  'assets/language.js?v=43', 'assets/i18n.js?v=45', 'data/names.js?v=42', 'assets/common.js?v=47', 'assets/tour.js?v=42', 'assets/config.js?v=42', 'assets/liff.js?v=42', 'assets/install.js?v=44'];

self.addEventListener('install', (e) => {
  // cache: 'reload'：略過瀏覽器的 HTTP 快取，確定存到的是伺服器上最新的檔案
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const same = u.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || /cdn\.jsdelivr\.net$/.test(u.hostname);
  if (!same && !font) return; // 搜尋紀錄、LINE 登入等，不經過這裏
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { if (!u.search && r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((hit) => {
    const net = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
