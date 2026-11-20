/**
 * 主恢復寶寶英文名字 — 「其他父母找過的名字」後端（Google Apps Script 獨立專案）
 *
 * 第一次執行 setup() 會在你的雲端硬碟建立試算表「主恢復寶寶英文名字・搜尋紀錄」。
 * 工作表「搜尋紀錄」一列一次搜尋：時間｜名字（不含姓氏）｜性別｜期望｜特點｜推薦前三名｜隱藏
 * 不想公開的那一列，在「隱藏」欄填 N（或直接刪掉那一列）。
 *
 * GET ?a=list           → 最近的搜尋（相同條件合併、附次數），最多 60 筆
 * GET ?a=add&n=&g=&v=&t=&top=   → 新增一筆
 * 部署：部署 › 新增部署作業 › 網頁應用程式；執行身分「我」；存取權「任何人」。
 */
const SHEET = '搜尋紀錄';
const HEAD = ['時間', '名字（不含姓氏）', '性別', '期望', '特點', '推薦前三名', '隱藏（填 N）'];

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
  }
  return s;
}

/** 第一次在編輯器裏執行一次，建立工作表並授權 */
function setup() { const s = sheet_(); Logger.log(s.getParent().getUrl()); }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
const cjk_ = (s, n) => String(s || '').replace(/[^一-鿿、]/g, '').slice(0, n);
const en_ = (s, n) => String(s || '').replace(/[^A-Za-z ,\-]/g, '').slice(0, n);

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.a === 'add') {
    const n = cjk_(p.n, 4).replace(/、/g, ''), v = cjk_(p.v, 60), t = cjk_(p.t, 60), top = en_(p.top, 80);
    const g = ['M', 'F', 'A'].indexOf(p.g) >= 0 ? p.g : 'A';
    if (!n && !v && !t) return out_({ ok: false });
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try { sheet_().appendRow([new Date(), n, g, v, t, top, '']); } finally { lock.releaseLock(); }
    return out_({ ok: true });
  }
  const s = sheet_(), last = s.getLastRow();
  if (last < 2) return out_({ items: [] });
  const k = Math.min(last - 1, 800);
  const rows = s.getRange(last - k + 1, 1, k, 7).getValues().reverse();
  const map = {}, items = [];
  rows.forEach(function (r) {
    if (String(r[6]).trim().toUpperCase() === 'N') return;
    const key = [r[1], r[2], r[3], r[4]].join('|');
    if (map[key]) { map[key].c++; return; }
    const it = { n: String(r[1]), g: String(r[2]), v: String(r[3]), t: String(r[4]), top: String(r[5]), c: 1 };
    map[key] = it; items.push(it);
  });
  return out_({ items: items.slice(0, 60) });
}
