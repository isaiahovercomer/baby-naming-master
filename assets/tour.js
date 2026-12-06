/* 使用教學：第一次進來時，頁面變暗、亮出一個功能，旁邊有說明泡泡（跳過／上一步／下一步，「3 / 8」）。
   每套教學看過一次就記在 localStorage（bn.tour2.<名稱>），頁尾「重新觀看使用教學」可以再看。
   找不到目標（例如還沒出現的元素）的步驟會自動略過。 */
(function () {
  'use strict';
  const KEY = 'bn.tour2.'; // 教學內容更新時換版本，讓看過的人再看一次新的
  const PAD = 6, GAP = 14, EDGE = 12;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = (name) => { try { return localStorage.getItem(KEY + name) === '1'; } catch { return true; } };
  const mark = (name) => { try { localStorage.setItem(KEY + name, '1'); } catch {} };
  const visible = (el) => el && el.getClientRects().length > 0 && !el.closest('[hidden]');
  let A = null; // 進行中的教學

  function find(step) {
    const el = typeof step.el === 'function' ? step.el() : document.querySelector(step.el);
    return visible(el) ? el : null;
  }

  function start(name, steps, { force = false, onEnd } = {}) {
    if (A || (!force && seen(name))) return false;
    mark(name);
    if (window.BN) window.BN.touring = true; // 教學自動展開的卡片不算「點開」（不計入名字熱度）
    const list = steps.filter((s) => s.before || find(s)); // 有 before 的步驟可能要先打開東西才看得到
    if (!list.length) return false;
    A = { name, steps: list, i: -1, onEnd, focus: document.activeElement };
    const root = document.createElement('div');
    root.className = 'tour';
    root.innerHTML = `<div class="tour-catch"></div><div class="tour-hole" aria-hidden="true"></div>
<div class="tour-bubble" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
<i class="tour-arrow" aria-hidden="true"></i>
<div class="tour-head"><h2 id="tour-title"></h2><span class="tour-count"></span></div>
<p id="tour-text"></p>
<div class="tour-btns"><button type="button" class="tour-skip">跳過</button><button type="button" class="tour-prev">上一步</button><button type="button" class="tour-next">下一步</button></div>
</div>`;
    document.body.appendChild(root);
    A.root = root; A.hole = root.querySelector('.tour-hole'); A.bub = root.querySelector('.tour-bubble');
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
    ['pointerdown', 'click', 'touchstart'].forEach((t) => root.querySelector('.tour-catch').addEventListener(t, stop, { passive: false }));
    root.querySelector('.tour-skip').onclick = () => end();
    root.querySelector('.tour-prev').onclick = () => go(A.i - 1, -1);
    root.querySelector('.tour-next').onclick = () => go(A.i + 1, 1);
    addEventListener('keydown', onKey, true);
    addEventListener('resize', place); addEventListener('scroll', place, true);
    requestAnimationFrame(() => root.classList.add('on'));
    go(0, 1);
    return true;
  }

  function onKey(e) {
    if (!A) return;
    if (e.key === 'Escape') { e.preventDefault(); end(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(A.i + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(A.i - 1, -1); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const items = [...A.bub.querySelectorAll('button')].filter((b) => !b.disabled);
      const at = items.indexOf(document.activeElement);
      items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    }
  }

  const EN_STEPS = {
    '.home': ['Home', 'Return to the home page to explore the naming tools.'],
    '#blocks': ['Explore names', 'Select the blocks to see another biblical name.'],
    '.ctas': ['Three features', 'Choose an English name, choose a Chinese name, or explore the spiritual meaning of an existing name.'],
    '#why': ['Names in the Bible', 'Read footnotes from the Recovery Version about naming and renaming.'],
    '.ask-head': ['Name your baby', 'Answer the questions to find names for your baby.'],
    '.modes': ['Choose a feature', 'Select a tab to see its questions.'],
    '#qName': ['Chinese name', 'Enter the baby’s Chinese name to compare it with biblical names and English pronunciations.'],
    '.seg': ['Baby’s sex', 'Choose a sex to filter names, or select Not yet known.'],
    '#vision': ['Vision and hopes', 'Enter your hopes in Chinese or select the suggested words. Select a word again to remove it.'],
    '#traits': ['Personality and appearance', 'Enter traits in Chinese or select the suggested words.'],
    '#shareBox': ['List on the home page', 'Choose whether to share a masked name and its recommendations with other parents.'],
    '#qSur': ['Surname', 'Enter a Chinese surname to find a matching given name.'],
    '#nlen': ['Name length', 'Choose a one-character or two-character given name.'],
    '.sib': ['Birth order', 'For younger children, enter their older siblings’ given names to find related names.'],
    '#qFull': ['Spiritual meaning', 'Enter the full Chinese name to explore each character using the Bible and Recovery Version footnotes.'],
    '.go': ['Submit', 'Find ten recommended names or explore the spiritual meaning of a name.'],
    '#past': ['Previous searches', 'Select a masked name to see its recommendations.'],
    '.topnav nav': ['More resources', 'Browse the name database or open the Interlinear Bible.'],
    '#top .kwbox': ['Biblical keywords', 'These keywords and footnotes help match names to your hopes.'],
    '.top-head .acts': ['All ten names', 'Copy the names, save an image, or share on LINE.'],
    '#top .nc > summary': ['Name details', 'Select a name to see its details and match score.'],
    '#top .nc .reasons': ['Why this name', 'See how the name matches the information you provided.'],
    '#top .nc .orig': ['Original language', 'Listen to the original-language and English pronunciations.'],
    '#top .nc .rv': ['Recovery Version footnotes', 'Read footnotes explaining the name.'],
    '#top .nc .refs': ['References', 'Open a reference in the Interlinear Bible.'],
    '#top .nc .acts': ['Share a name', 'Copy the details, save an image, or share on LINE.'],
    '#top .mean-name': ['Baby’s name', 'See the surname and given name with pronunciation.'],
    '#top .mean-text': ['Spiritual meaning', 'Explore the biblical meaning of each character and the name as a whole.'],
    '#top .mean-card .src': ['Sources', 'Explore the original language, meaning, footnotes and references.'],
    '#top .mean-card .acts': ['Share', 'Copy the meaning, save an image, or share on LINE.'],
    '#top .cn > summary': ['Chinese name', 'Select a name to see its details and match score.'],
    '#top .cn .reasons': ['Why this name', 'See how the name matches the information you provided.'],
    '#top .cn .src': ['Sources', 'Explore the original language, meaning, footnotes and references.'],
    '#top .cn .acts': ['Share', 'Copy the details, save an image, or share on LINE.'],
    '#q': ['Search', 'Search by Chinese or English name, original language, meaning or reference.'],
    '#cats': ['Categories', 'Select a category to narrow the results.'],
    '#more': ['Filters', 'Filter by sex, suitability, footnotes or added entries.'],
    '#list .nc > summary': ['Name details', 'Select a name to see its original language, meaning, footnotes and background.'],
    '#list .nc .refs': ['References', 'Open a reference in the Interlinear Bible.'],
    '#list .nc .acts': ['Share', 'Copy the details, save an image, or share on LINE.'],
    '.navbtn.ib': ['Interlinear Bible', 'Open the Interlinear Bible.']
  };
  function go(i, dir) {
    if (!A) return;
    if (i >= A.steps.length) { end(); return; }
    if (i < 0) return;
    const s = A.steps[i];
    if (s.before) s.before();
    const el = find(s);
    if (!el) { A.steps.splice(i, 1); go(dir > 0 ? i : i - 1, dir); return; } // 略過找不到的
    A.i = i; A.el = el;
    el.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' });
    const translated = window.BNI18n && window.BNI18n.lang === 'en' && EN_STEPS[s.el];
    A.bub.querySelector('#tour-title').textContent = translated ? translated[0] : s.title;
    A.bub.querySelector('#tour-text').textContent = translated ? translated[1] : s.text;
    A.bub.querySelector('.tour-count').textContent = `${i + 1} / ${A.steps.length}`;
    A.bub.querySelector('.tour-prev').disabled = i === 0;
    A.bub.querySelector('.tour-next').textContent = i === A.steps.length - 1 ? '完成' : '下一步';
    A.bub.classList.remove('swap'); void A.bub.offsetWidth; A.bub.classList.add('swap');
    // 捲動中持續對準
    const t0 = performance.now();
    const follow = () => { if (!A || A.el !== el) return; place(); if (performance.now() - t0 < 700) requestAnimationFrame(follow); };
    requestAnimationFrame(follow);
    A.bub.querySelector('.tour-next').focus({ preventScroll: true });
  }

  function place() {
    if (!A || !A.el) return;
    const r = A.el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    const x = Math.max(4, r.left - PAD), y = r.top - PAD, w = Math.min(vw - 8, r.width + PAD * 2), h = r.height + PAD * 2;
    Object.assign(A.hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    const b = A.bub, bw = Math.min(340, vw - EDGE * 2);
    b.style.width = bw + 'px';
    const bh = b.offsetHeight;
    let side, top;
    if (y + h + GAP + bh <= vh - EDGE) { side = 'below'; top = y + h + GAP; }
    else if (y - GAP - bh >= EDGE) { side = 'above'; top = y - GAP - bh; }
    else { side = 'inside'; top = Math.max(EDGE, vh - bh - EDGE); }
    const left = Math.min(Math.max(EDGE, r.left + r.width / 2 - bw / 2), vw - bw - EDGE);
    b.dataset.side = side;
    Object.assign(b.style, { top: top + 'px', left: left + 'px' });
    const ax = Math.min(Math.max(18, r.left + r.width / 2 - left), bw - 18);
    b.querySelector('.tour-arrow').style.left = ax - 7 + 'px';
  }

  function end() {
    if (!A) return;
    const a = A; A = null;
    if (window.BN) window.BN.touring = false;
    removeEventListener('keydown', onKey, true);
    removeEventListener('resize', place); removeEventListener('scroll', place, true);
    a.root.classList.remove('on');
    setTimeout(() => a.root.remove(), reduce() ? 0 : 220);
    if (a.focus && a.focus.focus) a.focus.focus({ preventScroll: true });
    if (a.onEnd) a.onEnd();
  }

  window.BNTour = { start, seen, active: () => !!A };
})();
