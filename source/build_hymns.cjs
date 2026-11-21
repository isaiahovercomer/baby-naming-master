// 詩歌索引：大本詩歌（ch）與補充本（ts）。歌詞只在這台電腦上用來比對，不寫進網站；
// 網站只存每首的編號與類別，以及「哪個詞、哪個字出現在哪幾首」。
// 用法：node build_hymns.cjs /workspace/hymns/raw.jsonl /workspace/baby-naming-master
const fs = require('fs');
const OpenCC = require('opencc-js');
const s2t = OpenCC.Converter({ from: 'cn', to: 't' });
const [, , RAW, REPO] = process.argv;

const H = fs.readFileSync(RAW, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  .filter((h) => h.text && h.text.length > 20)
  .map((h) => ({ b: h.b, n: h.n, cat: (h.cat || '').split(/\.\s|\. |。/)[0].replace(/－/g, '—').replace(/[^\u4e00-\u9fff—（）〈〉、]/g, '').slice(0, 24), t: s2t(h.text).replace(/[^一-鿿]/g, '') }));
H.sort((a, b) => (a.b === b.b ? a.n - b.n : a.b === 'ch' ? -1 : 1));
console.log('hymns', H.length, 'ch', H.filter((h) => h.b === 'ch').length, 'ts', H.filter((h) => h.b === 'ts').length);

const count = (t, w) => { let n = 0, i = 0; while ((i = t.indexOf(w, i)) >= 0) { n++; i += w.length; } return n; };
/** 一組詞在哪幾首出現最多：歌詞中出現次數＋類別提到，較短的詩歌（較集中）優先；最多 3 首，盡量含一首補充本 */
function best(words, max = 3) {
  words = [...new Set(words.filter((w) => w && w.length >= 1))];
  if (!words.length) return [];
  const sc = [];
  H.forEach((h, i) => {
    let s = 0;
    for (const w of words) {
      if (w.length >= 2) { const c = count(h.t, w); if (c) s += c * (w.length >= 3 ? 1.5 : 1); }
      if (h.cat.includes(w)) s += w.length >= 2 ? 3 : 4; // 單字只比對類別（例如「祂的愛」「光」）
    }
    if (s) sc.push([i, s / Math.sqrt(h.t.length / 200 + 1)]);
  });
  sc.sort((a, b) => b[1] - a[1]);
  const out = sc.slice(0, max).map((x) => x[0]);
  if (!out.some((i) => H[i].b === 'ts')) { const t = sc.find((x) => H[x[0]].b === 'ts'); if (t && out.length) out[out.length - 1] = t[0]; }
  return out;
}

// 名字常用字：用 chars.tsv 的搜尋詞＋字義
const tsv = (f) => fs.readFileSync(`${REPO}/source/${f}`, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t'));
const C = {};
for (const [ch, m, , keys, vs] of tsv('chars.tsv')) {
  if (!vs || vs === '-') continue; // 沒有聖經連結的字不連詩歌
  const ws = (keys && keys !== '-' ? keys.split('|') : []).concat(m.split('、').filter((x) => !/[（）]/.test(x)));
  const r = best(ws); if (r.length) C[ch] = r;
}
// 姓氏（讀音聯想字的意思也算）
const S = {};
for (const [sur, m, h, hm, , keys, vs] of tsv('surnames.tsv')) {
  if (!vs || vs === '-') continue;
  const ws = (keys && keys !== '-' ? keys.split('|') : []).concat((h !== '-' ? hm : m).split('、').filter((x) => x.length >= 2 && !/[（）]/.test(x)));
  const r = best(ws, 2); if (r.length) S[sur] = r;
}
// 恢復本詞語（父母寫的關鍵詞、整個名字是聖經詞語時用）
const T = JSON.parse(fs.readFileSync(`${REPO}/data/terms.json`, 'utf8'));
const W = {};
for (const w of Object.keys(T)) { if (w.length < 2) continue; const r = best([w], 3); if (r.length) W[w] = r; }

const out = { h: H.map((h) => [h.b === 'ch' ? 0 : 1, h.n, h.cat]), c: C, s: S, w: W };
fs.writeFileSync(`${REPO}/data/hymns.json`, JSON.stringify(out));
console.log('chars', Object.keys(C).length, 'surnames', Object.keys(S).length, 'terms', Object.keys(W).length, 'bytes', fs.statSync(`${REPO}/data/hymns.json`).size);
