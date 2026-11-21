/* 推薦引擎：性別 15、發音 30、異象與期望 30、個性外貌 15、好唸常用 10；沒填的項目不計，最後換算成 0~100 */
(function () {
  'use strict';
  const { N, primaryEn } = window.BN;

  // 期望詞彙：標籤 → 使用者可能寫的字
  const VISION = {
    平安: ['平安', '和平', '安穩', '平靜', '安定', '安寧', 'peace'], 喜樂: ['喜樂', '快樂', '開心', '歡喜', '喜悅', '歡樂', 'joy'],
    恩典: ['恩典', '恩惠', '恩寵', '蒙恩', '施恩', 'grace'], 憐憫: ['憐憫', '憐恤', '慈悲', '同情'], 愛: ['蒙愛', '被愛', '愛主', '愛人', '愛神', '有愛', '愛心'],
    信心: ['信心', '相信', '信靠', '信仰', '信主'], 盼望: ['盼望', '希望', '期待', '應許'], 智慧: ['智慧', '聰明', '明白', '悟性', '有知識', '學問'],
    光: ['光', '明亮', '照亮', '光明', '發光', '照耀'], 生命: ['生命', '活力', '健康', '活潑的生命', '長大', '成長'], 救恩: ['救恩', '拯救', '得救', '救主'],
    讚美: ['讚美', '頌讚', '歌唱', '唱詩', '詩歌'], 敬拜: ['敬拜', '事奉神', '奉獻', '愛神'], 禱告: ['禱告', '祈禱', '呼求', '代禱'],
    聽見: ['聽見', '垂聽', '聽話', '順服'], 記念: ['記念', '紀念', '不忘'], 祝福: ['祝福', '福分', '蒙福', '有福', '賜福'], 加增: ['加增', '繁衍', '興旺', '擴張', '多結果子'],
    恩賜: ['恩賜', '賞賜', '禮物', '神所賜', '賜予', '禮物'], 幫助: ['幫助', '扶持', '助人', '幫助人'], 安慰: ['安慰', '鼓勵', '勸慰', '體貼'],
    勇敢: ['勇敢', '勇氣', '膽量', '剛強壯膽', '不怕', '勇士'], 力量: ['力量', '剛強', '有力', '堅強', '能力', '強壯'], 得勝: ['得勝', '勝利', '得勝者', '剛強', '凱旋'],
    君王: ['君王', '作王', '王', '掌權', '國度'], 尊貴: ['尊貴', '高貴', '公主', '王子', '尊榮', '榮耀'], 公義: ['公義', '正直', '公平', '正義'],
    聖潔: ['聖潔', '聖別', '分別為聖'], 純潔: ['純潔', '單純', '清潔', '純真', '潔白'], 忠信: ['忠信', '忠心', '可靠', '信實', '守信'],
    謙卑: ['謙卑', '謙和', '謙虛'], 溫柔: ['溫柔', '柔和', '溫和', '溫順'], 美麗: ['美麗', '漂亮', '美好', '俊美', '可愛', '美貌'],
    寶貴: ['寶貴', '珍貴', '寶石', '珍愛', '寶貝'], 建造: ['建造', '建立', '召會', '教會', '建殿'], 服事: ['服事', '服務', '事奉', '勞苦', '勤勞'],
    傳福音: ['傳福音', '福音', '帶人得救'], 申言: ['申言', '說神的話', '先知', '話語'], 領袖: ['領袖', '帶領', '領導'], 神同在: ['神同在', '與神同行', '同在', '神的家', '與主同行'],
    安息: ['安息', '休息', '安歇'], 變化: ['變化', '更新', '新人', '改變'], 新生: ['新生', '重生', '新的開始', '萌芽'], 笑: ['喜笑', '歡笑', '笑聲'],
    星: ['星', '星星', '星辰'], 自然: ['自然', '花', '樹', '園子'], 豐盛: ['豐盛', '豐富', '富足', '豐收', '肥美'], 自由: ['自由', '釋放'],
    友誼: ['友誼', '朋友', '友情', '交通', '同心', '合一'], 敬畏神: ['敬畏神', '敬畏', '敬虔', '虔誠', '尊敬神'], 屬神: ['屬神', '神的兒女', '神的百姓', '歸神'],
    真理: ['真理', '真實', '誠實', '神的話', '聖經'], 堅定: ['堅定', '穩固', '恆久', '持守', '堅持'], 甘甜: ['甘甜', '香氣', '甜美', '甜'], 長壽: ['長壽', '長命'],
    醫治: ['醫治', '健康', '痊癒'], 和睦: ['和睦', '和好', '和諧'], 慷慨: ['慷慨', '樂捐', '大方', '分享'], 異象: ['異象', '看見', '啟示'],
  };
  // 個性外貌詞彙
  const TRAITS = {
    活潑: ['活潑', '好動', '調皮', '精力'], 愛笑: ['愛笑', '笑咪咪', '開朗', '笑容'], 開朗: ['開朗', '外向', '陽光'], 安靜: ['安靜', '文靜', '乖巧', '內向', '沉穩'],
    溫柔: ['溫柔', '溫和', '柔和', '貼心'], 勇敢: ['勇敢', '膽大', '不怕'], 堅強: ['堅強', '堅毅', '有韌性', '倔強'], 聰明: ['聰明', '機靈', '伶俐', '反應快'],
    好學: ['好學', '愛讀書', '好奇'], 領導: ['領導', '有主見', '帶頭'], 有愛心: ['愛心', '善良', '有愛心'], 熱心: ['熱心', '熱情', '熱忱'],
    細心: ['細心', '仔細', '專注'], 創意: ['創意', '手巧', '愛畫畫', '藝術'], 手巧: ['手巧', '動手做'], 音樂: ['音樂', '愛唱歌', '唱歌', '樂器'],
    運動: ['運動', '跑跳', '敏捷'], 健壯: ['健壯', '壯', '強壯', '頭好壯壯', '大隻'], 高大: ['高大', '高', '長得高'], 嬌小: ['嬌小', '小隻', '迷你', '小小的'],
    漂亮: ['漂亮', '美麗', '美'], 帥氣: ['帥氣', '帥', '英俊'], 紅潤: ['紅潤', '紅通通', '臉紅', '面色光紅'], 紅髮: ['紅髮', '紅頭髮'],
    捲髮: ['捲髮', '自然捲'], 長髮: ['頭髮多', '毛髮多', '長頭髮'], 眼睛美: ['大眼睛', '眼睛', '雙眼皮', '眼睛美'], 可愛: ['可愛', '萌'],
    雙胞胎: ['雙胞胎', '雙生', '龍鳳胎'], 長子: ['長子', '老大', '第一胎', '頭胎', '長女'], 次子: ['老二', '第二胎', '次子', '次女'], 么兒: ['老么', '么兒', '最小'],
    晚生: ['晚生', '高齡', '年紀大才生'], 盼望已久: ['盼望已久', '求來的', '等了很久', '不孕', '禱告來的', '試管'], 忠心: ['忠心', '可靠'], 誠實: ['誠實', '老實'],
    慷慨: ['慷慨', '大方'], 喜歡大自然: ['大自然', '戶外', '花草'], 勤勞: ['勤勞', '勤快', '認真'], 口才: ['口才', '愛說話', '會說話'],
  };

  function detect(text, dict) {
    const hit = [];
    if (!text) return hit;
    const t = text.toLowerCase();
    for (const [tag, words] of Object.entries(dict)) if (words.some((w) => t.includes(w))) hit.push(tag);
    return hit;
  }

  // ---------- 發音 ----------
  const INITS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
  const IGROUP = { b: 'b', p: 'b', d: 'd', t: 'd', g: 'g', k: 'g', j: 'j', zh: 'j', z: 'j', q: 'q', ch: 'q', c: 'q', x: 'x', sh: 'x', s: 'x', l: 'l', r: 'l', n: 'n', m: 'm', f: 'f', h: 'h', y: '', w: '', '': '' };
  function split(s) {
    s = s.toLowerCase().replace(/ü|v/g, 'u');
    const i = INITS.find((x) => s.startsWith(x)) || '';
    let f = s.slice(i.length);
    if (i === 'y' && !/^[aeiou]/.test(f)) f = 'i' + f;
    if (i === 'w' && !/^[aeiou]/.test(f)) f = 'u' + f;
    return { i, f };
  }
  const core = (f) => { const m = f.replace(/^[iu](?=[aeo])/, '').match(/[aeiou]/); return m ? m[0] : ''; };
  const nasal = (f) => (f.endsWith('ng') ? 'ng' : f.endsWith('n') ? 'n' : '');
  function sylSim(a, b) {
    const A = split(a), B = split(b);
    const si = A.i === '' && B.i === '' ? 0.8 : A.i === B.i ? 1 : IGROUP[A.i] === IGROUP[B.i] ? 0.6 : 0;
    if (B.f === 'er' && A.f !== 'er') return 0;
    const sf = A.f === B.f ? 1 : core(A.f) !== core(B.f) ? 0 : nasal(A.f) === nasal(B.f) ? 0.8 : 0.45;
    const s = 0.45 * si + 0.55 * sf;
    return sf ? s : s * 0.6;
  }
  /** 發音相似度 0~1：中文名第一個字對英文名第一個音節最重，中文名最後一個字對英文名最後一個音節次重，其他對得上的音節少量加分 */
  function pronScore(given, py) {
    if (!given.length || !py) return { s: 0 };
    const E = py.split(/\s+/).filter(Boolean);
    const gl = given.length - 1, el = E.length - 1;
    const f = sylSim(given[0], E[0]);
    const l = gl > 0 && el > 0 ? sylSim(given[gl], E[el]) : 0;
    let o = 0, oi = -1, oe = '';
    given.forEach((g, gi) => E.forEach((e, ei) => {
      if ((gi === 0 && ei === 0) || (gi === gl && ei === el && gl > 0)) return;
      const v = sylSim(g, e); if (v > o) { o = v; oi = gi; oe = e; }
    }));
    const s = gl > 0 ? 0.55 * f + 0.35 * l + 0.10 * o : 0.75 * f + 0.25 * Math.max(sylSim(given[0], E[el]), o);
    return { s: Math.min(1, s), f, l, o, oi, oe, E };
  }

  /** 去掉姓氏：四個字去前兩個字，兩個或三個字去第一個字，一個字就當作名字 */
  function parseName(raw) {
    const s = (raw || '').replace(/[^\u4e00-\u9fff]/g, '');
    if (!s) return { sur: '', given: '', py: [] };
    const cut = s.length >= 4 ? 2 : s.length >= 2 ? 1 : 0;
    const given = s.slice(cut);
    return { sur: s.slice(0, cut), given, py: toPy(given) };
  }
  const toPy = (t) => (window.pinyinPro ? window.pinyinPro.pinyin(t, { toneType: 'none', type: 'array' }) : []);

  /** 中文名和聖經名字（恢復本譯名）的相似度 0~1：同字最重，字不同時看讀音（開頭、結尾的字） */
  const bibPy = new Map();
  function bibleSim(given, gpy, bare) {
    if (!given || !bare) return { s: 0 };
    if (given === bare) return { s: 1, how: 'same' };
    if (bare.length >= 2 && given.includes(bare)) return { s: 0.95, how: 'same' };
    if (given.length >= 2 && bare.includes(given)) return { s: 1, how: 'in' }; // 百加 → 利百加
    let py = bibPy.get(bare); if (!py) { py = toPy(bare); bibPy.set(bare, py); }
    const shared = [...given].filter((c) => bare.includes(c));
    const sc = shared.length / Math.max(given.length, 2) * (bare.length <= given.length + 1 ? 1 : 0.85);
    const gl = gpy.length - 1, bl = py.length - 1;
    const first = sylSim(gpy[0], py[0]);
    const last = gl > 0 && bl > 0 ? sylSim(gpy[gl], py[bl]) : 0;
    // 長度差太多的名字打折（兩個字的中文名對五個字的聖經名字不算相似）
    const lenPen = Math.max(0.55, 1 - Math.max(0, py.length - gpy.length - 1) * 0.2);
    // 只有最後一個音相同（恩典 en dian ≈ 伊甸 yi dian）不算讀音相近：第一個音也要有幾分像
    const sp = (gl > 0 ? (0.5 * first + 0.5 * last) * (first >= 0.5 ? 1 : 0.6) : first * 0.8) * lenPen;
    const s = Math.max(sc, sp * 0.9);
    return { s, how: sc >= sp * 0.9 ? 'char' : 'sound', shared };
  }

  const POP = [0, 4, 7, 10];
  function recommend(q) {
    const nm = parseName(q.name);
    const wantV = detect(q.vision, VISION), wantT = detect(q.traits, TRAITS);
    (q.extraV || []).forEach((t) => { if (!wantV.includes(t)) wantV.push(t); }); // 從恢復本關鍵詞歸納的意義
    const traitAsV = detect(q.traits, VISION).filter((t) => !wantV.includes(t));
    const usePron = nm.py.length > 0, useV = wantV.length > 0, useT = wantT.length + traitAsV.length > 0;
    const useBib = !!nm.given;
    const max = 10 + (useBib ? 30 : 0) + (usePron ? 15 : 0) + (useV ? 30 : 0) + (useT ? 15 : 0);
    const out = [];
    for (const n of N) {
      if (!n.g || n.avoid) continue;
      if (q.gender !== 'A' && n.g !== 'U' && n.g !== q.gender) continue;
      const reasons = [];
      const en = primaryEn(n);
      let pts = 0;
      if (q.gender !== 'A' && n.g === 'U') reasons.push('男孩女孩都適用的名字');

      const text = [n.m, (n.rv || []).map((r) => r.gloss).join(' ')].join(' ');
      const bare = n.zh.replace(/（.*?）/g, '');
      const tags = (n.tags || '').split(/\s+/), traits = (n.tr2 || '').split(/\s+/);
      let sameBib = false;
      if (useBib) {
        const b = bibleSim(nm.given, nm.py, bare);
        sameBib = b.how === 'same' || b.how === 'in';
        const v = b.s >= 0.45 ? b.s : 0; // 太不像的不給分
        pts += Math.round(30 * v);
        if (b.how === 'same') reasons.push(`中文名「${nm.given}」就是聖經名字「${bare}」`);
        else if (b.how === 'in') reasons.push(`中文名「${nm.given}」就在聖經名字「${bare}」裏`);
        else if (v >= 0.45) reasons.push(`中文名「${nm.given}」和聖經名字「${bare}」${b.how === 'char' ? '有相同的字' : '讀音相近'}`);
      }
      if (usePron) {
        const p = sameBib ? { s: 1 } : pronScore(nm.py, n.py); // 中文名就是這個聖經名字：發音也給滿分
        pts += Math.round(15 * p.s);
        const g = nm.given, last = g.length - 1;
        if (!sameBib) {
        if (p.f >= 0.6) reasons.push(`第一個音相近：「${g[0]}」（${nm.py[0]}）≈ ${en} 的開頭`);
        else if (p.f >= 0.5) reasons.push(`「${g[0]}」（${nm.py[0]}）和 ${en} 的開頭押韻`);
        if (last > 0 && p.l >= 0.6) reasons.push(`最後一個音相近：「${g[last]}」（${nm.py[last]}）≈ ${en} 的結尾`);
        if (p.f < 0.6 && p.l < 0.6 && p.o >= 0.7) reasons.push(`發音有相似處：「${g[p.oi]}」（${nm.py[p.oi]}）`);
        }
      }
      if (useV) {
        let hit = 0; const got = [];
        for (const t of wantV) {
          if (tags.includes(t)) { hit += 1; got.push(t); }
          else if ((VISION[t] || [t]).some((w) => text.includes(w)) || text.includes(t)) { hit += 0.6; got.push(t); }
        }
        pts += Math.round(30 * Math.min(1, hit / Math.min(wantV.length, 3)));
        if (got.length) reasons.push(`名字意義「${n.m}」呼應你們的期望：${got.join('、')}`);
      }
      if (useT) {
        let hit = 0; const got = [];
        for (const t of wantT) if (traits.includes(t) || tags.includes(t)) { hit += 1; got.push(t); }
        for (const t of traitAsV) if (tags.includes(t)) { hit += 0.8; got.push(t); }
        const den = Math.min(wantT.length + traitAsV.length, 2);
        pts += Math.round(15 * Math.min(1, hit / den));
        if (got.length) reasons.push(`和寶寶的特點相合：${[...new Set(got)].join('、')}`);
      }
      pts += POP[n.pop || 0];
      if (n.pop >= 3) reasons.push('英語國家常見、好唸好記');
      else if (n.pop <= 1) reasons.push('較少人用，很有獨特性');
      if (n.rv && n.rv.length) reasons.push(`恢復本註解解明了這個名字（${n.rv[0].ref}）`);
      const score = Math.max(1, Math.min(100, Math.round((pts / max) * 100)));
      // 中文名就是（或就在）聖經名字裏的，一定排在最前面
      out.push({ n, score, reasons, raw: pts + (sameBib ? 100 : 0) + (n.pop || 0) * 0.01 });
    }
    out.sort((a, b) => b.raw - a.raw);
    // 同一個英文名只留一次（例如兩個約瑟、兩個腓力）
    const seen = new Set(), top = [];
    for (const x of out) {
      const k = primaryEn(x.n).toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k); top.push(x);
      if (top.length === 10) break;
    }
    return { top, nm, wantV, wantT: wantT.concat(traitAsV) };
  }

  window.BN.recommend = recommend;
  window.BN.VISION_TAGS = Object.keys(VISION);
  window.BN.detect = { vision: (t) => detect(t, VISION), traits: (t) => detect(t, TRAITS), VISION, TRAITS };
})();
