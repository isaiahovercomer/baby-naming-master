/* 主恢復寶寶命名大師・中文名字：依姓氏、性別、異象與期望、個性外貌，推薦 10 個中文名字
   計分：異象與期望 40＋個性外貌 15＋與姓氏唸起來的搭配 25＋常用度 10＋名字有聖經或恢復本註解出處 10；沒填的項目不計，再換算成 100 分 */
(function () {
  'use strict';
  const { N, esc, origHTML, RVURL, ibLink, copyText, saveImage, shareLine, speak, SITE, pageUrl } = window.BN;
  const WORDS = window.CN_WORDS || {}, NAMES = window.CN_NAMES || [];
  const GEN = { M: '男', F: '女', U: '男女皆可' };
  const POP = [0, 4, 7, 10];
  const py = (s, opt = {}) => (window.pinyinPro ? window.pinyinPro.pinyin(s, { type: 'array', ...opt }) : []);
  const tone = (syl) => { const m = /\d$/.exec(syl); return m ? +m[0] : 0; };
  const strip = (syl) => syl.replace(/\d$/, '');

  /** 一個名字的來源：詞語或聖經名字 */
  function source(p) {
    if (p.w) { const w = WORDS[p.w]; return w && { kind: 'w', zh: w.zh, o: w.o, t: w.t, en: w.en, m: w.m, refs: w.refs, k: w.k, rv: w.rv ? [w.rv] : [], tags: w.tags }; }
    const n = N[p.b];
    return n && { kind: 'b', zh: n.zh.replace(/（.*?）/g, ''), o: n.o, t: n.t, en: n.en, m: n.m, refs: n.refs, k: n.R && n.R[0] ? [n.R[0][1], n.R[0][2], n.R[0][3], n.R[0][4]] : null, rv: n.rv || [], tags: n.tags || '' };
  }
  const SRC = NAMES.map((x) => x.p.map(source).filter(Boolean));

  /** 姓＋名唸起來的搭配 0~1，附說明 */
  function harmony(sur, name) {
    const full = sur + name;
    const nums = py(full, { toneType: 'num', surname: 'head' });
    const s = nums.slice(0, [...sur].length), g = nums.slice([...sur].length);
    const ts = tone(s[s.length - 1]), t1 = tone(g[0]), t2 = tone(g[g.length - 1]);
    let v = 1; const bad = [], good = [];
    if (ts === t1 && t1 === t2) { v -= 0.5; bad.push('三個字同一個聲調，唸起來平板'); }
    else if (ts !== t1 && t1 !== t2) good.push('聲調高低起伏，唸起來好聽');
    if (t1 === 3 && t2 === 3) { v -= 0.3; bad.push('名字兩個三聲連讀會變調'); }
    if (t2 === 3 && !(t1 === 3)) v -= 0.1;
    if (strip(s[s.length - 1]) === strip(g[0])) { v -= 0.5; bad.push('姓和名的第一個字同音'); }
    else if (strip(s[s.length - 1]).replace(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/, '') === strip(g[0]).replace(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/, '')) { v -= 0.15; bad.push('姓和名的第一個字押同一個韻'); }
    if ([...name].some((c) => sur.includes(c))) { v -= 0.5; bad.push('名字裏有和姓相同的字'); }
    const marks = py(full, { surname: 'head' }).join(' ');
    return { v: Math.max(0, v), good, bad, marks };
  }

  function recommend(q) {
    const sur = (q.surname || '').replace(/[^一-鿿]/g, '').slice(0, 2);
    const wantV = window.BN.detect.vision(q.vision), wantT = window.BN.detect.traits(q.traits);
    const traitAsV = window.BN.detect.vision(q.traits).filter((t) => !wantV.includes(t));
    const useV = wantV.length > 0, useT = wantT.length + traitAsV.length > 0, useS = !!sur;
    const max = 10 + 10 + (useV ? 40 : 0) + (useT ? 15 : 0) + (useS ? 25 : 0);
    const out = [];
    NAMES.forEach((x, i) => {
      if (q.gender !== 'A' && x.g !== 'U' && x.g !== q.gender) return;
      const srcs = SRC[i];
      const tags = new Set([...x.tags.split(/\s+/), ...srcs.flatMap((s) => (s.tags || '').split(/\s+/))].filter(Boolean));
      const traits = x.tr2.split(/\s+/);
      const text = [x.why, ...srcs.map((s) => s.m)].join(' ');
      const reasons = [];
      let pts = POP[x.pop] + (srcs.some((s) => s.rv.length) ? 10 : srcs.length ? 6 : 0);
      if (useV) {
        let hit = 0; const got = [];
        for (const t of wantV) {
          if (tags.has(t)) { hit += 1; got.push(t); }
          else if (window.BN.detect.VISION[t].some((w) => w.length > 1 && text.includes(w))) { hit += 0.6; got.push(t); }
        }
        pts += Math.round(40 * Math.min(1, hit / Math.min(wantV.length, 2)));
        if (got.length) reasons.push(`呼應你們的期望：${got.join('、')}`);
      }
      if (useT) {
        let hit = 0; const got = [];
        for (const t of wantT) if (traits.includes(t) || tags.has(t)) { hit += 1; got.push(t); }
        for (const t of traitAsV) if (tags.has(t)) { hit += 0.8; got.push(t); }
        pts += Math.round(15 * Math.min(1, hit / Math.min(wantT.length + traitAsV.length, 2)));
        if (got.length) reasons.push(`和寶寶的特點相合：${[...new Set(got)].join('、')}`);
      }
      let h = null;
      if (useS) {
        h = harmony(sur, x.n);
        pts += Math.round(25 * h.v);
        reasons.push(`「${sur}${x.n}」（${h.marks}）` + (h.bad.length ? `：${h.bad.join('；')}` : h.good.length ? `：${h.good[0]}` : '：唸起來順口'));
      }
      const from = srcs.map((s) => s.zh).filter((v, k, a) => a.indexOf(v) === k);
      if (from.length) reasons.push(`出自聖經的「${from.join('」「')}」` + (srcs.some((s) => s.rv.length) ? '，有恢復本註解解明' : ''));
      if (x.pop >= 3) reasons.push('召會中常見、親切的名字');
      else if (x.pop <= 1) reasons.push('較少人用，很有特色');
      const score = Math.max(1, Math.min(100, Math.round((pts / max) * 100)));
      out.push({ i, x, srcs, sur, h, score, reasons, raw: pts + x.pop * 0.01 });
    });
    out.sort((a, b) => b.raw - a.raw);
    return { top: out.slice(0, 10), sur, wantV, wantT: wantT.concat(traitAsV) };
  }

  // ---------- 卡片 ----------
  function srcHTML(s) {
    const rv = s.rv.map((r) => `<div>「${esc(r.gloss)}」 <a href="${r.k ? RVURL(r.k[1], r.k[2]) : '#'}" target="_blank" rel="noopener">${esc(r.ref)}</a></div>`).join('');
    const refLink = s.k ? `<a href="${ibLink([s.refs, s.k[0], s.k[1], s.k[2], s.k[3]])}" target="_blank" rel="noopener">📖 ${esc(s.refs.split('；')[0])}</a>` : esc(s.refs);
    return `<div class="src"><div class="src-h"><b>${esc(s.zh)}</b>　<span class="orig">${origHTML(s.o)}</span></div>
<div class="tr">${esc(s.t)}　${esc(s.en)}</div>
<div>${esc(s.m)}</div>
${rv ? `<div class="rv">${rv}</div>` : ''}
<div class="refs">${refLink}</div></div>`;
  }
  function cardHTML(r, rank) {
    const full = r.sur + r.x.n;
    const marks = r.h ? r.h.marks : py(r.x.n).join(' ');
    return `<details class="nc cn" data-cn="${rank - 1}">
<summary><span class="rank">${rank}</span><span class="nm"><span class="cn-name">${esc(full)}</span><span class="cn-py">${esc(marks)}</span>
<span class="zh">${r.x.g ? `<span class="gd ${r.x.g}">${GEN[r.x.g]}</span>` : ''}　${esc(r.x.why)}</span></span>
<span class="score">${r.score}<small>推薦分</small></span></summary>
<div class="nb">
<div class="row"><h4>推薦理由</h4><ul class="reasons">${r.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
<div class="row"><h4>名字的意義</h4>${esc(r.x.why)}</div>
<div class="row"><h4>名字的出處（原文、意義、恢復本註解）</h4>${r.srcs.map(srcHTML).join('')}</div>
<div class="acts">
<button type="button" class="act" data-cnact="copy">📋 複製</button>
<button type="button" class="act" data-cnact="shot">📷 存成圖片</button>
<button type="button" class="act line" data-cnact="line">分享到 LINE</button>
</div></div></details>`;
  }
  function text(r) {
    const lines = [`${r.sur}${r.x.n}（${r.h ? r.h.marks : py(r.x.n).join(' ')}）｜推薦分 ${r.score}`, `意義：${r.x.why}`];
    r.srcs.forEach((s) => {
      lines.push(`出處：${s.zh}　${s.o}（${s.t}，${s.en}）— ${s.m}　${s.refs}`);
      s.rv.forEach((v) => lines.push(`　恢復本註解：「${v.gloss}」（${v.ref}）`));
    });
    lines.push('推薦理由：' + r.reasons.join('；'));
    return lines.join('\n');
  }
  const isHe = (s) => /[֐-׿]/.test(s);
  function shotOne(r) {
    const full = r.sur + r.x.n;
    return `<div class="shot">
<div class="s-cn">${[...full].map((c) => `<span class="blk cnb">${esc(c)}</span>`).join('')}</div>
<div class="s-zh" style="font-family:var(--en);font-weight:500;color:var(--plum-2)">${esc(r.h ? r.h.marks : py(r.x.n).join(' '))}　<b style="color:var(--berry-d);font-family:var(--zh)">推薦分 ${r.score}</b></div>
<div class="s-card">
<div class="s-row"><b>意義</b>　${esc(r.x.why)}</div>
${r.srcs.map((s) => `<div class="s-row"><b>${esc(s.zh)}</b>　<span style="font-family:${isHe(s.o) ? 'var(--he)' : 'var(--gr)'};font-size:26px">${esc(s.o.split(' / ')[0])}</span>　${esc(s.m)}${s.rv[0] ? `<br><span style="font-size:19px;color:var(--plum-2)">恢復本註解：「${esc(s.rv[0].gloss)}」${esc(s.rv[0].ref)}</span>` : ''}</div>`).join('')}
<div class="s-row" style="font-size:19px;color:var(--plum-2)">${esc(r.reasons.slice(0, 3).join('；'))}</div>
</div>
<div class="s-foot"><span>👶 ${SITE}</span><span>${esc(pageUrl().replace(/^https?:\/\//, ''))}</span></div></div>`;
  }
  function shotTop(list, who) {
    return `<div class="shot"><p class="s-title">${esc(who)}</p>
<div style="font-size:19px;color:var(--plum-2);margin-bottom:10px">依異象與期望、個性特點、與姓氏的搭配推薦的 TOP 10</div>
<div class="s-card">${list.map((r, i) => `<div class="s-li"><span class="rank" style="background:${['var(--butter)', 'var(--sky)', 'var(--mint)', 'var(--blush)', 'var(--lilac)'][i % 5]}">${i + 1}</span>
<div><div class="en" style="font-family:var(--zh);font-weight:700">${esc(r.sur + r.x.n)}</div><div class="zh">${esc(r.srcs.map((s) => s.zh).join('、'))}｜${esc(r.x.why.slice(0, 26))}${r.x.why.length > 26 ? '…' : ''}</div></div><span class="sc">${r.score}</span></div>`).join('')}</div>
<div class="s-foot"><span>👶 ${SITE}</span><span>${esc(pageUrl().replace(/^https?:\/\//, ''))}</span></div></div>`;
  }
  function bind(root, getList) {
    root.addEventListener('click', (e) => {
      const say = e.target.closest('.say');
      if (say) { e.preventDefault(); speak(say.dataset.t, say.dataset.l); return; }
      const b = e.target.closest('[data-cnact]'); if (!b) return;
      const r = getList()[+b.closest('.cn').dataset.cn]; if (!r) return;
      const fn = `${r.sur}${r.x.n}.png`;
      if (b.dataset.cnact === 'copy') copyText(text(r) + '\n— ' + SITE + ' ' + pageUrl());
      if (b.dataset.cnact === 'shot') saveImage(shotOne(r), fn);
      if (b.dataset.cnact === 'line') shareLine(shotOne(r), fn, `${r.sur}${r.x.n}：${r.x.why}`);
    });
  }
  window.BN.cn = { recommend, cardHTML, text, shotOne, shotTop, bind, harmony };
})();
