/**
 * 主恢復寶寶英文名字 — 「其他父母找過的名字」後端（Google Apps Script 獨立專案）
 *
 * 第一次執行 setup() 會在你的雲端硬碟建立試算表「主恢復寶寶英文名字・搜尋紀錄」。
 * 工作表「搜尋紀錄」一列一次搜尋：時間｜名字（中間以○遮住）｜性別｜推薦 TOP 10（英文名:分數）｜隱藏
 * 網頁送來的名字已經遮住中間的字（林○慈），這裏不存完整姓名，也不存期望和特點。
 * 不想公開的那一列，在「隱藏」欄填 N（或直接刪掉那一列）。
 *
 * GET ?a=list                    → 最近的名字（同名只留最新一筆），最多 120 筆
 * GET ?a=add&n=林○慈&g=F&top=…   → 新增一筆
 * 部署：部署 › 新增部署作業 › 網頁應用程式；執行身分「我」；存取權「任何人」。
 */
const SHEET = '搜尋紀錄';
const HEAD = ['時間', '名字（中間以○遮住）', '性別', '推薦 TOP 10（英文名:分數）', '隱藏（填 N）'];

function book_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('主恢復寶寶英文名字・搜尋紀錄');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function sheet_() {
  const ss = book_();
  let s = ss.getSheetByName(SHEET);
  if (!s) {
    s = ss.insertSheet(SHEET);
    s.appendRow(HEAD);
    s.setFrozenRows(1);
    s.getRange('1:1').setFontWeight('bold');
    const first = ss.getSheets()[0];
    if (first.getName() !== SHEET && first.getLastRow() === 0) ss.deleteSheet(first);
  }
  return s;
}

/** 第一次在編輯器裏執行一次，建立工作表並授權 */
function setup() { const s = sheet_(); Logger.log(s.getParent().getUrl()); }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** 防止試算表公式注入：移除控制字元，若開頭為 = + - @ 加上前導單引號 */
function safeCell_(s) {
  const v = String(s == null ? '' : s).replace(/[\x00-\x1f\x7f]/g, '');
  return /^\s*[=+\-@]/.test(v) ? "'" + v : v;
}

/** 只收「中文字＋○」（最多 5 字），而且中間一定是○：林恩慈 → 林○慈（就算前端沒遮也在這裏遮） */
function mask_(s) {
  if (typeof s !== 'string') return '';
  const c = s.slice(0, 50).replace(/[^一-鿿○]/g, '').split('').slice(0, 5);
  if (c.length >= 3) return c[0] + new Array(c.length - 1).join('○') + c[c.length - 1];
  if (c.length === 2) return c[0] + '○';
  return c.join('');
}

/** 只收「英文名:分數」清單（最多 10 筆、總長 300 字以內），防止雜訊與公式注入 */
function top_(s) {
  if (typeof s !== 'string') return '';
  return s.slice(0, 400).split(',').slice(0, 10).map(function (x) {
    const m = x.trim().match(/^([A-Za-z][A-Za-z\- ]{0,29}):(\d{1,3})$/);
    if (!m) return null;
    const sc = Number(m[2]);
    if (!(sc >= 0 && sc <= 100)) return null;
    return m[1].trim() + ':' + sc;
  }).filter(Boolean).join(',').slice(0, 300);
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.a === 'add') {
    const n = mask_(p.n), top = top_(p.top);
    const g = ['M', 'F', 'A'].indexOf(String(p.g || '')) >= 0 ? String(p.g) : 'A';
    if (!n || !top) return out_({ ok: false });
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try { sheet_().appendRow([new Date(), safeCell_(n), safeCell_(g), safeCell_(top), '']); } finally { lock.releaseLock(); }
    return out_({ ok: true });
  }
  if (p.a === 'ev') return out_(event_(p));
  if (p.a === 'hot') return out_(hot_());
  const s = sheet_(), last = s.getLastRow();
  if (last < 2) return out_({ items: [] });
  const k = Math.min(last - 1, 1500);
  const rows = s.getRange(last - k + 1, 1, k, 5).getValues().reverse();
  const seen = {}, items = [];
  rows.forEach(function (r) {
    const n = String(r[1]);
    if (!n || seen[n] || String(r[4]).trim().toUpperCase() === 'N') return;
    seen[n] = 1;
    items.push({ n: n, g: String(r[2]), top: String(r[3]) });
  });
  return out_({ items: items.slice(0, 120) });
}

