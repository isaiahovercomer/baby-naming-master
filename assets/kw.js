/* 恢復本關鍵詞索引：父母的話 → 關鍵詞 → 註解中的意義；每個字 → 相關聖經詞語；兩字名字 → 諧音
   資料 data/terms.json（source/build_terms.py 從恢復本全部註解整理）：{詞語: {g:[意義標籤], s:[[註解出處, 句子]], v:[經節, [書,章,節]], p:'qi4 min3'（兩字詞）, bad:1（含不好的字）}} */
(function () {
  'use strict';
  let T = null, CH = null, HY = null, loading = null; // HY：詩歌索引（data/hymns.json：大本詩歌、補充本的編號與類別，不含歌詞） // CH：名字常用字的字義、經文、註解（data/chars.json，source/build_chars.py）
  const STOP = new Set('孩子 希望 成為 一生 一個 可以 能夠 願意 想要 父母 寶寶 生下 就是 我們 他們 自己 這個 那個 這樣 因為 所以 一樣 一直 都是 也是 不是 還是 已經 時候 地方 一起 喜歡 覺得 知道 認識 小孩 女兒 兒子 哥哥 姊姊 弟弟 妹妹 名字 中文 英文 意思 意義 有關 有關係 關聯 相關 關係 呼應 連結 相同 一對 一組 搭配 配合 對應 輩分 排行 老大 老二 老么'.split(' '));
  // 不適合用在名字裏的字
  // 出於敬畏，「神、主、耶、穌、基、督、聖、靈」不拿來組新名字（整理好的常見名字如「主恩」除外）
  const BAD = '神耶穌基督聖罪死惡魔鬼污淫偶殺敗毒病苦刑咒詛害災禍敵亡痲瘋盜姦謊詐怒恨墮邪暗獸屍墳糞醉牢囚哀哭喪痛傷損滅毀蛇蠍狼豬狗蟲蛆膿骸棺葬亂罰懲咎惱愁憂悲淚困窮賤奴婢娼妓瞎瘸啞聾癱貪妒驕狂傲蠢愚笨懶的了是在和與就也而並要有為把被這那我你他們之於向從對將所不都又或及但即乃凡每此該已嗎呢吧啊';
  const load = () => {
    if (T) return Promise.resolve(T);
    const json = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error('資料下載失敗'); return r.json(); });
    if (!loading) loading = Promise.all([
      json('data/terms.json?v=28'), json('data/chars.json?v=32'), json('data/hymns.json?v=29'),
    ]).then(([terms, chars, hymns]) => { T = terms; CH = chars; HY = hymns; return T; })
      .catch((e) => { loading = null; throw e; });
    return loading;
  };

  /** 從一段話抓出恢復本裏有解明的詞語（由長到短、不重疊） */
  function keywords(text) {
    if (!T || !text) return [];
    const s = text.replace(/\s+/g, '');
    const out = [], used = new Set();
    for (let i = 0; i < s.length; i++) {
      for (let L = Math.min(8, s.length - i); L >= 2; L--) {
        const w = s.substr(i, L);
        if (T[w] && !STOP.has(w) && !used.has(w)) {
          // 被更長的詞包住的短詞略過（「初熟的果子」裏的「果子」）
          out.push({ w, d: T[w], at: i, len: L });
          used.add(w);
          i += L - 1;
          break;
        }
      }
    }
    return out;
  }
  /** 組名字用的字（「的」和不適合的字除外：神的憐憫 → 憐、憫） */
  const NOTNAME = new Set('者之的了們所於乎而也其與及');
  const nameChars = (w) => [...w].filter((c) => okChar(c) && !NOTNAME.has(c));
  /** 關鍵詞歸納出的意義標籤（依出現次數排序） */
  function tagsOf(kws) {
    const c = new Map();
    kws.forEach((k, i) => (k.d.g || []).forEach((t, j) => c.set(t, (c.get(t) || 0) + 4 - j + (i === 0 ? 1 : 0))));
    return [...c.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }

  /** 字 → 相關的聖經詞語（有解明句子的、短的、出現多的優先） */
  let byChar = null;
  function charTerms(ch) {
    if (!T) return [];
    if (!byChar) {
      byChar = new Map();
      for (const [w, d] of Object.entries(T)) {
        if (d.bad || /[的之]/.test(w) && w.length > 4) continue;
        for (const c of new Set(w)) {
          if (!byChar.has(c)) byChar.set(c, []);
          byChar.get(c).push(w);
        }
      }
      const q = (w) => (T[w].s ? 6 : 0) + (T[w].g || []).length - Math.abs(w.length - 2) * 1.5 + (T[w].v ? 1 : 0);
      for (const [c, arr] of byChar) arr.sort((a, b) => q(b) - q(a));
    }
    return (byChar.get(ch) || []).map((w) => ({ w, d: T[w] }));
  }

  /** 兩字名字的諧音：恢復本裏讀音相同的兩字詞語（同聲調優先）；bad=諧音不佳 */
  const HSTOP = new Set('一起 一同 一座 一樣 一切 已成 神奇 成神 單一 一神 以為 意思 益處 一時 一次 一面 已經 異象 一生 一心 依舊 妻子 丈夫 兒子 女兒 婦人 男人 女人'.split(' '));
  let byPy = null;
  function homophones(name) {
    if (!T || [...name].length !== 2 || !window.pinyinPro) return [];
    if (!byPy) {
      byPy = new Map();
      for (const [w, d] of Object.entries(T)) if (d.p) {
        const k = d.p.replace(/\d/g, '');
        if (!byPy.has(k)) byPy.set(k, []);
        byPy.get(k).push(w);
      }
    }
    const p = window.pinyinPro.pinyin(name, { toneType: 'num', type: 'array' }).join(' ');
    const list = (byPy.get(p.replace(/\d/g, '')) || []).filter((w) => w !== name && !HSTOP.has(w) && (T[w].bad || (T[w].def && (T[w].g || []).length >= 2)));
    return list.map((w) => ({ w, d: T[w], same: T[w].p === p, bad: !!T[w].bad }))
      .sort((a, b) => (b.same - a.same) || ((b.d.s ? 1 : 0) - (a.d.s ? 1 : 0)) || ((b.d.g || []).length - (a.d.g || []).length));
  }
  const ZB = '創 出 利 民 申 書 士 得 撒上 撒下 王上 王下 代上 代下 拉 尼 斯 伯 詩 箴 傳 歌 賽 耶 哀 結 但 何 珥 摩 俄 拿 彌 鴻 哈 番 該 亞 瑪 太 可 路 約 徒 羅 林前 林後 加 弗 腓 西 帖前 帖後 提前 提後 多 門 來 雅 彼前 彼後 約壹 約貳 約參 猶 啟'.split(' ');
  const OSIS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
  /** 「啟14:4註2」→ [osis, 書卷序, 章, 節] */
  function refK(ref) {
    const m = /^(\D+?)(\d+)(?::(\d+))?/.exec(ref || '');
    if (!m) return null;
    const i = ZB.indexOf(m[1]);
    if (i < 0) return null;
    if (!m[3] && [31, 57, 63, 64, 65].includes(i + 1)) return [OSIS[i], i + 1, 1, +m[2]]; // 只有一章的書：「猶3」
    return [OSIS[i], i + 1, +m[2], +(m[3] || 0)];
  }

  /* 名字的字一起出現的經文（data/vp/xx.json，依字的編碼分 256 份，只下載用得到的那幾份） */
  const VP = {};
  const shardOf = (c) => c.codePointAt(0) % 256;
  async function vpLoad(pairs) {
    const need = [...new Set(pairs.map(([a, b]) => shardOf(a < b ? a : b)))].filter((s) => !(s in VP));
    await Promise.all(need.map((s) => fetch(`data/vp/${s.toString(16).padStart(2, '0')}.json?v=1`)
      .then((r) => { if (!r.ok) throw new Error('經文資料下載失敗'); return r.json(); }).then((j) => { VP[s] = j; })));
  }
  function vp(a, b) {
    if (a === b) return [];
    const [x, y] = a < b ? [a, b] : [b, a];
    const m = VP[shardOf(x)];
    return (m && m[x] && m[x][y]) || [];
  }
  /* 意思相近的字：名字的字在聖經裏沒有一起出現時，換成意思相近的字再找（曉光 → 晨光） */
  const SYN = ['晨早朝曉曙旦旭', '光明亮輝耀暉照曦燦', '恩惠慈憐憫', '喜樂歡悅欣怡愉', '安平寧康靜', '信誠實忠真', '盼望冀', '生活命', '青翠綠茂蒼',
    '美佳嘉善好麗秀', '義公正直', '聖潔純淨清', '榮耀華', '勝克凱捷', '堅固剛強毅勇', '智慧聰哲睿知', '福祉祥祺禧祿', '慕想念思渴戀', '泉源湧流溪河',
    '星辰', '雨霖霈露', '香馨芳芬', '磐石岩', '樹林森松柏', '愛慈', '恩寵', '望盼'];
  const synOf = (c) => [...new Set(SYN.filter((g) => g.includes(c)).join('').replace(new RegExp(c, 'g'), ''))];
  const kOf = (bcv) => (bcv ? [OSIS[bcv[0] - 1], bcv[0], bcv[1], bcv[2]] : null);
  /** 詞語 → 名字卡片用的「出處」 */
  function src(w, label) {
    const d = T && T[w]; if (!d) return null;
    const words = window.CN_WORDS || {};
    const cw = Object.values(words).find((x) => x.zh === w);
    return { kind: 't', zh: w, label: label || '', o: cw ? cw.o : '', t: cw ? cw.t : '', en: cw ? cw.en : '', m: cw ? cw.m : (d.g || []).join('、'),
      refs: d.v ? d.v[0] : '', k: d.v ? kOf(d.v[1]) : null, rv: (d.s || []).map(([r, g]) => ({ ref: r, gloss: g, k: refK(r) })), tags: (d.g || []).join(' '), hy: hymns('w', w, 2) };
  }
  /** 詩歌：kind 是 'c'（名字常用字）、's'（姓）、'w'（恢復本詞語） → [{book:'詩歌'|'補充本', n, cat, url}] */
  function hymns(kind, key, max = 3) {
    const ids = HY && HY[kind] && HY[kind][key];
    if (!ids) return [];
    return ids.slice(0, max).map((i) => { const [b, n, cat] = HY.h[i]; return { book: b ? '補充本' : '詩歌', n, cat, url: `https://www.hymnal.net/cn/hymn/${b ? 'ts' : 'ch'}/${n}` }; });
  }
  const hymnText = (hs) => hs.map((h) => `${h.book}第 ${h.n} 首（${h.cat}）`).join('、');
  const hymnHTML = (hs) => (hs && hs.length ? `<div class="hy">🎵 ${hs.map((h) => `<a href="${h.url}" target="_blank" rel="noopener">${h.book} ${h.n}</a><small>${h.cat.replace(/</g, '')}</small>`).join('')}</div>` : '');
  const okChar = (c) => /[一-鿿]/.test(c) && !BAD.includes(c);

  window.BN.kw = { load, vpLoad, vp, synOf, keywords, nameChars, tagsOf, charTerms, homophones, okChar, refK, kOf, src, hymns, hymnText, hymnHTML, get T() { return T; }, get CH() { return CH; } };
})();
