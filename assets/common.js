/* 主恢復寶寶英文名字 — 共用：資料、卡片、複製、存圖、分享 */
(function () {
  'use strict';
  const N = window.NAMES || [];
  const CATS = { op: '舊約人名', np: '新約人名', ol: '舊約地名', nl: '新約地名', g: '神的名與稱謂', w: '原文字詞' };
  const GEN = { M: '男', F: '女', U: '男女皆可' };
  const SITE = '主恢復寶寶命名大師';
  const tr = s => window.BNI18n ? window.BNI18n.t(s) : s;
  const IB = 'https://interlinear-bible-bcq.pages.dev/';
  const RVURL = (order, ch) => `https://www.recoveryversion.com.tw/verse/${order}/${ch}`;

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isHe = (s) => /[֐-׿]/.test(s);
  const primaryEn = (n) => (n.alt || n.en).split('/')[0].trim();
  const altEn = (n) => (n.alt || n.en).split('/').slice(1).map((s) => s.trim()).filter(Boolean);
  const shortM = (m) => (m || '').replace(/（[^）]*[\u0590-\u05FF\u0370-\u03FF][^）]*）/g, '').replace(/（＝[^）]*）/g, '').trim() || m;
  const pageUrl = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  const ibLink = (r) => `${IB}#${r[1]}.${r[3]}${r[4] ? '.' + r[4] : ''}`;

  function origHTML(o) {
    if (!o) return '';
    return o.split(' / ').map((p) => {
      const he = isHe(p);
      return `<span class="${he ? 'he' : 'gr'}">${esc(p)}</span><button type="button" class="say" data-t="${esc(p)}" data-l="${he ? 'he-IL' : 'el-GR'}" aria-label="聽原文讀音">🔊</button>`;
    }).join(' ');
  }

  /** 名字卡片（收合時只顯示基本資訊） */
  function cardHTML(n, opt = {}) {
    const en = primaryEn(n), alts = altEn(n);
    const head = opt.rank
      ? `<span class="rank">${esc(opt.rank)}</span>`
      : `<span class="rank" aria-hidden="true">${esc((n.g ? en : n.en)[0] || '·')}</span>`;
    const right = opt.score != null
      ? `<span class="score">${esc(opt.score)}<small>${esc(opt.scoreLabel || '推薦分')}</small></span>`
      : `<span class="chev" aria-hidden="true">⌄</span>`;
    const tags = [];
    if (opt.showCat) tags.push(`<span class="tag">${CATS[n.c]}</span>`);
    if (n.src === 'rv') tags.push('<span class="tag add">恢復本註解補入</span>');
    if (n.src === 'plus') tags.push('<span class="tag add">名字補充</span>');
    const gd = n.g ? `<span class="gd ${n.g}">${tr(GEN[n.g])}</span>` : '';
    const rvzh = n.rvzh ? `（恢復本譯作「${esc(n.rvzh)}」）` : '';
    const rv = (n.rv || []).map((r) => `<div>「${esc(r.gloss)}」 <a href="${r.k ? RVURL(r.k[1], r.k[2]) : '#'}" target="_blank" rel="noopener">${esc(r.ref)}</a></div>`).join('');
    const refs = (n.R || []).map((r) => `<a href="${ibLink(r)}" target="_blank" rel="noopener">📖 ${esc(r[0])}</a>`).join('');
    const reasons = opt.reasons && opt.reasons.length ? `<div class="row"><h4>推薦理由</h4><ul class="reasons">${opt.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    return `<details class="nc" data-id="${esc(n.id)}">
<summary>${head}<span class="nm"><span class="en">${esc(n.g ? en : n.en)}${alts.length ? `<small>${esc(alts.join(' / '))}</small>` : ''}</span>
<span class="zh"><b>${esc(n.zh)}</b>${gd}　${esc(shortM(n.m))}${tags.join('')}</span></span>${right}</summary>
<div class="nb">
${reasons}
<div class="row"><h4>原文</h4><div class="orig">${origHTML(n.o)}</div><div class="tr">${esc(n.t)}　${esc(n.en)}${n.g ? ` <button type="button" class="say" data-t="${esc(en)}" data-l="en-US" aria-label="聽英文讀音">🔊 英文</button>` : ''}</div></div>
<div class="row"><h4>字義</h4>${esc(n.m)}${rvzh}</div>
${rv ? `<div class="row"><h4>恢復本註解</h4><div class="rv">${rv}</div></div>` : ''}
${n.story ? `<div class="row"><h4>背景故事</h4>${esc(n.story)}</div>` : ''}
${n.note && n.note !== n.story ? `<div class="row"><h4>附註</h4>${esc(n.note)}</div>` : ''}
<div class="row"><h4>經文出處（點選開啟原文聖經）</h4><div class="refs">${refs || esc(n.refs)}</div></div>
<div class="acts">
<button type="button" class="act" data-act="copy">📋 複製</button>
<button type="button" class="act" data-act="shot">📷 存成圖片</button>
<button type="button" class="act line" data-act="line">分享到 LINE</button>
</div>
</div></details>`;
  }

  function nameText(n, opt = {}) {
    const lines = [`${primaryEn(n)}${altEn(n).length ? '（' + altEn(n).join(' / ') + '）' : ''}｜${n.zh}`];
    if (opt.score != null) lines.push(`${tr('推薦分')}：${opt.score}`);
    lines.push(`${tr('原文')}：${n.o}（${n.t}）`, `${tr('字義')}：${n.m}`);
    (n.rv || []).forEach((r) => lines.push(`${tr('恢復本註解')}：「${r.gloss}」（${r.ref}）`));
    if (n.story) lines.push(`${tr('背景故事')}：${n.story}`);
    if (opt.reasons && opt.reasons.length) lines.push(tr('推薦理由') + '：' + opt.reasons.map(tr).join('；'));
    lines.push(`${tr('經文')}：${n.refs}`);
    return lines.join('\n');
  }

  // ---------- 小工具 ----------
  let toastT;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); }
    catch {
      const ta = document.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast('已複製');
  }
  function speak(text, lang) {
    if (!('speechSynthesis' in window)) { toast('這個瀏覽器不支援朗讀'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = lang === 'en-US' ? 0.85 : 0.8;
    const v = speechSynthesis.getVoices().find((v) => v.lang && v.lang.startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  const blocksHTML = (word) => [...word.replace(/[^A-Za-z]/g, '').slice(0, 9)].map((c) => `<span class="blk">${esc(c)}</span>`).join('');

  // ---------- 截圖 ----------
  function shotOne(n, opt = {}) {
    const en = primaryEn(n);
    return `<div class="shot">
<div class="s-blocks">${blocksHTML(en)}</div>
<div class="s-zh">${esc(en)}${altEn(n).length ? `<span style="font-size:20px;color:var(--plum-2)">　${esc(altEn(n).join(' / '))}</span>` : ''}</div>
<div class="s-zh" style="font-size:26px;font-weight:400">${esc(n.zh)}${n.g ? `　<span class="gd ${n.g}" style="font-size:18px">${tr(GEN[n.g])}</span>` : ''}${opt.score != null ? `　<b style="color:var(--berry-d)">${tr('推薦分')} ${opt.score}</b>` : ''}</div>
<div class="s-orig">${n.o.split(' / ').map((p) => `<span class="${isHe(p) ? 'he' : 'gr'}" style="font-family:${isHe(p) ? 'var(--he)' : 'var(--gr)'}">${esc(p)}</span>`).join('　')} <span style="font-size:22px;color:var(--plum-2);font-family:Georgia,serif">${esc(n.t)}</span></div>
<div class="s-card">
<div class="s-row"><b>${tr('字義')}</b>　${esc(n.m)}</div>
${(n.rv || []).slice(0, 2).map((r) => `<div class="s-row"><b>${tr('恢復本註解')}</b>　「${esc(r.gloss)}」${esc(r.ref)}</div>`).join('')}
${n.story ? `<div class="s-row"><b>${tr('背景故事')}</b>　${esc(n.story)}</div>` : ''}
${opt.reasons && opt.reasons.length ? `<div class="s-row"><b>${tr('推薦理由')}</b>　${esc(opt.reasons.map(tr).join('；'))}</div>` : ''}
<div class="s-row" style="font-size:19px;color:var(--plum-2)">📖 ${esc(n.refs)}</div>
</div>
<div class="s-foot"><span>👶 ${tr(SITE)}</span><span>${esc(pageUrl().replace(/^https?:\/\//, ''))}</span></div>
</div>`;
  }
  function shotTop(list, who) {
    return `<div class="shot">
<p class="s-title">${esc(who)}</p>
<div style="font-size:19px;color:var(--plum-2);margin-bottom:10px">${tr('依性別、發音、異象與期望、個性特點推薦的 TOP 10')}</div>
<div class="s-card">${list.map((x, i) => `<div class="s-li"><span class="rank" style="background:${['var(--butter)', 'var(--sky)', 'var(--mint)', 'var(--blush)', 'var(--lilac)'][i % 5]}">${i + 1}</span>
<div><div class="en">${esc(primaryEn(x.n))}</div><div class="zh">${esc(x.n.zh)}｜${esc(shortM(x.n.m))}</div></div><span class="sc">${x.score}</span></div>`).join('')}</div>
<div class="s-foot"><span>👶 ${tr(SITE)}</span><span>${esc(pageUrl().replace(/^https?:\/\//, ''))}</span></div>
</div>`;
  }
  // 截圖元件只在要截圖時才載入，打開網頁時少下載 45KB
  let shotLib = null;
  function loadShotLib() {
    if (window.html2canvas) return Promise.resolve();
    if (!shotLib) shotLib = new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'vendor/html2canvas.min.js';
      s.onload = ok;
      s.onerror = () => { shotLib = null; fail(new Error('截圖元件沒有載入')); };
      document.head.appendChild(s);
    });
    return shotLib;
  }
  async function renderShot(html) {
    await loadShotLib();
    if (!window.html2canvas) throw new Error('截圖元件沒有載入');
    let stage = document.querySelector('.shot-stage');
    if (!stage) { stage = document.createElement('div'); stage.className = 'shot-stage'; stage.setAttribute('aria-hidden', 'true'); document.body.appendChild(stage); }
    stage.innerHTML = html;
    // 有些 App 內建瀏覽器的字型載入不會結束，最多等 2.5 秒
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
    const canvas = await window.html2canvas(stage.firstElementChild, { scale: 2, backgroundColor: '#FFF7F8', useCORS: true, logging: false });
    stage.innerHTML = '';
    return await new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
  }
  /* App 內建瀏覽器（FB、IG、Messenger、LINE、微信…）不能下載檔案：改成顯示圖片讓人長按儲存，並提供「用瀏覽器開啟」 */
  const UA = navigator.userAgent || '';
  const inLine = () => /\bLine\//i.test(UA);
  const inFB = () => /FBAN|FBAV|FB_IAB|FB4A|FBIOS|Messenger|Instagram|Threads/i.test(UA);
  const inApp = () => inLine() || inFB() || /MicroMessenger|KAKAOTALK|Twitter/i.test(UA);
  const isAndroid = () => /Android/i.test(UA);
  /** 用手機的瀏覽器重新打開這一頁（不帶表單個資）；iPhone 的 FB／IG 沒辦法用程式跳出去，回傳 null */
  function externalUrl() {
    const u = new URL((window.BN.stateUrl && window.BN.stateUrl(false)) || location.href);
    if (inLine()) { u.searchParams.set('openExternalBrowser', '1'); return u.toString(); }
    if (isAndroid()) return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.toString())};end`;
    return null;
  }
  function inAppHint(what) {
    if (window.BNI18n && window.BNI18n.lang === 'en') return 'Touch and hold the image to save it. If needed, open this page in your browser and enter the details again.';
    const app = inLine() ? 'LINE' : /Instagram/i.test(UA) ? 'Instagram' : /Messenger/i.test(UA) ? 'Messenger' : inFB() ? 'Facebook' : '這個 App';
    if (inLine()) return `在 LINE 裏請長按圖片，選「儲存」。${what ? '也可以按「用瀏覽器開啟」，在 Safari／Chrome 打開這一頁（請重新輸入資料），再按一次' + what + '。' : ''}`;
    if (isAndroid()) return `${app} 裏的瀏覽器不能下載檔案。請長按圖片選「下載圖片」；如果沒有出現，按「用 Chrome 開啟」（請重新輸入資料），再按一次${what || '存成圖片'}。`;
    return `${app} 裏的瀏覽器不能下載檔案。請長按圖片，選「儲存到照片」；如果沒有出現，按右上角「⋯」選「在外部瀏覽器開啟」，再按一次${what || '存成圖片'}。`;
  }
  const toDataUrl = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(URL.createObjectURL(blob)); r.readAsDataURL(blob); });
  async function showImage(blob, filename, hint, opt = {}) {
    // App 內建瀏覽器長按 blob: 網址的圖片常常存不了，改用 data: 網址
    const url = inApp() ? await toDataUrl(blob) : URL.createObjectURL(blob);
    let m = document.querySelector('.modal');
    if (!m) {
      m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = '<div class="box"><img alt="名字圖卡"><p></p><div class="acts" style="justify-content:center"><a class="act dl" download>⬇️ 下載圖片</a><button type="button" class="act" data-close>關閉</button></div></div>';
      m.addEventListener('click', (e) => { if (e.target === m || e.target.hasAttribute('data-close')) m.classList.remove('show'); });
      document.body.appendChild(m);
    }
    m.querySelector('img').src = url;
    m.querySelector('p').textContent = hint;
    const a = m.querySelector('a[download]'); a.href = url; a.download = filename;
    a.hidden = inApp(); // App 裏按下載沒有反應，不顯示
    m.querySelectorAll('.acts .line,.acts .ext').forEach((x) => x.remove());
    if (inApp() && opt.ext !== false) {
      const href = externalUrl();
      if (href) {
        const b = document.createElement('a'); b.className = 'act ext'; b.href = href;
        b.textContent = inLine() ? '🌐 用瀏覽器開啟' : '🌐 用 Chrome 開啟';
        m.querySelector('.acts').prepend(b);
      }
    }
    m.classList.add('show');
    m.querySelector('[data-close]').focus();
  }
  async function saveImage(html, filename) {
    toast('製作圖片中…');
    try {
      const blob = await renderShot(html);
      if (inApp()) { await showImage(blob, filename, inAppHint('存成圖片')); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      await showImage(blob, filename, '圖片已下載；手機上也可以長按圖片儲存。');
    } catch (e) { toast('圖片製作失敗：' + e.message); }
  }
  /** 分享圖片到 LINE：
     1. 在 LINE 裏以 LIFF 開啟（liff.line.me）→ 直接選朋友或群組送出圖片（window.BN.liffShare，需 LIFF 與圖片上傳）
     2. 手機瀏覽器 → 系統分享選單（只帶圖片，不帶文字：iPhone 的 LINE 收到文字時會把圖片丟掉）→ 選 LINE
     3. LINE 內建瀏覽器不能分享檔案 → 提供「用瀏覽器開啟」（請重新輸入資料），或長按圖片儲存
     4. 電腦 → 下載圖片＋用 LINE 分享文字 */
  async function shareLine(html, filename, text) {
    toast('製作圖片中…');
    try {
      const blob = await renderShot(html);
      // FB、IG 這類 App 的內建瀏覽器登入 LINE、打開選朋友的視窗都不可靠，直接請他長按儲存或改用瀏覽器開啟
      if (window.BN.liffShare && !(inApp() && !inLine())) {
        const r = await window.BN.liffShare(blob, text);
        if (r !== false) return;
      }
      const file = new File([blob], filename, { type: 'image/png' });
      if (!inApp() && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; }
        catch (e) { if (e.name === 'AbortError') return; }
      }
      if (inApp()) {
        await showImage(blob, filename, (inLine() ? (window.BNI18n && window.BNI18n.lang === 'en' ? 'The LINE browser cannot share images directly. ' : 'LINE 裏的瀏覽器不能直接分享圖片。') : '') + inAppHint('「分享到 LINE」'));
        return;
      }
      await showImage(blob, filename, '這個瀏覽器不能直接分享圖片：請先下載圖片，再到 LINE 傳送；也可以用下方按鈕把文字和網址分享到 LINE。');
      const b = document.createElement('a'); b.className = 'act line'; b.target = '_blank'; b.rel = 'noopener'; b.textContent = '用 LINE 分享文字';
      b.href = 'https://line.me/R/share?text=' + encodeURIComponent(text + '\n' + pageUrl());
      document.querySelector('.modal .acts').prepend(b);
    } catch (e) { toast('分享失敗：' + e.message); }
  }

  /** 綁定卡片上的按鈕；getOpt(id) 回傳推薦分與理由 */
  /** 記錄名字的熱度（後端 gas/Code.gs 的 ?a=ev）：同一個名字、同一種動作，一天只記一次 */
  function track(ev, ids) {
    if (!window.BN_API || !Array.isArray(ids) || !ids.length) return;
    if (ev === 'open' && window.BN.touring) return; // 使用教學自動展開的不算
    const day = new Date().toISOString().slice(0, 10);
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem('bn.ev') || '{}'); } catch (e) { seen = {}; }
    if (!seen || seen.d !== day || typeof seen.k !== 'object' || !seen.k) seen = { d: day, k: {} };
    const fresh = ids.filter((x) => { const k = ev + ':' + String(x).split(':')[0]; if (seen.k[k]) return false; seen.k[k] = 1; return true; });
    if (!fresh.length) return;
    try { localStorage.setItem('bn.ev', JSON.stringify(seen)); } catch (e) { /* 無痕模式 */ }
    const u = new URL(window.BN_API);
    u.searchParams.set('a', 'ev'); u.searchParams.set('ev', ev); u.searchParams.set('ids', fresh.join(','));
    fetch(u.toString()).catch(() => {});
  }
  function bindCards(root, getOpt = () => ({})) {
    // 點開名字卡片看詳細
    root.addEventListener('toggle', (e) => {
      const d = e.target;
      if (d.classList && d.classList.contains('nc') && d.open && N[+d.dataset.id]) track('open', [primaryEn(N[+d.dataset.id])]);
    }, true);
    root.addEventListener('click', (e) => {
      const say = e.target.closest('.say');
      if (say) { e.preventDefault(); speak(say.dataset.t, say.dataset.l); return; }
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const card = b.closest('.nc'); const n = N[+card.dataset.id]; const opt = getOpt(n.id);
      const fn = `${primaryEn(n)}-${n.zh.replace(/（.*?）/g, '')}.png`;
      if (['copy', 'shot', 'line'].includes(b.dataset.act)) track(b.dataset.act, [primaryEn(n)]);
      if (b.dataset.act === 'copy') copyText(nameText(n, opt) + '\n— ' + SITE + ' ' + pageUrl());
      if (b.dataset.act === 'shot') saveImage(shotOne(n, opt), fn);
      if (b.dataset.act === 'line') shareLine(shotOne(n, opt), fn, `${primaryEn(n)}｜${n.zh}：${n.m}`);
    });
  }

  /** 拼音程式（vendor/pinyin-pro.js 318 KB）不在開頁時載入，使用者開始填問題或按查詢時才載入；載入失敗可以再試 */
  let pyP = null, pyCustom = null;
  /** 自訂讀音：不論拼音程式是怎麼、何時載入的，回傳前一定先設定好（同一份程式只設定一次） */
  function pyReady() {
    const P = window.pinyinPro;
    if (P && pyCustom !== P) {
      if (P.customPinyin) P.customPinyin({ 郇: 'xún' }); // 錫安的古譯，召會中讀 xún
      pyCustom = P;
    }
    return P;
  }
  function loadPinyin() {
    if (window.pinyinPro) return Promise.resolve(pyReady());
    if (pyP) return pyP;
    pyP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'vendor/pinyin-pro.js';
      s.onload = () => {
        if (!window.pinyinPro) { rej(new Error('拼音程式載入失敗')); return; }
        res(pyReady());
      };
      s.onerror = () => rej(new Error('拼音程式下載失敗'));
      document.head.appendChild(s);
    }).catch((e) => { pyP = null; throw e; });
    return pyP;
  }
  /** 閒置時做的事；不支援 requestIdleCallback 的瀏覽器（Safari）改用 setTimeout */
  const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500));
  /** 先在背景下載其他頁面，換頁時幾乎秒開：滑鼠移上去或手指按下時，以及開頁完成後閒置時（只有幾 KB 的網頁） */
  const prefetched = new Set();
  function prefetch(href) {
    if (!href || prefetched.has(href)) return;
    prefetched.add(href);
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.href = href;
    document.head.appendChild(l);
  }
  function prefetchPages(urls) {
    if (typeof document.addEventListener !== 'function') return;
    const conn = navigator.connection;
    if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ''))) return; // 省流量模式不預先下載
    const warm = (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank') return;
      const u = new URL(a.href, location.href);
      if (u.origin === location.origin && u.pathname !== location.pathname) prefetch(u.pathname.replace(/^\//, '') || './');
    };
    document.addEventListener('mouseover', warm, { passive: true });
    document.addEventListener('touchstart', warm, { passive: true });
    const go = () => idle(() => urls.forEach(prefetch));
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }

  window.BN = { N, CATS, GEN, esc, track, cardHTML, nameText, bindCards, copyText, saveImage, shareLine, shotTop, shotOne, primaryEn, blocksHTML, speak, toast, pageUrl, shortM, SITE, origHTML, renderShot, showImage, RVURL, ibLink, loadPinyin, idle, prefetchPages };
})();