/* ---------- 分享圖片到 LINE：在 LINE 裏（LIFF）把名字圖卡上傳成公開圖片網址，給 shareTargetPicker 傳送 ----------
 * POST body：{"a":"img","data":"<JPEG base64>"}　→ {ok:true, url:"https://lh3.googleusercontent.com/d/<id>"}
 * 圖片放在雲端硬碟資料夾「寶寶命名大師・分享圖片」（知道連結的人可檢視），30 天後由 cleanImages() 自動刪除。
 * 第一次加上這段後：在編輯器執行 setupImages() 授權雲端硬碟並建立每日清理，再「管理部署作業 › 編輯 › 新版本」。 */
const IMG_FOLDER = '寶寶命名大師・分享圖片';
const IMG_MAX = 1500000; // base64 字元數上限（約 1.1 MB 的 JPEG）
function imgFolder_() {
  const it = DriveApp.getFoldersByName(IMG_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(IMG_FOLDER);
}
function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  if (req.a !== 'img') return out_({ ok: false });
  const data = String(req.data || '');
  if (!data || data.length > IMG_MAX || !/^[A-Za-z0-9+/=]+$/.test(data)) return out_({ ok: false, error: 'bad image' });
  // 簡單的流量限制：每分鐘最多 30 張
  const cache = CacheService.getScriptCache(), key = 'img' + Math.floor(Date.now() / 60000);
  const n = Number(cache.get(key) || 0);
  if (n >= 30) return out_({ ok: false, error: 'busy' });
  cache.put(key, String(n + 1), 120);
  const bytes = Utilities.base64Decode(data);
  if (!(bytes[0] === -1 && bytes[1] === -40)) return out_({ ok: false, error: 'jpeg only' }); // JPEG 開頭 FF D8
  const file = imgFolder_().createFile(Utilities.newBlob(bytes, 'image/jpeg', 'name-' + Date.now() + '.jpg'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return out_({ ok: true, url: 'https://lh3.googleusercontent.com/d/' + file.getId() });
}
/** 刪除 30 天以前的分享圖片（每天自動執行） */
function cleanImages() {
  try { pruneHot(); } catch (e) {}
  const limit = Date.now() - 30 * 864e5, files = imgFolder_().getFiles();
  while (files.hasNext()) { const f = files.next(); if (f.getDateCreated().getTime() < limit) f.setTrashed(true); }
}
/** 執行一次：授權雲端硬碟、建立資料夾和每日清理 */
function setupImages() {
  imgFolder_();
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'cleanImages'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cleanImages').timeBased().everyDays(1).atHour(4).create();
}

/* ---------- 熱門的聖經英文名字：記錄大家推薦、點開、複製、存圖、分享的次數 ----------
 * GET ?a=ev&ev=rec&ids=David:1,Ruth:2   推薦結果的 TOP 10（含名次）
 * GET ?a=ev&ev=open|copy|shot|line&ids=David
 * GET ?a=hot → 近 90 天熱度最高的 40 個名字 {items:[{id,s,rec,open,act}]}（快取 10 分鐘）
 * 熱度 = Σ 權重 × 時間係數；時間係數 = 0.5^(天數/30)（30 天前的一次只算一半），90 天以前不算。
 *   推薦進 TOP 10：第 1 名 1 分、第 2–3 名 0.5 分、其他 0.25 分（只反映計分規則，所以算得輕）
 *   點開看詳細 3 分、複製 4 分、存成圖片 5 分、分享到 LINE 6 分
 * 網頁端同一個人、同一個名字、同一種動作，一天只記一次。工作表「名字熱度」可直接查看。 */
const HOT = '名字熱度';
const EV_W = { open: 3, copy: 4, shot: 5, line: 6 };
const TOUR_FIX = new Date('2026-11-21T04:15:00Z').getTime();
function hotSheet_() {
  const ss = book_();
  let s = ss.getSheetByName(HOT);
  if (!s) { s = ss.insertSheet(HOT); s.appendRow(['時間', '英文名字', '動作', '分數']); s.setFrozenRows(1); s.getRange('1:1').setFontWeight('bold'); }
  return s;
}
function event_(p) {
  const ev = typeof p.ev === 'string' ? p.ev : '';
  if (ev !== 'rec' && !EV_W[ev]) return { ok: false };
  const raw = typeof p.ids === 'string' ? p.ids.slice(0, 500) : '';
  const ids = raw.split(',').slice(0, 10).map(function (x) {
    const m = x.trim().match(/^([A-Za-z][A-Za-z\- ]{0,29})(?::(\d{1,2}))?$/);
    if (!m) return null;
    const rank = Number(m[2] || 0);
    return [safeCell_(m[1].trim()), ev === 'rec' ? (rank === 1 ? 3 : rank <= 3 ? 2 : 1) : EV_W[ev]];
  }).filter(Boolean);
  if (!ids.length) return { ok: false };
  const cache = CacheService.getScriptCache(), key = 'ev' + Math.floor(Date.now() / 60000);
  const n = Number(cache.get(key) || 0);
  if (n >= 120) return { ok: false, error: 'busy' };
  cache.put(key, String(n + 1), 120);
  const now = new Date();
  const lock = LockService.getScriptLock(); lock.waitLock(5000);
  try { const s = hotSheet_(); s.getRange(s.getLastRow() + 1, 1, ids.length, 4).setValues(ids.map(function (x) { return [now, x[0], safeCell_(ev), x[1]]; })); }
  finally { lock.releaseLock(); }
  return { ok: true };
}
function hot_() {
  const cache = CacheService.getScriptCache(), c = cache.get('hot2');
  if (c) return JSON.parse(c);
  const s = hotSheet_(), last = s.getLastRow();
  const res = { items: [], at: new Date().toISOString() };
  if (last >= 2) {
    const k = Math.min(last - 1, 30000), rows = s.getRange(last - k + 1, 1, k, 4).getValues(), now = Date.now(), map = {};
    rows.forEach(function (r) {
      const days = (now - new Date(r[0]).getTime()) / 864e5;
      if (!(days >= 0 && days <= 90)) return;
      const id = String(r[1]), ev = String(r[2]);
      // 2026-11-21 以前，名字資料庫的使用教學會自動展開第一張卡（亞當 Adam），被誤算成點開：這些不算
      if (ev === 'open' && id === 'Adam' && new Date(r[0]).getTime() < TOUR_FIX) return;
      // 「被推薦」反映的是計分規則，不是大家的選擇：只算小部分（第 1 名 1 分、第 2–3 名 0.5 分、其他 0.25 分）
      const base = ev === 'rec' ? ({ 3: 1, 2: 0.5, 1: 0.25 }[Number(r[3])] || 0.25) : Number(r[3]);
      const w = base * Math.pow(0.5, days / 30);
      const m = map[id] || (map[id] = { id: id, s: 0, rec: 0, open: 0, act: 0 });
      m.s += w;
      if (ev === 'rec') m.rec++; else if (ev === 'open') m.open++; else m.act++;
    });
    res.items = Object.keys(map).map(function (x) { const m = map[x]; m.s = Math.round(m.s * 10) / 10; return m; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, 40);
  }
  cache.put('hot2', JSON.stringify(res), 600);
  return res;
}
/** 刪除 120 天以前的熱度紀錄（每天由 cleanImages 一併執行） */
function pruneHot() {
  const s = hotSheet_(), last = s.getLastRow();
  if (last < 2) return;
  const limit = Date.now() - 120 * 864e5, vals = s.getRange(2, 1, last - 1, 1).getValues();
  let n = 0;
  while (n < vals.length && new Date(vals[n][0]).getTime() < limit) n++;
  if (n) s.deleteRows(2, n);
}
