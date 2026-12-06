/* 名字的屬靈意義：輸入全名，姓和名字的每個字都解釋，每個字找聖經裏相關的詞語、人名和恢復本註解，
   再照著神的經綸，寫出幾句名字的屬靈意義，並附上經節和註解出處 */
(function () {
  'use strict';
  const { N, esc, origHTML, RVURL, ibLink, copyText, saveImage, shareLine, speak, SITE, pageUrl } = window.BN;
  const tr = s => window.BNI18n ? window.BNI18n.t(s) : s;
  const WORDS = window.CN_WORDS || {};
  const kw = () => window.BN.kw;

  // 意義標籤 → 照著神經綸的說法
  const ECON = {
    恩典: '享受基督作恩典', 平安: '在基督裏有平安', 喜樂: '在主裏常常喜樂', 光: '活在神的光中，也照亮別人', 生命: '有神的生命在裏面長大',
    新生: '在基督裏是新造', 建造: '被建造在基督的身體裏', 得勝: '作主的得勝者', 純潔: '單純、清潔地愛主', 忠信: '忠信地跟隨主',
    屬神: '分別歸神、屬於神', 憐憫: '常常蒙神憐憫', 愛: '被神的愛構成，也去愛人', 敬拜: '敬拜事奉神', 讚美: '常常讚美神',
    禱告: '活在禱告中', 豐盛: '享受基督追測不盡的豐富', 尊貴: '彰顯神的榮耀', 智慧: '以基督為智慧', 真理: '被神的話構成',
    信心: '憑信而活', 盼望: '有榮耀的盼望', 謙卑: '在神面前謙卑', 溫柔: '有基督柔和的性情', 勇敢: '剛強壯膽', 安息: '在基督裏得安息',
    變化: '在生命裏被變化', 寶貴: '被變化成為寶貴的材料', 盛裝神: '作盛裝神的器皿', 服事: '服事神也服事人', 神同在: '與神同行',
    救恩: '經歷神完整的救恩', 祝福: '蒙福也成為別人的福', 甘甜: '散發基督的馨香', 堅定: '在主裏堅定不移', 美麗: '活出基督的美麗',
    恩賜: '盡功用、供應別人', 牧養: '有牧人的心腸', 和睦: '與人和睦', 友誼: '在交通中與聖徒同心', 公義: '活出神的公義', 聖潔: '過聖別的生活',
  };

  const givenOf = (full) => {
    const c = [...(full || '').replace(/[^一-鿿]/g, '')];
    if (c.length >= 3) return { sur: c.slice(0, c.length - 2).join(''), given: c.slice(-2).join('') };
    if (c.length === 2) return { sur: c[0], given: c[1] };
    return { sur: '', given: c.join('') };
  };

  // 虛詞組成的詞語不拿來解釋名字
  const FUNC = new Set('其中 其他 其實 其餘 其次 尤其 與其 光是 用以 以及 以後 以前 以致 所以 可以 以為 因此 至於 既然 即使 只是 就是 乃是 雖然 然而 而且 並且 或者 如此 一同 一起 自己 之中 之後 之前 之間 其上 其下 以外 以內 以上 以下 不但 不僅 還是 正是 便是 也是 都是 已經 曾經 能夠 應當 若是'.split(' '));
  const CONN = () => (window.BN.cn && window.BN.cn.CONN) || {};
  const wsrc = (w) => ({ zh: w.zh, o: w.o, t: w.t, en: w.en, m: w.m, refs: w.refs, k: w.k, rv: w.rv ? [w.rv] : [], tags: w.tags.split(' ') });
  /** 一個字在聖經裏的出處：組字用的字 → 屬靈詞語 → 恢復本關鍵詞 → 聖經人名 */
  const CHD = () => (kw().CH && kw().CH.c) || {};
  /** 名字常用字：字義＋經文＋恢復本註解（若＝像、如同 → 羅8:29「模成神兒子的形像」） */
  function chSrc(ch) {
    const d = CHD()[ch]; if (!d) return null;
    return { zh: ch, m: d.m, chr: true, wish: d.w || '', vt: d.v ? d.v[2] : '', refs: d.v ? d.v[0] : '', k: d.v ? kw().kOf(d.v[1]) : null,
      rv: (d.s || []).map(([r, g]) => ({ ref: r, gloss: g, k: kw().refK(r) })), tags: d.g || [], hy: kw().hymns('c', ch, 2) };
  }
  // ---- 第二層：讀音聯想（字本身和聖經沒有關係，或像「龍」在聖經裏指撒但）→ 讀音相同或相近、有聖經意義的字 ----
  const NEG = { 龍: '聖經裏的「龍」指撒但：「大龍就被摔下去，牠是那古蛇，名叫魔鬼，又叫撒但」（啟12:9）' };
  // 常拿來表達屬靈意義的字，讀音相近時優先聯想到它們
  const PREF = new Set('恩榮光義信望愛聖靈奇生命救頌讚喜樂平安典慈約道真美德寶珍珠晨曦新活泉恆勝冠磐建謙柔溫和睦福賜祐佑誠潔清同話忠好');
  const linked = (c) => { const d = CHD()[c]; return !!(d && d.v && !(d.g || []).includes('不用')); };
  const pyOf = (c) => (window.pinyinPro ? window.pinyinPro.pinyin(c, { toneType: 'num' }) : '');
  const nearKey = (p) => p.replace(/\d/g, '').replace(/^zh/, 'z').replace(/^ch/, 'c').replace(/^sh/, 's').replace(/^[rn]/, 'l').replace(/^f/, 'h').replace(/eng$/, 'en').replace(/ing$/, 'in').replace(/ang$/, 'an');
  let PYI = null;
  function soundAlike(ch) {
    if (!window.pinyinPro) return null;
    if (!PYI) PYI = Object.keys(CHD()).filter(linked).map((c) => { const p = pyOf(c); return { c, p, b: p.replace(/\d/g, ''), n: nearKey(p), t: p.slice(-1) }; });
    const p = pyOf(ch), b = p.replace(/\d/g, ''), n = nearKey(p), t = p.slice(-1);
    let best = null;
    for (const x of PYI) {
      if (x.c === ch) continue;
      let sc = x.p === p ? 3 : x.b === b ? 2 : x.n === n ? 1 : 0;
      if (!sc) continue;
      if (x.t === t) sc += 0.4;
      if (PREF.has(x.c)) sc += 0.5;
      if (CHD()[x.c].s) sc += 0.2;
      if (!best || sc > best.sc) best = { ...x, sc };
    }
    return best && { c: best.c, py: window.pinyinPro.pinyin(best.c), same: best.sc >= 2 };
  }
  function homoFor(ch, d) {
    const h = soundAlike(ch); if (!h) return null;
    const s0 = chSrc(h.c);
    return { ...s0, homo: { from: ch, gloss: d ? d.m : '', neg: NEG[ch] || '', py: h.py, same: h.same } };
  }
  function forChar(ch) {
    const d = CHD()[ch];
    if (d && linked(ch)) return [chSrc(ch)];
    if (d) { const h = homoFor(ch, d); return h ? [h] : [{ zh: ch, m: d.m, chr: true, wish: '', vt: '', refs: '', k: null, rv: [], tags: [], plain: true }]; }
    const out = [];
    const cv = CONN()[ch];
    if (cv) {
      out.push({ zh: ch, m: cv[0], conn: true, rv: [], tags: [cv[2]] });
      if (cv[3] && WORDS[cv[3]]) out.push(wsrc(WORDS[cv[3]]));
      else return out; // 「其、以、主……」這類字只說明字義
    }
    const w = Object.values(WORDS).filter((x) => x.zh.includes(ch) && !out.some((y) => y.zh === x.zh)).sort((a, b) => (b.rv ? 1 : 0) - (a.rv ? 1 : 0) || a.zh.length - b.zh.length)[0];
    if (w && out.length < 2) out.push(wsrc(w));
    for (const t of kw().charTerms(ch)) {
      if (out.length >= 2) break;
      if (out.some((x) => x.zh === t.w) || !t.d.def || FUNC.has(t.w) || (t.d.g || []).length < 2) continue;
      const s = kw().src(t.w); if (s) out.push({ ...s, tags: s.tags.split(' ') });
    }
    if (!out.length && !CONN()[ch]) { const h = homoFor(ch, null); if (h) return [h]; }
    if (out.length < 2) {
      const b = N.filter((n) => n.g && !n.avoid && n.zh.replace(/（.*?）/g, '').includes(ch)).sort((a, b) => (b.rv ? 1 : 0) - (a.rv ? 1 : 0) || b.pop - a.pop)[0];
      if (b) out.push({ zh: b.zh.replace(/（.*?）/g, ''), o: b.o, t: b.t, en: b.en, m: b.m, refs: b.refs, k: b.R && b.R[0] ? [b.R[0][1], b.R[0][2], b.R[0][3], b.R[0][4]] : null, rv: b.rv || [], tags: (b.tags || '').split(' '), story: b.story, person: true });
    }
    return out;
  }

  /* 名字的字一起出現在同一節經文裏（葉青翠 → 耶17:8「葉子仍必青翠」；晨光 → 路1:78「清晨的日光」） */
  const pairsOf = (cs) => { const out = []; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (cs[i] !== cs[j]) out.push([cs[i], cs[j]]); return out; };
  function synPairs(given) {
    const g = [...given]; if (g.length !== 2) return [];
    return [...kw().synOf(g[0]).map((s) => [s, g[1]]), ...kw().synOf(g[1]).map((s) => [g[0], s])];
  }
  /** 先下載用得到的資料（送出時呼叫） */
  async function prefetch(full) {
    const { sur, given } = givenOf(full);
    await kw().vpLoad(pairsOf([...sur, ...given]));
    if (!together(sur, given).hits.length) await kw().vpLoad(synPairs(given));
  }
  function together(sur, given) {
    const S = [...sur], G = [...given], all = [...new Set([...S, ...G])];
    const w = (c) => (G.includes(c) ? 1 : 0.7);
    const lit = [], seen = new Set();
    const add = (list, rep) => list.forEach((e, ix) => {
      if (seen.has(e[0])) return;
      const p = e[1], cov = all.filter((c) => p.includes(c)), syn = rep && p.includes(rep[0]) ? rep : null;
      if (cov.length + (syn ? 1 : 0) < 2 || !cov.some((c) => G.includes(c))) return;
      seen.add(e[0]);
      lit.push({ ref: e[0], p, note: e[2] ? { ref: e[2], gloss: e[3] } : null, cov, syn,
        sc: cov.reduce((a, c) => a + w(c), 0) + (syn ? 0.6 : 0) + (e[2] ? 0.3 : 0) + (p.includes(given) && G.length > 1 ? 0.5 : 0) - ix * 0.05 });
    });
    pairsOf(all).forEach(([a, b]) => add(kw().vp(a, b)));
    let hits = lit.sort((a, b) => b.sc - a.sc);
    // 名字的兩個字都出現（或連姓共三個字）才算；單名才接受姓和名字一起出現
    hits = hits.filter((h) => h.cov.filter((c) => G.includes(c)).length >= Math.min(2, G.length) || h.cov.length >= 3);
    if (!hits.length && G.length === 2) {
      // 意思相近：把名字的一個字換成意思相近的字（曉→晨）
      synPairs(given).forEach(([a, b]) => { const s = G.includes(a) ? b : a, o = G.includes(a) ? G[1] : G[0]; add(kw().vp(a, b), [s, o]); });
      hits = lit.filter((h) => h.syn).sort((a, b) => b.sc - a.sc).slice(0, 1);
    }
    return { hits: hits.slice(0, 2) };
  }

  function explain(full) {
    const { sur, given } = givenOf(full);
    if (!given) return null;
    const chars = [...given].map((c) => ({ c, src: forChar(c) }));
    // 整個名字：就是聖經詞語或人名？讀起來像什麼？
    const T = kw().T || {};
    let whole = null;
    const bn = N.find((n) => n.g && n.zh.replace(/（.*?）/g, '') === given);
    if (bn) whole = { kind: '聖經人名', zh: given, m: bn.m, story: bn.story, rv: bn.rv || [], o: bn.o, t: bn.t, en: bn.en, refs: bn.refs, k: bn.R && bn.R[0] ? [bn.R[0][1], bn.R[0][2], bn.R[0][3], bn.R[0][4]] : null, tags: (bn.tags || '').split(' ') };
    else if (Object.values(WORDS).some((w) => w.zh === given)) { const w = Object.values(WORDS).find((w) => w.zh === given); whole = { kind: '聖經詞語', ...wsrc(w) }; }
    else if (T[given] && T[given].def) { const s = kw().src(given); whole = { kind: '聖經詞語', ...s, tags: s.tags.split(' ') }; }
    const homo = !whole ? (kw().homophones(given).find((h) => !h.bad) || null) : null;
    const homoSrc = homo ? kw().src(homo.w, '諧音') : null;
    const bad = kw().homophones(given).find((h) => h.bad && h.same);

    // 歸納意義
    const tc = new Map();
    const addTags = (arr, wgt) => (arr || []).forEach((t, i) => t && ECON[t] && tc.set(t, (tc.get(t) || 0) + wgt - i * 0.1));
    chars.forEach((x) => x.src.forEach((s, i) => addTags(s.tags, i === 0 ? 2 : 1)));
    if (whole) addTags(whole.tags, 3);
    if (homoSrc) addTags(homoSrc.tags.split(' '), 1.5);
    const top = [...tc.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 4);

    const paras = [];
    paras.push(`「${sur}${given}」這個名字${sur ? `，連同姓「${sur}」` : ""}，照著聖經和恢復本的註解，可以這樣來看：`);
    const tg = together(sur, given).hits;
    if (tg.length) {
      const h0 = tg[0];
      const quote = tg.map((h) => `「${h.p}」（${h.ref}）`).join('；');
      const nt = tg.find((h) => h.note);
      if (h0.syn) paras.push(`「${given}」的意思和聖經裏的這句話相近（「${h0.syn[1]}」換成意思相近的「${h0.syn[0]}」）：${quote}。` + (nt ? `恢復本註解說：「${nt.note.gloss.replace(/。$/, '')}」（${nt.note.ref}）。` : ''));
      else paras.push(`名字裏的${h0.cov.map((c) => `「${c}」`).join('')}一起出現在聖經裏：${quote}。` + (nt ? `恢復本註解說：「${nt.note.gloss.replace(/。$/, '')}」（${nt.note.ref}）。` : ''));
    }
    // 姓氏雖然不能改變，也可以帶著意義：字義（葉＝葉子）或讀音聯想（朱→主），以及和名字連起來讀成的詞（朱恩慈→主恩慈）
    const se = sur ? ((kw().CH && kw().CH.s) || {})[sur] : null;
    const cut = (t) => t.replace(/^…[，。；、：]+/, '…').replace(/[，；：。、]$/, '');
    let surSrc = null, sph = null;
    if (se) {
      let t = se.h ? `姓「${sur}」不能改變，按讀音可以聯想到「${se.h}」（${se.hm}）` : `姓「${sur}」是「${se.m}」的意思`;
      t += se.v ? `：聖經說：「${cut(se.v[2])}」（${se.v[0]}）。` : '。';
      if (se.s && se.s[0]) t += `恢復本註解說：「${cut(se.s[0][1])}」（${se.s[0][0]}）。`;
      const shy = kw().hymns('s', sur, 1);
      if (shy.length) t += `相關詩歌：${kw().hymnText(shy)}。`;
      paras.push(t);
      surSrc = { zh: se.h || sur, m: se.h ? se.hm : se.m, vt: se.v ? se.v[2] : '', refs: se.v ? se.v[0] : '', k: se.v ? kw().kOf(se.v[1]) : null,
        rv: (se.s || []).map(([r, g]) => ({ ref: r, gloss: g, k: kw().refK(r) })), tags: se.g || [], chr: true, hy: kw().hymns('s', sur, 2), label: se.h ? `姓「${sur}」→ 讀音「${se.h}」` : `姓「${sur}」` };
      sph = se.p && se.p[[...given][0]];
      // 讀音聯想到的字是「主、恩、心」這類可以組字的字：朱恩典 → 主恩典＝主的恩典
      const cv = !sph && se.h && CONN()[se.h];
      if (cv && cv[5] !== 'post') {
        const t2 = whole ? given : (chars.map((x) => (x.src[0] && x.src[0].chr ? x.src[0].m.split('、')[0] : x.c)).join(''));
        sph = [se.h + given, '', null, '', 0, cv[1].replace('{t}', whole ? given : t2)];
        paras.push(`姓和名字連起來讀，「${sur}${given}」可以讀作「${se.h}${given}」，就是「${sph[5]}」。`);
      } else if (sph) paras.push(`姓和名字連起來讀，「${[...sur].pop()}${[...given][0]}」${se.h && sph[0][0] === se.h ? '聽起來像' : '就是'}「${sph[0]}」：聖經說：「${cut(sph[3])}」（${sph[1]}）。` +
        ([...given].length > 1 ? `所以「${sur}${given}」也可以讀作「${sph[0]}${[...given].slice(1).join('')}」。` : ''));
    }
    if (whole) {
      const bits = [whole.m, whole.story, whole.rv && whole.rv[0] ? `恢復本註解說：「${whole.rv[0].gloss}」（${whole.rv[0].ref}）` : ''].filter(Boolean).map((x) => x.replace(/[。，]$/, ''));
      paras.push(`「${given}」本身就是${whole.kind}：${bits.join('。')}` + (whole.hy && whole.hy.length ? `。相關詩歌：${kw().hymnText(whole.hy.slice(0, 2))}。` : ''));
    }
    const skip = (x, i) => i === 0 && sph && sph[1] && !(x.src[0] && x.src[0].chr && !x.src[0].homo && !x.src[0].plain);
    if (!whole) chars.forEach((x, i) => {
      if (skip(x, i)) return;
      let s = x.src[0];
      if (s && s.homo) {
        const h = s.homo;
        let t = h.neg ? `「${x.c}」${h.gloss ? '是' + h.gloss : ''}，但${h.neg}，所以不從聖經解釋這個字。`
          : h.gloss ? `「${x.c}」是「${h.gloss}」的意思，聖經裏沒有直接相關的經文。` : `「${x.c}」在聖經裏沒有直接相關的經文。`;
        t += `按讀音可以聯想到${h.same ? '同音的' : '音近的'}「${s.zh}」（${h.py}），就是「${s.m}」：`;
        if (s.vt) t += `聖經說：「${s.vt.replace(/^…[，。；、：]+/, '…').replace(/[，；：。、]$/, '')}」（${s.refs}）。`;
        if (s.rv[0]) t += `恢復本註解說：「${s.rv[0].gloss.replace(/[。；]$/, '')}」（${s.rv[0].ref}）。`;
        if (s.hy && s.hy.length) t += `相關詩歌：${kw().hymnText(s.hy.slice(0, 1))}。`;
        paras.push(t);
        return;
      }
      if (s && s.plain) { paras.push(`「${x.c}」是「${s.m}」的意思。`); return; }
      if (s && s.chr) {
        let t = `「${x.c}」是「${s.m}」的意思。`;
        if (s.vt) t += `聖經說：「${s.vt.replace(/^…[，。；、：]+/, '…').replace(/[，；：。、]$/, '')}」（${s.refs}）。`;
        if (s.rv[0]) t += `恢復本註解說：「${s.rv[0].gloss.replace(/[。；]$/, '')}」（${s.rv[0].ref}）。`;
        if (s.hy && s.hy.length) t += `相關詩歌：${kw().hymnText(s.hy.slice(0, 1))}。`;
        paras.push(t);
        return;
      }
      if (!s) { paras.push(`「${x.c}」：聖經裏沒有直接相關的詞語。`); return; }
      if (s.conn) {
        const nx = x.src[1];
        const note = nx && nx.rv && nx.rv[0] ? `：「${nx.rv[0].gloss}」（${nx.rv[0].ref}）` : nx && nx.m ? '：' + nx.m + '。' : '。';
        paras.push(`「${x.c}」是${s.m}${nx ? (nx.zh !== x.c ? `，聖經裏的「${nx.zh}」` : '') + note : '。'}`);
        return;
      }
      let t = `「${x.c}」取自聖經的「${s.zh}」${s.o ? `（原文 ${s.o.split(' / ')[0]}）` : ''}：${s.person ? (s.story || s.m) : (s.m || '')}`;
      if (s.rv && s.rv[0]) t += `。恢復本註解說：「${s.rv[0].gloss}」（${s.rv[0].ref}）`;
      if (x.src[1]) t += `。也可以連到「${x.src[1].zh}」${x.src[1].rv && x.src[1].rv[0] ? `：「${x.src[1].rv[0].gloss}」（${x.src[1].rv[0].ref}）` : x.src[1].m ? `：${x.src[1].m}` : ''}`;
      paras.push(t.replace(/。。/g, '。') + (/[。」）]$/.test(t) ? '' : '。'));
    });
    const cc = [...given];
    const word = (x) => (x.src[0] && x.src[0].chr ? x.src[0].m.split('、')[0] : x.src[0] ? x.src[0].zh : x.c);
    let joined = '';
    if (!whole && cc.length === 2 && CONN()[cc[0]] && !CHD()[cc[0]] && chars[1].src[0] && !chars[1].src[0].conn && CONN()[cc[0]][5] !== 'post') {
      joined = CONN()[cc[0]][1].replace('{t}', word(chars[1]));
      paras.push(`兩個字合起來是「${joined}」。`);
    }
    if (homo && homoSrc) paras.push(`兩個字合起來，讀起來像「${homo.w}」${homoSrc.rv[0] ? `：「${homoSrc.rv[0].gloss}」（${homoSrc.rv[0].ref}）` : '。'}`);
    if (bad) paras.push(`提醒：「${given}」的讀音和「${bad.w}」相同，取名時可以留意。`);
    // 結語：先說這個名字盼望孩子成為怎樣的人（用每個字自己的意思），再接上相符的神經綸中心思想（經文已比對恢復本）
    const E = (kw().CH && kw().CH.e) || {};
    const wishOf = (x) => { const s0 = x.src[0]; if (!s0) return ''; if (s0.chr) return s0.wish; const t = (s0.tags || []).find((g) => ECON[g]); return t ? ECON[t] : ''; };
    // 「其、以、主」這類組字用的字已由「合起來」的片語說明，不再另外套上意義
    const body = (joined ? chars.slice(1) : chars).filter((x) => !skip(x, chars.indexOf(x)));
    const wishes = whole ? [] : [...new Set(body.map(wishOf).filter(Boolean))];
    const homoTag = homoSrc ? (homoSrc.tags.split(' ').find((g) => E[g] && ECON[g]) || '') : '';
    if (homoTag && !wishes.includes(ECON[homoTag])) wishes.push(ECON[homoTag]);
    const say = (w) => (w.length > 1 ? w.slice(0, -1).join('，') + '，也' + w[w.length - 1] : w[0]);
    const end = [];
    if (se) {
      const lead = sph && sph[5] ? `連同姓氏，「${sur}${given}」讀作「${se.h}${given}」，就是「${sph[5]}」，`
        : sph ? `連同姓氏，「${sur}${given}」讀作「${sph[0]}${[...given].slice(1).join('')}」，` : `連同姓氏「${sur}」，`;
      const shared = (se.g || []).filter((t) => top.includes(t));
      end.push(`${lead}${joined ? `名字「${given}」是「${joined}」，` : ''}盼望孩子${say([se.w, ...wishes])}。` + (shared.length ? `姓和名字的意思彼此呼應（${shared.join('、')}）。` : ''));
    } else if (joined && wishes.length) end.push(`「${given}」是「${joined}」，盼望孩子${say(wishes)}。`);
    else if (wishes.length) end.push(`「${given}」這個名字，盼望孩子${say(wishes)}。`);
    else if (whole && top[0] && ECON[top[0]]) end.push(`「${given}」這個名字，盼望孩子${ECON[top[0]]}。`);
    // 每個字最主要的意義各取一個；整個名字是聖經詞語時，用它的意義
    const etags = [];
    const firstTag = (arr) => (arr || []).find((g) => E[g] && !etags.includes(g));
    if (whole) { const t = firstTag(whole.tags) || firstTag(top); if (t) etags.push(t); }
    else body.forEach((x) => { const t = firstTag(x.src[0] && x.src[0].tags); if (t && etags.length < 2) etags.push(t); });
    if (homoTag && !etags.includes(homoTag)) { if (etags.length >= 2) etags.pop(); etags.push(homoTag); }
    if (!etags.length && (whole || wishes.length)) { const t = firstTag(top); if (t) etags.push(t); }
    if (!etags.length && se) { const t = firstTag(se.g); if (t) etags.push(t); }
    etags.forEach((t) => end.push(E[t][0].replace(/。$/, '') + `（${E[t][1]}）。`));
    const homos = whole ? [] : chars.filter((x) => x.src[0] && x.src[0].homo);
    if (homos.length && end.length) {
      if (homos.length === cc.length) end.splice(1, 0, `按讀音，「${given}」也可以聽作「${chars.map((x) => x.src[0].zh).join('')}」。`);
      end.push(`（${homos.map((x) => `「${x.src[0].zh}」`).join('、')}是按讀音的聯想，原本的字義未必如此，但可以作為對孩子的祝福。）`);
    }
    if (end.length) paras.push(end.join(''));
    else if (!whole && !se) paras.push(`「${given}」的字義很美，但聖經裏沒有直接相關的經文和註解，讀音也找不到合適的聯想，這裏就不勉強附會。`);
    const econRefs = etags.map((t) => ({ zh: E[t][1], m: E[t][0].replace(/^.*?「([^」]+)」.*$/, '「$1」'), refs: E[t][1], k: kw().kOf(E[t][2]), rv: [], tags: [], label: '結語經文' }));
    const srcs = [];
    tg.forEach((h) => srcs.push({ zh: h.syn ? h.p.replace(/^…|…$/g, '') : h.cov.join(''), m: h.syn ? `意思相近（${h.syn[1]}≈${h.syn[0]}）` : '名字的字一起出現的經文', vt: h.p, refs: h.ref, k: kw().refK(h.ref),
      rv: h.note ? [{ ref: h.note.ref, gloss: h.note.gloss.replace(/。$/, ''), k: kw().refK(h.note.ref) }] : [], tags: [], chr: true, label: h.syn ? '意思相近的經文' : '一起出現的經文' }));
    if (surSrc) srcs.push(surSrc);
    if (sph && sph[1]) srcs.push({ zh: sph[0], m: '姓和名字連起來讀', vt: sph[3], refs: sph[1], k: kw().kOf(sph[2]), rv: [], tags: [], label: '連讀' });
    if (whole) srcs.push({ ...whole, label: whole.kind });
    if (!whole) chars.forEach((x, i) => !skip(x, i) && x.src.forEach((s) => { if (!s.conn && !(s.chr && !s.vt) && !srcs.some((y) => y.zh === s.zh)) srcs.push({ ...s, label: s.homo ? `「${x.c}」→ 讀音「${s.zh}」` : `「${x.c}」` }); }));
    if (homoSrc && !srcs.some((y) => y.zh === homoSrc.zh)) srcs.push(homoSrc);
    econRefs.forEach((e) => { if (!srcs.some((y) => y.refs === e.refs)) srcs.push(e); });
    const marks = window.pinyinPro ? [...window.pinyinPro.pinyin(sur, { surname: 'all', type: 'array' }), ...window.pinyinPro.pinyin(given, { type: 'array' })].join(' ') : '';
    return { sur, given, full: sur + given, marks, paras, srcs, top };
  }

  function srcHTML(s) {
    const rv = (s.rv || []).map((r) => `<div>「${esc(r.gloss)}」 <a href="${r.k ? RVURL(r.k[1], r.k[2]) : '#'}" target="_blank" rel="noopener">${esc(r.ref)}</a></div>`).join('');
    const ref = s.k ? `<a href="${ibLink([s.refs, s.k[0], s.k[1], s.k[2], s.k[3]])}" target="_blank" rel="noopener">📖 ${esc(String(s.refs).split('；')[0])}</a>` : '';
    return `<div class="src"><div class="src-h">${s.label ? `<span class="tag">${esc(s.label)}</span> ` : ''}<b>${esc(s.zh)}</b>${s.o ? `　<span class="orig">${origHTML(s.o)}</span>` : ''}</div>
${s.t || s.en ? `<div class="tr">${esc(s.t || '')}　${esc(s.en || '')}</div>` : ''}${s.m ? `<div>${esc(s.m)}</div>` : ''}${s.vt ? `<div class="vt">「${esc(s.vt.replace(/^…[，。；、：]+/, '…'))}」</div>` : ''}
${rv ? `<div class="rv">${rv}</div>` : ''}${ref ? `<div class="refs">${ref}</div>` : ''}${s.hy ? kw().hymnHTML(s.hy) : ''}</div>`;
  }
  function cardHTML(r) {
    return `<div class="mean-card" data-mean="1">
<div class="mean-name">${[...r.full].map((c, i) => `<span class="blk cnb">${esc(c)}</span>`).join('')}</div>
<div class="cn-py" style="text-align:center">${esc(r.marks)}</div>
<div class="mean-text">${r.paras.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
<div class="row"><h4>出處（原文、意義、恢復本註解、經節）</h4>${r.srcs.map(srcHTML).join('')}</div>
<div class="acts"><button type="button" class="act" data-meanact="copy">📋 複製</button><button type="button" class="act" data-meanact="shot">📷 存成圖片</button><button type="button" class="act line" data-meanact="line">分享到 LINE</button></div>
</div>`;
  }
  const text = (r) => `${tr(`「${r.full}」的屬靈意義`)}（${r.marks}）\n\n` + r.paras.join('\n') + '\n\n' + tr('出處') + '：' + [...new Set(r.srcs.flatMap((s) => [s.refs, s.rv && s.rv[0] && s.rv[0].ref]).filter(Boolean))].join('、');
  function shotHTML(r) {
    return `<div class="shot"><div class="s-cn" style="justify-content:center">${[...r.full].map((c) => `<span class="blk cnb">${esc(c)}</span>`).join('')}</div>
<div class="s-zh" style="text-align:center;font-family:var(--en);font-weight:400;color:var(--plum-2);font-size:22px">${esc(r.marks)}</div>
<div class="s-card">${r.paras.map((p) => `<div class="s-row" style="font-size:21px">${esc(p)}</div>`).join('')}</div>
<div class="s-foot"><span>👶 ${tr(SITE)}・${tr('名字的屬靈意義')}</span><span>${esc(pageUrl().replace(/^https?:\/\//, ''))}</span></div></div>`;
  }
  function bind(root, get) {
    root.addEventListener('click', (e) => {
      const say = e.target.closest('.say');
      if (say && root.querySelector('.mean-card')) { e.preventDefault(); speak(say.dataset.t, say.dataset.l); return; }
      const b = e.target.closest('[data-meanact]'); if (!b) return;
      const r = get(); if (!r) return;
      const fn = `${r.full}的屬靈意義.png`;
      if (b.dataset.meanact === 'copy') copyText(text(r) + '\n— ' + tr(SITE) + ' ' + pageUrl());
      if (b.dataset.meanact === 'shot') saveImage(shotHTML(r), fn);
      if (b.dataset.meanact === 'line') shareLine(shotHTML(r), fn, `${tr(`「${r.full}」的屬靈意義`)}：${r.paras[1] || ''}`);
    });
  }
  window.BN.meaning = { explain, prefetch, cardHTML, bind, text };
})();
