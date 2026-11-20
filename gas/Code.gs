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

/** 只收「中文字＋○」，而且中間一定是○：林恩慈 → 林○慈（就算前端沒遮也在這裏遮） */
function mask_(s) {
  const c = String(s || '').replace(/[^一-鿿○]/g, '').split('').slice(0, 5);
  if (c.length >= 3) return c[0] + new Array(c.length - 1).join('○') + c[c.length - 1];
  if (c.length === 2) return c[0] + '○';
  return c.join('');
}
const top_ = (s) => String(s || '').replace(/[^A-Za-z\- :,0-9]/g, '').slice(0, 300);

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.a === 'add') {
    const n = mask_(p.n), top = top_(p.top);
    const g = ['M', 'F', 'A'].indexOf(p.g) >= 0 ? p.g : 'A';
    if (!n || !top) return out_({ ok: false });
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try { sheet_().appendRow([new Date(), n, g, top, '']); } finally { lock.releaseLock(); }
    return out_({ ok: true });
  }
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
