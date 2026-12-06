/* 主恢復寶寶命名大師・中文名字：依姓氏、性別、異象與期望、個性外貌，推薦 10 個中文名字
   計分：異象與期望 40＋個性外貌 15＋與姓氏唸起來的搭配 25＋常用度 10＋名字有聖經或恢復本註解出處 10；沒填的項目不計，再換算成 100 分 */
(function () {
  'use strict';
  const { N, esc, origHTML, RVURL, ibLink, copyText, saveImage, shareLine, speak, SITE, pageUrl } = window.BN;
  const tr = s => window.BNI18n ? window.BNI18n.t(s) : s;
  const WORDS = window.CN_WORDS || {}, NAMES = window.CN_NAMES || [];
  const GEN = { M: '男', F: '女', U: '男女皆可' };
  const POP = [0, 4, 7, 10];
  if (window.pinyinPro && window.pinyinPro.customPinyin) window.pinyinPro.customPinyin({ 郇: 'xún' }); // 錫安的古譯，召會中讀 xún
  const py = (s, opt = {}) => (window.pinyinPro ? window.pinyinPro.pinyin(s, { type: 'array', ...opt }) : []);
  // 姓和名分開轉拼音：姓用姓氏讀音，名字不受姓氏讀音影響（「郇」當姓讀 huán，名字裏讀 xún）
  const pyName = (sur, name, opt = {}) => [...py(sur, { ...opt, surname: 'all' }), ...py(name, opt)];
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
    const nums = pyName(sur, name, { toneType: 'num' });
    const s = nums.slice(0, [...sur].length), g = nums.slice([...sur].length);
    const ts = tone(s[s.length - 1]), t1 = tone(g[0]), t2 = tone(g[g.length - 1]);
    let v = 1; const bad = [], good = [];
    if ([...name].length === 1) { // 單名：姓和名兩個字
      if (ts === t1) { v -= 0.3; bad.push('姓和名同一個聲調，唸起來平板'); } else good.push('聲調一高一低，唸起來好聽');
      if (ts === 3 && t1 === 3) { v -= 0.3; bad.push('兩個三聲連讀會變調'); }
      if (strip(s[s.length - 1]) === strip(g[0])) { v -= 0.5; bad.push('姓和名同音'); }
      if (sur.includes(name)) { v -= 0.5; bad.push('名字和姓相同'); }
      return { v: Math.max(0, v), good, bad, marks: pyName(sur, name).join(' ') };
    }
    if (ts === t1 && t1 === t2) { v -= 0.5; bad.push('三個字同一個聲調，唸起來平板'); }
    else if (ts !== t1 && t1 !== t2) good.push('聲調高低起伏，唸起來好聽');
    if (t1 === 3 && t2 === 3) { v -= 0.3; bad.push('名字兩個三聲連讀會變調'); }
    if (name[0] !== name[1] && strip(g[0]) === strip(g[g.length - 1])) { v -= 0.6; bad.push('名字兩個字同音，聽起來像疊字'); }
    if (t2 === 3 && !(t1 === 3)) v -= 0.1;
    if (strip(s[s.length - 1]) === strip(g[0])) { v -= 0.5; bad.push('姓和名的第一個字同音'); }
    else if (strip(s[s.length - 1]).replace(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/, '') === strip(g[0]).replace(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/, '')) { v -= 0.15; bad.push('姓和名的第一個字押同一個韻'); }
    if ([...name].some((c) => sur.includes(c))) { v -= 0.5; bad.push('名字裏有和姓相同的字'); }
    const marks = pyName(sur, name).join(' ');
    return { v: Math.max(0, v), good, bad, marks };
  }

  // 組字用的字：意思、組合時的說法（{t}＝取自的詞語）、意義標籤、對應的屬靈詞語、性別傾向
  const CONN = {
    其: ['祂的、神的', '祂（神）的{t}', '屬神', '', '', 'pre'], 恩: ['恩典', '蒙恩而有{t}', '恩典', 'grace', '', 'both'], 主: ['主', '主的{t}', '屬神', '', '', 'pre'],
    蒙: ['蒙受', '蒙{t}', '恩典', '', '', 'pre'], 承: ['承受', '承受{t}', '祝福', '', 'M', 'pre'], 慕: ['愛慕', '愛慕{t}', '敬拜', '', '', 'pre'],
    以: ['以……為', '以{t}為生命', '', '', '', 'pre'], 心: ['心', '心中有{t}', '愛', '', '', 'both'], 信: ['信心', '憑信得著{t}', '信心', 'faith', 'M', 'pre'],
    安: ['平安', '在{t}中有平安', '平安', 'peace', '', 'post'], 樂: ['喜樂', '以{t}為樂', '喜樂', 'joy', '', 'post'], 光: ['光', '{t}的光', '光', 'light', '', 'post'],
    靈: ['靈', '在靈裏享受{t}', '屬神', 'spirit', '', 'post'], 愛: ['愛', '愛{t}', '愛', 'love', '', 'pre'], 頌: ['頌讚', '頌讚{t}', '讚美', 'praise', '', 'pre'],
    欣: ['欣喜', '因{t}而欣喜', '喜樂', 'joy', 'F', 'post'], 悅: ['喜悅', '以{t}為喜悅', '喜樂', 'joy', 'F', 'both'], 初: ['起初', '起初的{t}', '愛', 'love', '', 'pre'], 晨: ['早晨', '每早晨都是新的{t}', '新生', 'dawn', '', 'pre'], 慈: ['恩慈', '恩慈與{t}', '溫柔', 'kindness', 'F', 'post'],
    惠: ['恩惠', '{t}與恩惠', '恩典', 'grace', 'F', 'post'], 嘉: ['嘉美', '嘉美的{t}', '美麗', '', 'F', 'pre'], 睿: ['睿智', '有智慧的{t}', '智慧', 'wisdom', 'M', 'pre'],
    寧: ['安寧', '{t}與安寧', '平安', 'peace', 'F', 'post'], 念: ['記念', '記念{t}', '記念', '', '', 'pre'], 望: ['盼望', '盼望{t}', '盼望', 'hope', '', 'pre'],
    恆: ['恆久', '恆久的{t}', '堅定', '', 'M', 'pre'], 誠: ['真誠', '真誠的{t}', '真理', '', 'M', 'pre'], 謙: ['謙卑', '謙卑而有{t}', '謙卑', 'humble', '', 'pre'],
    柔: ['柔和', '柔和的{t}', '溫柔', 'meek', 'F', 'post'], 詩: ['詩歌', '{t}的詩歌', '讚美', 'song', 'F', 'pre'], 馨: ['馨香', '{t}的馨香', '甘甜', 'fragrance', 'F', 'post'],
    霖: ['甘霖', '{t}如甘霖', '豐盛', 'living_water', '', 'post'], 琳: ['美玉', '如美玉的{t}', '寶貴', '', 'F', 'post'], 賜: ['賜予', '神所賜的{t}', '恩賜', 'gift', '', 'pre'],
    宣: ['宣揚', '宣揚{t}', '傳福音', '', 'M', 'pre'], 得: ['得著', '得著{t}', '得勝', '', 'M', 'pre'], 雅: ['優雅', '優雅的{t}', '美麗', '', 'F', 'pre'],
  };
  // 常用來取名的字；不常用的字（例如「皿」）只放在「其、以、主……」後面，組成像「其憫」這樣的名字
  const COMMON = '雅婷怡欣佳佩宜君慧美玲芳雯靜淑惠珊琪涵萱妍柔瑜瑄筠彤晴安寧心恩慈樂恬詩語晨曦星月雨霖琳馨薇蓉芸貞潔真誠信義仁禮智勇毅剛強偉傑豪宇軒翔鴻浩澤宏志明光亮輝耀華文斌彬承恆嘉睿哲思維祐佑賜福祥平和康健喜悅頌歌詠讚望愛慕念謙沐霈澄清淳昕晞曜昱立建主以約迦彼得撒拿但琦瑋璇瑩璟瑞珍珠寶玉晶鈞銘森林柏松桐楓樺蘭荷蓮菁茵芊芷若沁泉潤霓霞欽敬崇尊榮卓越凱勝冠磐石峰岳川海洋江河舟航帆遠達道理德善良正直謹恕寬容喬依伊亞妮娜莉莎蕾菲婕媛嫣姿晏昀暄暖晟昊宸宥翊翰奕修齊允亦宣憫憐果實穗麥橄欖新晴初郇芯悅妤依書庭沛芷羽溱筑予歆品言牧豫沐祐諾澔呈允博翔';
  const NAMECHARS = new Set([...NAMES.flatMap((x) => [...x.n]), ...Object.keys(CONN), ...COMMON]);
  // 名字的性別傾向：參考內政部《全國姓名統計分析》常見的女孩、男孩名字（淑芬、雅婷、品妍、子晴、苡菲、雨霏；家豪、承恩、宥廷、恩碩），
  // 以及召會大學以下年輕一代的名字用字（只統計每個字在弟兄、姊妹名字裏出現的次數，不收錄任何人的名字）：
  // 姊妹常用心、芯、悅（近年很多女兒取這個字）、初（起初的愛，近年常用）、琳、愛、妤、依、書、庭、芷、晴……，心部的字女孩居多；「郇」（錫安的古譯，指得勝者）多用在女孩名字（新郇、心郇、慕郇、悅郇）；弟兄常用翔、凱、宇、光、宏、允、柏、博、勝……；恩、新、子、佳、品男女都用
  const FEM = new Set('郇雅欣慈惠嘉柔詩馨琳寧恬曦婷娟美麗珍珠玫蓮怡淑玲芳芬秀琴貞慧珊琪涵萱妍瑜瑄筠彤晴薇蓉芸潔菁茵芊芷沁霓霞妮娜莉莎蕾菲婕媛嫣姿昀暄苡霏蓁璇瑩玥芯嫻婉蘭荷梅雯綺夢瑤茜倩妤芮佩甯珈婧萍依伊心悅愛書庭沛真純羽溱筑雨容願琦歆如韻懿予云珮靜華');
  const FEM1 = new Set('慕念思憶懷悠宜佳語若君霖晶寶頌詠以昕言亞思');
  const MAS = new Set('承信睿恆誠得剛毅勝冠磐柏建偉強雄軍豪志宏俊傑翰宇碩廷勇威武鴻浩峰岳磊鋒凱彬斌昊宸翔軒哲銘鈞達齊勳棟樑鵬龍虎霆關光允博呈榮祥祐諾德立揚澔湧育峻政尚聖宗智享道永');
  // 召會大學以下年輕一代名字裏出現較多次的字（姊妹／弟兄）
  const YOUNG = { F: new Set('初心芯悅琳愛妤依書庭沛真芷慧潔晴羽純馨怡恩新以語佳品昕言慈子'), M: new Set('初翔凱宇光宏允柏博呈榮祥勝祐建諾恩新子晨樂佳品') };
  const femOf = (n) => { let f = 0, m = 0; [...n].forEach((c) => { if (FEM.has(c)) f += 1; else if (FEM1.has(c)) f += 0.5; if (MAS.has(c)) m += 1; }); return { f, m }; };
  const genderOf = (n) => { const { f, m } = femOf(n); return f >= 1 && f > m ? 'F' : m > 0 && m > f ? 'M' : 'U'; };
  // 女孩：同音或音近、加上部首後更像女孩名字的字（新→馨、心→芯、月→玥、主→珠、其→琪）
  const FEMV = { 新: '馨欣昕', 心: '芯馨欣', 信: '馨欣', 興: '馨', 星: '馨', 欣: '馨', 主: '珠', 其: '琪', 以: '怡', 義: '怡', 意: '怡', 非: '霏菲', 林: '琳霖', 加: '嘉', 家: '嘉佳',
    真: '蓁珍', 貞: '蓁珍', 靈: '玲', 令: '玲', 宣: '萱瑄', 亭: '婷', 庭: '婷', 廷: '婷', 宇: '瑜語', 予: '妤瑜', 余: '瑜', 月: '玥悅', 越: '悅玥', 約: '悅',
    經: '菁晶', 精: '菁晶', 青: '晴菁', 清: '晴', 文: '雯', 聞: '雯', 方: '芳', 平: '萍', 為: '薇', 維: '薇', 偉: '薇', 磊: '蕾', 傑: '潔', 節: '潔', 捷: '潔', 獻: '嫻', 賢: '嫻', 顯: '嫻' };
  const COMP = { 芯: '心草字頭', 菲: '非草字頭', 霏: '非雨字頭', 琪: '其玉字旁', 琳: '林玉字旁', 霖: '林雨字頭', 玥: '月玉字旁', 瑄: '宣玉字旁', 萱: '宣草字頭', 婷: '亭女字旁',
    妤: '予女字旁', 菁: '青草字頭', 晴: '青日字旁', 雯: '文雨字頭', 芳: '方草字頭', 萍: '平草字頭', 玲: '令玉字旁', 嘉: '加' };
  const pyBare = (c) => (py(c, { toneType: 'none' })[0] || '');
  const sameSound = (a, b) => (py(a, { toneType: 'num' })[0] === py(b, { toneType: 'num' })[0] ? '相同' : pyBare(a) === pyBare(b) ? '相同（聲調不同）' : '相近');
  function femVariants(c) {
    const C = (window.BN.kw.CH && window.BN.kw.CH.c) || {};
    return [...(FEMV[c] || '')].filter((v) => C[v] && !(C[v].g || []).includes('不用')).sort((a, b) => !!C[b].v - !!C[a].v);
  }
  function viaText(v, b) {
    const d = ((window.BN.kw.CH && window.BN.kw.CH.c) || {})[v] || {}, cp = COMP[v];
    const m = d.m ? `，意思是${d.m}` : '';
    return cp && cp[0] === b && cp.length > 1 ? `「${v}」是「${b}」加上${cp.slice(1)}，讀音${sameSound(v, b)}${m}` : `「${v}」和「${b}」讀音${sameSound(v, b)}${m}`;
  }
  /** 單一個字的出處卡（data/chars.json） */
  function charSrc(c) {
    const kw = window.BN.kw, d = ((kw.CH && kw.CH.c) || {})[c];
    if (!d || !d.v) return null;
    return { zh: c, m: d.m, o: '', t: '', en: '', vt: d.v[2], refs: d.v[0], k: kw.kOf(d.v[1]), rv: (d.s || []).map(([r, g]) => ({ ref: r, gloss: g, k: kw.refK(r) })), tags: (d.g || []).join(' '), hy: kw.hymns('c', c, 2) };
  }

  /** 兄姊的名字 → 輩分字（固定在第幾個字） */
  function generation(sibs) {
    const g = sibs.map((x) => [...x]).filter((x) => x.length === 2);
    if (!g.length) return [];
    if (g.length >= 2) return [0, 1].filter((p) => g.every((x) => x[p] === g[0][p])).map((p) => ({ pos: p, ch: g[0][p], sure: true }));
    return [{ pos: 0, ch: g[0][0], sure: false }, { pos: 1, ch: g[0][1], sure: false }];
  }
  const givenOf = (s, sur) => {
    const c = [...(s || '').replace(/[^一-鿿]/g, '')];
    if (sur && c.length >= 3 && c.slice(0, [...sur].length).join('') === sur) return c.slice([...sur].length).join('');
    return c.length >= 3 ? c.slice(c.length - 2).join('') : c.join('');
  };

  /** 從關鍵詞、兄姊的輩分字組出新名字 */
  function generate(kws, gens, wantV, gender) {
    const kw = window.BN.kw; const out = new Map();
    const keyChars = [];
    kws.forEach((k) => kw.nameChars(k.w).forEach((c) => { if (!keyChars.some((x) => x.c === c)) keyChars.push({ c, t: k.w }); }));
    // 女孩：關鍵詞的字都是男孩常用的字（得勝者→得、勝），另外從字典找有同樣意義、男女都適合的字（得勝→凱）
    if (gender === 'F' && keyChars.length && keyChars.every((x) => MAS.has(x.c))) {
      const C0 = (kw.CH && kw.CH.c) || {};
      const D = window.BN.detect;
      kws.forEach((k) => D.vision(k.w).forEach((tag) => Object.entries(C0)
        .filter(([c, d]) => (d.g || []).includes(tag) && d.v && COMMON.includes(c) && !MAS.has(c) && !keyChars.some((x) => x.c === c)
          && (D.VISION[tag] || [tag]).some((w) => (d.m + (d.w || '')).includes(w)))
        .slice(0, 3).forEach(([c, d]) => keyChars.push({ c, t: tag, m: d.m }))));
    }
    // 期望的意義標籤 → 對應的屬靈詞語的字（恩典→恩）
    Object.entries(CONN).forEach(([c, v]) => { if (v[2] && wantV.includes(v[2]) && !keyChars.some((x) => x.c === c)) keyChars.push({ c, t: '', conn: true }); });
    const add = (name, parts) => {
      if ([...name].length !== 2 || name[0] === name[1] || out.has(name)) return;
      out.set(name, parts);
    };
    const conns = Object.keys(CONN);
    const PRE = conns.filter((c) => CONN[c][5] !== 'post'), POST = conns.filter((c) => CONN[c][5] !== 'pre');
    for (const k of keyChars.filter((x) => !x.conn)) {
      for (const c of PRE) add(c + k.c, [{ c, conn: 1 }, { c: k.c, t: k.t, m: k.m }]);
      if (NAMECHARS.has(k.c)) for (const c of POST) add(k.c + c, [{ c: k.c, t: k.t, m: k.m }, { c, conn: 1 }]);
    }
    const kk = keyChars.filter((x) => !x.conn && NAMECHARS.has(x.c));
    for (const a of kk) for (const b of kk) if (a.c !== b.c && (a.t !== b.t || a.t.indexOf(a.c) < a.t.indexOf(b.c))) add(a.c + b.c, [{ c: a.c, t: a.t, m: a.m }, { c: b.c, t: b.t, m: b.m }]);
    // 兄姊的輩分字固定在同一個位置
    for (const g of gens) {
      const roleOk = (c) => (g.pos === 0 ? CONN[c][5] !== 'pre' : CONN[c][5] !== 'post');
      const pool = [...keyChars.filter((x) => !x.conn && NAMECHARS.has(x.c)), ...conns.filter(roleOk).map((c) => ({ c, conn: 1 }))];
      for (const p of pool) {
        if (p.c === g.ch) continue;
        const gp = { c: g.ch, gen: 1, base: g.base }, other = p.conn ? { c: p.c, conn: 1 } : { c: p.c, t: p.t, m: p.m };
        const parts = g.pos === 0 ? [gp, other] : [other, gp];
        const name = parts.map((x) => x.c).join('');
        if (!out.has(name)) out.set(name, parts);
      }
    }
    // 女孩：名字裏沒有女孩常用的字，就把同音的字換成加上部首的字（主恩→珠恩，讀起來還是「主恩」）
    if (gender === 'F') {
      for (const [name, parts] of [...out.entries()]) {
        if (genderOf(name) === 'F') continue;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i]; if (p.via || p.base) continue;
          const v = femVariants(p.c).find((v) => !name.includes(v));
          if (!v) continue;
          const np = parts.slice(); np[i] = { ...p, c: v, via: p.c };
          const nn = np.map((x) => x.c).join('');
          if (!out.has(nn) && nn[0] !== nn[1] && [...nn].every((c) => COMMON.includes(c) || CONN[c])) out.set(nn, np);
          break;
        }
      }
    }
    // 組成名字卡片要的資料
    const C = (kw.CH && kw.CH.c) || {};
    return [...out.entries()].map(([name, parts]) => {
      const desc = [], tags = new Set(), srcs = [];
      const addTags = (c) => ((C[c] && C[c].g) || []).forEach((t) => t !== '不用' && tags.add(t));
      parts.forEach((p) => {
        const o = p.via || p.c; // 原來的字（換了部首的字照原來的字解釋，另外說明讀音）
        if (p.via) { desc.push(viaText(p.c, p.via)); addTags(p.c); const cs = charSrc(p.c); if (cs) srcs.push(cs); }
        if (p.t) { desc.push(p.m ? `「${p.c}」是${p.m}，有「${p.t}」的意思` : p.via ? `「${o}」取自「${p.t}」` : `「${p.c}」取自「${p.t}」`); const sr = kw.src(p.t); if (sr) { srcs.push(sr); sr.tags.split(' ').forEach((t) => t && tags.add(t)); } }
        else if (CONN[o]) { const v = CONN[o]; if (!p.via) desc.push(`「${p.c}」是${v[0]}`); if (v[2]) tags.add(v[2]); if (v[3] && WORDS[v[3]]) srcs.push(source({ w: v[3] })); }
        else if (p.gen) {
          desc.push(p.base ? `${viaText(p.c, p.base)}，和兄姊名字裏的「${p.base}」相呼應` : `「${p.c}」是兄姊名字裏的輩分字${C[p.c] ? `，意思是${C[p.c].m}` : ''}`);
          addTags(p.c); const cs = charSrc(p.c); if (cs) srcs.push(cs);
        }
      });
      const key = parts.find((p) => p.t), conn = parts.find((p) => p.conn && CONN[p.via || p.c]);
      const co = conn && (conn.via || conn.c);
      let whole = '';
      if (key && conn && parts[0] === conn) whole = CONN[co][1].replace('{t}', key.t);
      else if (key && conn) whole = `${key.t.includes('的') ? key.t.slice(key.t.lastIndexOf('的') + 1) : key.t}與${CONN[co][0].split('、')[0]}`;
      if (whole && parts.some((p) => p.via)) whole = `${parts.map((p) => p.via || p.c).join('')}」，就是「${whole}`;
      const pop = [...name].every((c) => NAMECHARS.has(c)) ? 2 : 1;
      const sib = parts.find((p) => p.gen);
      return { n: name, g: genderOf(name), gen: 1, parts, desc, whole, tags, srcs: srcs.filter((v, i, a) => a.findIndex((x) => x.zh === v.zh) === i), pop, keyed: !!key,
        via: parts.find((p) => p.via), sibCh: sib ? sib.c : '' };
    });
  }

  /** 單名的候選：名字常用字裏、有聖經連結的字（data/chars.json） */
  let SINGLES = null;
  function singles() {
    if (SINGLES) return SINGLES;
    const kw = window.BN.kw, C = (kw.CH && kw.CH.c) || {};
    SINGLES = Object.entries(C).filter(([c, d]) => d.v && NAMECHARS.has(c) && !(d.g || []).includes('不用') && !BAD_SINGLE.has(c)).map(([c, d]) => ({
      n: c, g: genderOf(c), why: `${d.m}${d.w ? '：盼望孩子' + d.w : ''}。`, tags: new Set(d.g || []), traits: [], pop: COMMON.includes(c) ? 2 : 1,
      srcs: [{ zh: c, m: d.m, o: '', t: '', en: '', vt: d.v[2], refs: d.v[0], k: kw.kOf(d.v[1]), rv: (d.s || []).map(([r, g]) => ({ ref: r, gloss: g, k: kw.refK(r) })), tags: (d.g || []).join(' '), hy: kw.hymns('c', c, 2) }],
      text: [d.m, d.w].join(' ') }));
    return SINGLES;
  }
  const BAD_SINGLE = new Set('以其主蒙得承亦伊亞莉娜莎迦彼撒拿但約');
  function recommend(q) {
    const single = q.len === 1;
    const sur = (q.surname || '').replace(/[^一-鿿]/g, '').slice(0, 2);
    const wantV = window.BN.detect.vision(q.vision), wantT = window.BN.detect.traits(q.traits);
    const baseV = wantV.slice(); // 父母直接寫的期望；從恢復本關鍵詞延伸出的意義只算一半
    (q.extraV || []).forEach((t) => { if (!wantV.includes(t)) wantV.push(t); });
    const traitAsV = window.BN.detect.vision(q.traits).filter((t) => !wantV.includes(t));
    const sibs = (q.siblings || []).map((x) => givenOf(x, sur)).filter(Boolean);
    const gens = single ? [] : generation(sibs);
    // 兄姊名字的字換成同音、加上部首的字（哥哥「新獻」→ 妹妹「馨○」）
    if (q.gender === 'F') gens.slice().forEach((g) => femVariants(g.ch).slice(0, 2).forEach((v) => gens.push({ pos: g.pos, ch: v, base: g.ch, sure: false })));
    const link = !!q.sibLink && sibs.length > 0;
    const C = (window.BN.kw.CH && window.BN.kw.CH.c) || {};
    const sibTags = new Set(sibs.flatMap((s) => [...s].flatMap((c) => (C[c] && C[c].g) || [])).filter((t) => t !== '不用'));
    const kws = q.kws || [];
    const useV = wantV.length > 0, useT = wantT.length + traitAsV.length > 0, useS = !!sur, useG = gens.length > 0, useK = kws.length > 0;
    // 姓氏的字義或讀音聯想（data/chars.json 的 s：葉＝葉子、吳→無），以及和名字第一個字連成的詞（吳＋論＝無論）
    const SE = useS ? ((window.BN.kw.CH && window.BN.kw.CH.s) || {})[sur] : null;
    const max = 10 + 10 + (useV ? 40 : 0) + (useT ? 15 : 0) + (useS ? 25 : 0) + (useG ? 20 : 0) + (useK ? 15 : 0) + (SE ? 10 : 0);
    // 候選：整理好的名字＋組出來的名字
    const cands = single ? singles().map((x) => ({ ...x })) : NAMES.map((x, i) => ({ n: x.n, g: x.g, why: x.why, tags: new Set([...x.tags.split(/\s+/), ...SRC[i].flatMap((s) => (s.tags || '').split(/\s+/))].filter(Boolean)),
      traits: x.tr2.split(/\s+/), srcs: SRC[i], pop: x.pop, text: [x.why, ...SRC[i].map((s) => s.m)].join(' ') }));
    const have = new Set(cands.map((c) => c.n));
    if (!single) generate(kws, gens, wantV, q.gender).forEach((x) => { if (!have.has(x.n)) cands.push({ ...x, why: x.desc.join('；') + (x.whole ? `；合起來是「${x.whole}」` : '') + '。', traits: [], text: x.desc.join(' ') }); });
    const out = [];
    for (const x of cands) {
      if (q.gender !== 'A' && x.g !== 'U' && x.g !== q.gender) continue;
      if (sibs.includes(x.n)) continue;
      // 女孩不用新組成、含男孩常用字的名字（劉嘉得、劉欣勝）
      if (q.gender === 'F' && x.gen && [...x.n].some((c) => MAS.has(c))) continue;
      const reasons = [];
      let pts = POP[x.pop] + (x.srcs.some((s) => s.rv.length) ? 10 : x.srcs.length ? 6 : 0);
      // 父母話裏的關鍵詞直接用在名字裏
      if (useK) {
        const hitK = kws.filter((k) => (x.gen && [...x.n].some((c) => k.w.includes(c))) || x.srcs.some((s) => s.zh === k.w) || k.w.includes(x.n) || (k.w.length >= 2 && (x.why || '').includes(k.w) && [...x.n].some((c) => k.w.includes(c))));
        if (hitK.length) { pts += 15; reasons.push(`取自你們寫的「${hitK.map((k) => k.w).join('」「')}」`); }
      }
      if (useV) {
        let hit = 0; const got = [];
        for (const t of wantV) {
          const wt = baseV.length && !baseV.includes(t) ? 0.5 : 1;
          if (x.tags.has(t)) { hit += wt; got.push(t); }
          else if ((window.BN.detect.VISION[t] || [t]).some((w) => w.length > 1 && x.text.includes(w))) { hit += 0.6 * wt; got.push(t); }
        }
        pts += Math.round(40 * Math.min(1, hit / Math.min(wantV.length, 2)));
        if (got.length) reasons.push(`呼應你們的期望：${got.join('、')}`);
      }
      if (useT) {
        let hit = 0; const got = [];
        for (const t of wantT) if (x.traits.includes(t) || x.tags.has(t)) { hit += 1; got.push(t); }
        for (const t of traitAsV) if (x.tags.has(t)) { hit += 0.8; got.push(t); }
        pts += Math.round(15 * Math.min(1, hit / Math.min(wantT.length + traitAsV.length, 2)));
        if (got.length) reasons.push(`和寶寶的特點相合：${[...new Set(got)].join('、')}`);
      }
      let sibHit = false;
      if (useG) {
        const g = gens.find((g) => [...x.n][g.pos] === g.ch);
        const nth = (g) => (g.pos === 0 ? '一' : '二');
        if (g && g.base) { pts += link ? 18 : 12; sibHit = true; reasons.push(`第${nth(g)}個字「${g.ch}」和兄姊（${sibs.join('、')}）名字裏的「${g.base}」讀音${sameSound(g.ch, g.base)}，字形更像女孩的名字`); }
        else if (g) { pts += g.sure || link ? 20 : 14; sibHit = true; reasons.push(`和兄姊（${sibs.join('、')}）一樣，第${nth(g)}個字用「${g.ch}」作輩分字`); }
      }
      if (sibs.length && !sibHit && sibTags.size) {
        const st = [...x.tags].filter((t) => sibTags.has(t));
        if (st.length) { pts += link ? 8 : 4; sibHit = true; reasons.push(`意思和兄姊的名字（${sibs.join('、')}）呼應：${st.slice(0, 2).join('、')}`); }
      }
      // 性別：女孩優先用女孩名字常用的字；男孩避開很女性化的字
      const fm = femOf(x.n);
      if (q.gender === 'F' && x.g !== 'F') {
        if (fm.m > 0) { pts -= 15; reasons.push(`注意：「${[...x.n].filter((c) => MAS.has(c)).join('、')}」比較常用在男孩的名字`); }
        else if (fm.f >= 1) pts += 5;
        else if (fm.f > 0) pts += 2;
        else if (x.gen || single) pts -= 3;
        if (x.via) reasons.push(`${viaText(x.via.c, x.via.via)}，更像女孩的名字`);
      } else if (q.gender === 'F') pts += 5;
      else if (q.gender === 'M' && x.g !== 'M' && fm.f >= 1 && fm.m === 0) pts -= 8;
      // 召會年輕一代常用的字
      const yset = q.gender === 'A' ? new Set([...YOUNG.F, ...YOUNG.M]) : YOUNG[q.gender];
      const yc = [...x.n].filter((c) => yset.has(c));
      if (yc.length) { pts += 4; reasons.push(`「${yc.join('」「')}」是召會年輕一代${q.gender === 'F' ? '姊妹' : q.gender === 'M' ? '弟兄' : ''}名字裏常用的字`); }
      // 諧音
      let homo = null;
      const hs = window.BN.kw.homophones(single ? sur + x.n : x.n);
      const bad = hs.find((h) => h.bad && h.same), good = hs.find((h) => !h.bad && (h.d.s || (h.d.g || []).length));
      if (bad) { pts -= 30; reasons.push(`注意：讀音和「${bad.w}」相同`); }
      else if (good && !single) { homo = good; pts += good.same ? 8 : 5; reasons.push(`讀起來像「${good.w}」${good.d.s ? '（' + good.d.s[0][0] + '）' : ''}`); }
      let h = null;
      if (useS) {
        h = harmony(sur, x.n);
        pts += Math.round(25 * h.v);
        reasons.push(`「${sur}${x.n}」（${h.marks}）` + (h.bad.length ? `：${h.bad.join('；')}` : h.good.length ? `：${h.good[0]}` : '：唸起來順口'));
      }
      if (SE) {
        const c0 = [...x.n][0], ph = SE.p && SE.p[c0];
        if (SE.h === '無') {
          // 姓讀作「無」：名字第一個字會被讀成否定（吳聖→無聖），只有「無瑕」這類好詞才加分
          if (ph && ph[4]) { pts += 8; reasons.push(`和姓連起來讀是「${ph[0]}」（${ph[1]}）`); }
          else { pts -= single ? 25 : 8; reasons.push(`注意：姓「${sur}」讀音同「無」，連起來讀像「無${c0}」`); }
        } else {
          const st = (SE.g || []).filter((t) => x.tags.has(t));
          if (st.length) { pts += 6; reasons.push(`接續姓「${sur}」${SE.h ? `（讀音同「${SE.h}」）` : ''}的意義：${st.join('、')}`); }
          if (ph && ph[4]) { pts += 8; reasons.push(`和姓連起來讀是「${ph[0]}」（${ph[1]}）`); }
        }
      }
      const from = x.srcs.map((s) => s.zh).filter((v, k, a) => a.indexOf(v) === k);
      if (from.length) reasons.push(`出自聖經的「${from.join('」「')}」` + (x.srcs.some((s) => s.rv.length) ? '，有恢復本註解解明' : ''));
      if (x.gen) reasons.push('照你們的話新組成的名字');
      else if (x.pop >= 3) reasons.push('召會中常見、親切的名字');
      let srcs = x.srcs;
      if (homo) { const hsrc = window.BN.kw.src(homo.w, '諧音'); if (hsrc) srcs = srcs.concat([hsrc]); }
      let why = x.why;
      if (homo && x.gen) why = why.replace(/。$/, '') + `；讀起來也像「${homo.w}」。`;
      const score = Math.max(1, Math.min(100, Math.round((pts / max) * 100)));
      out.push({ x: { n: x.n, g: x.g, why }, srcs, sur, se: SE || null, h, score, reasons, raw: pts + x.pop * 0.01, gen: !!x.gen, sib: sibHit, sibCh: x.sibCh || '' });
    }
    out.sort((a, b) => b.raw - a.raw);
    // 前十名裏組出來的和整理好的名字都要有
    const top = [], seen = new Set();
    const genCap = link ? 6 : 5;
    const genTop = out.filter((r) => r.gen).slice(0, genCap);
    // 父母寫了「要和哥哥姊姊的名字有關聯」：前十名至少放四個和兄姊名字有關的
    const order = link ? [...out.filter((r) => r.sib).slice(0, 8), ...out] : out;
    for (const r of order) {
      if (top.length >= 10) break;
      if (seen.has(r.x.n)) continue;
      if (link && !r.sib && top.filter((t) => t.sib).length < 4 && out.some((o) => o.sib && !seen.has(o.x.n))) continue;
      if (r.gen && top.filter((t) => t.gen).length >= genCap) continue;
      if (r.sibCh && top.filter((t) => t.sibCh === r.sibCh).length >= 3) continue;
      if (r.gen && top.filter((t) => t.gen && [...t.x.n].some((c) => [...r.x.n].includes(c) && !CONN[c])).length >= 2) continue; // 同一個取自關鍵詞的字最多兩個
      if (!r.gen && top.filter((t) => !t.gen).length >= 10 - Math.min(genTop.length, link ? 6 : 4) && genTop.some((g) => !seen.has(g.x.n))) continue;
      top.push(r); seen.add(r.x.n);
    }
    for (const r of [...out.filter((o) => !o.gen), ...out]) { if (top.length >= 10) break; if (!seen.has(r.x.n)) { top.push(r); seen.add(r.x.n); } }
    top.sort((a, b) => b.raw - a.raw);
    return { top, sur, wantV, wantT: wantT.concat(traitAsV), gens, sibs, kws };
  }

  // ---------- 卡片 ----------
  function srcHTML(s) {
    const rv = s.rv.map((r) => `<div>「${esc(r.gloss)}」 <a href="${r.k ? RVURL(r.k[1], r.k[2]) : '#'}" target="_blank" rel="noopener">${esc(r.ref)}</a></div>`).join('');
    const refLink = s.k ? `<a href="${ibLink([s.refs, s.k[0], s.k[1], s.k[2], s.k[3]])}" target="_blank" rel="noopener">📖 ${esc(s.refs.split('；')[0])}</a>` : esc(s.refs);
    return `<div class="src"><div class="src-h">${s.label ? `<span class="tag">${esc(s.label)}</span> ` : ''}<b>${esc(s.zh)}</b>${s.o ? `　<span class="orig">${origHTML(s.o)}</span>` : ''}</div>
${s.t || s.en ? `<div class="tr">${esc(s.t)}　${esc(s.en)}</div>` : ''}
<div>${esc(s.m)}</div>${s.vt ? `<div class="vt">「${esc(s.vt.replace(/^…[，。；、：]+/, '…'))}」</div>` : ''}
${rv ? `<div class="rv">${rv}</div>` : ''}
<div class="refs">${refLink}</div>${window.BN.kw && s.hy ? window.BN.kw.hymnHTML(s.hy) : ''}</div>`;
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
    const lines = [`${r.sur}${r.x.n}（${r.h ? r.h.marks : py(r.x.n).join(' ')}）｜${tr('推薦分')} ${r.score}`, `${tr('字義')}：${r.x.why}`];
    r.srcs.forEach((s) => {
      lines.push(`${tr('出處')}：${s.zh}　${s.o}（${s.t}，${s.en}）— ${s.m}　${s.refs}`);
      s.rv.forEach((v) => lines.push(`　${tr('恢復本註解')}：「${v.gloss}」（${v.ref}）`));
    });
    lines.push(tr('推薦理由') + '：' + r.reasons.map(tr).join('；'));
    return lines.join('\n');
  }
  const isHe = (s) => /[֐-׿]/.test(s);
  function shotOne(r) {
    const full = r.sur + r.x.n;
    return `<div class="shot">
<div class="s-cn">${[...full].map((c) => `<span class="blk cnb">${esc(c)}</span>`).join('')}</div>
<div class="s-zh" style="font-family:var(--en);font-weight:500;color:var(--plum-2)">${esc(r.h ? r.h.marks : py(r.x.n).join(' '))}　<b style="color:var(--berry-d);font-family:var(--zh)">${tr('推薦分')} ${r.score}</b></div>
<div class="s-card">
<div class="s-row"><b>${tr('字義')}</b>　${esc(r.x.why)}</div>
${r.srcs.map((s) => `<div class="s-row"><b>${esc(s.zh)}</b>　<span style="font-family:${isHe(s.o) ? 'var(--he)' : 'var(--gr)'};font-size:26px">${esc(s.o.split(' / ')[0])}</span>　${esc(s.m)}${s.rv[0] ? `<br><span style="font-size:19px;color:var(--plum-2)">${tr('恢復本註解')}：「${esc(s.rv[0].gloss)}」${esc(s.rv[0].ref)}</span>` : ''}</div>`).join('')}
<div class="s-row" style="font-size:19px;color:var(--plum-2)">${esc(r.reasons.slice(0, 3).map(tr).join('；'))}</div>
</div>
<div class="s-foot"><span>👶 ${tr(SITE)}</span><span>${esc(pageUrl().replace(/^https?:\/\//, ''))}</span></div></div>`;
  }
  function shotTop(list, who) {
    return `<div class="shot"><p class="s-title">${esc(who)}</p>
<div style="font-size:19px;color:var(--plum-2);margin-bottom:10px">${tr('依異象與期望、個性特點、與姓氏的搭配推薦的 TOP 10')}</div>
<div class="s-card">${list.map((r, i) => `<div class="s-li"><span class="rank" style="background:${['var(--butter)', 'var(--sky)', 'var(--mint)', 'var(--blush)', 'var(--lilac)'][i % 5]}">${i + 1}</span>
<div><div class="en" style="font-family:var(--zh);font-weight:700">${esc(r.sur + r.x.n)}</div><div class="zh">${esc(r.srcs.map((s) => s.zh).join('、'))}｜${esc(r.x.why.slice(0, 26))}${r.x.why.length > 26 ? '…' : ''}</div></div><span class="sc">${r.score}</span></div>`).join('')}</div>
<div class="s-foot"><span>👶 ${tr(SITE)}</span><span>${esc(pageUrl().replace(/^https?:\/\//, ''))}</span></div></div>`;
  }
  function bind(root, getList) {
    root.addEventListener('click', (e) => {
      const say = e.target.closest('.say');
      if (say) { e.preventDefault(); speak(say.dataset.t, say.dataset.l); return; }
      const b = e.target.closest('[data-cnact]'); if (!b) return;
      const r = getList()[+b.closest('.cn').dataset.cn]; if (!r) return;
      const fn = `${r.sur}${r.x.n}.png`;
      if (b.dataset.cnact === 'copy') copyText(text(r) + '\n— ' + tr(SITE) + ' ' + pageUrl());
      if (b.dataset.cnact === 'shot') saveImage(shotOne(r), fn);
      if (b.dataset.cnact === 'line') shareLine(shotOne(r), fn, `${r.sur}${r.x.n}：${r.x.why}`);
    });
  }
  window.BN.cn = { CONN, recommend, cardHTML, text, shotOne, shotTop, bind, harmony };
})();
