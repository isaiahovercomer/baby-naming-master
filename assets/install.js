/* 安裝到主畫面：
   - Android／電腦的 Chrome、Edge：直接跳出安裝視窗
   - iPhone、iPad 的 Safari：說明「分享 → 加入主畫面」
   - FB、LINE、IG 這類 App 裏的瀏覽器不能安裝：請他先用瀏覽器開啟
   - 已經從主畫面打開：不顯示安裝按鈕 */
(() => {
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  const UA = navigator.userAgent || '';
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const iOS = /iPhone|iPad|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(UA);
  const inLine = /\bLine\//i.test(UA);
  const inApp = inLine || /FBAN|FBAV|FB_IAB|FB4A|FBIOS|Messenger|Instagram|Threads|MicroMessenger|KAKAOTALK/i.test(UA);
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => { deferred = null; hideAll(); if (window.BN && BN.toast) BN.toast('已經安裝到主畫面了'); });
  const btns = () => document.querySelectorAll('[data-install]');
  const hideAll = () => btns().forEach((b) => { b.hidden = true; });

  function sheet(title, html, extra) {
    let m = document.getElementById('installModal');
    if (!m) {
      m = document.createElement('div'); m.id = 'installModal'; m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = '<div class="box inst"><img src="img/icon-192.png" alt="" width="72" height="72"><h3></h3><div class="steps"></div><div class="acts" style="justify-content:center"><button type="button" class="act" data-close>知道了</button></div></div>';
      m.addEventListener('click', (e) => { if (e.target === m || e.target.hasAttribute('data-close')) m.classList.remove('show'); });
      document.body.appendChild(m);
    }
    m.querySelector('h3').textContent = title;
    m.querySelector('.steps').innerHTML = html;
    m.querySelectorAll('.acts .ext').forEach((x) => x.remove());
    if (extra) m.querySelector('.acts').prepend(extra);
    m.classList.add('show');
    m.querySelector('[data-close]').focus();
  }
  function openOutside() {
    const u = new URL(location.href);
    if (inLine) { u.searchParams.set('openExternalBrowser', '1'); return u.toString(); }
    if (android) return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.toString())};end`;
    return null;
  }
  async function install() {
    if (deferred) {
      deferred.prompt();
      const r = await deferred.userChoice.catch(() => null);
      deferred = null;
      if (r && r.outcome === 'accepted') hideAll();
      return;
    }
    if (window.BNI18n && window.BNI18n.lang === 'en') {
      if (inApp) {
        const href = openOutside(); let link = null;
        if (href) { link = document.createElement('a'); link.className = 'act ext'; link.href = href; link.textContent = inLine || iOS ? '🌐 Open in browser' : '🌐 Open in Chrome'; }
        sheet('Open in a browser to install', iOS
          ? '<p>This app’s browser cannot install to the home screen. Open this page in Safari using the button below or the app menu, then select Add to home screen again.</p>'
          : '<p>This app’s browser cannot install to the home screen. Open this page in Chrome using the button below, then select Add to home screen again.</p>', link);
      } else if (iOS) {
        sheet('Add to iPhone home screen', '<ol><li>Tap the Share button in Safari <span class="ico">⬆︎</span></li><li>Choose Add to Home Screen</li><li>Tap Add</li></ol><p class="note">If using Chrome, open this page in Safari first.</p>');
      } else if (android) {
        sheet('Add to home screen', '<ol><li>Open the browser menu <span class="ico">⋮</span></li><li>Choose Install app or Add to home screen</li><li>Tap Install</li></ol>');
      } else {
        sheet('Install on your computer', '<ol><li>Select the install icon in the address bar <span class="ico">⊕</span> or use the browser menu</li><li>Select Install</li></ol><p class="note">In Safari, choose File → Add to Dock.</p>');
      }
      return;
    }
    if (inApp) {
      const href = openOutside();
      let b = null;
      if (href) { b = document.createElement('a'); b.className = 'act ext'; b.href = href; b.textContent = inLine || iOS ? '🌐 用瀏覽器開啟' : '🌐 用 Chrome 開啟'; }
      sheet('先用瀏覽器開啟，才能安裝', iOS
        ? `<p>${inLine ? 'LINE' : 'Facebook、Instagram'} 裏的瀏覽器不能安裝到主畫面。</p><ol><li>${inLine ? '按下方「用瀏覽器開啟」' : '按右上角「⋯」，選「在外部瀏覽器開啟」'}，用 Safari 打開這一頁</li><li>在 Safari 裏再按一次「安裝到手機主畫面」</li></ol>`
        : '<p>App 裏的瀏覽器不能安裝到主畫面。請按下方按鈕，用 Chrome 打開這一頁，再按一次「安裝到手機主畫面」。</p>', b);
      return;
    }
    if (iOS) {
      sheet('加到 iPhone 的主畫面', '<ol><li>按 Safari 下方（iPad 在上方）的「分享」按鈕 <span class="ico">⬆︎</span></li><li>往下滑，選「加入主畫面」</li><li>按右上角「新增」</li></ol><p class="note">如果用的是 Chrome，請改用 Safari 打開這一頁。</p>');
      return;
    }
    if (android) {
      sheet('加到手機的主畫面', '<ol><li>按瀏覽器右上角的選單 <span class="ico">⋮</span></li><li>選「安裝應用程式」或「加到主畫面」</li><li>按「安裝」</li></ol><p class="note">如果已經安裝過了，主畫面上就會有「寶寶命名大師」。</p>');
      return;
    }
    sheet('安裝到電腦', '<ol><li>按網址列右側的安裝圖示 <span class="ico">⊕</span>（或瀏覽器選單裏的「安裝寶寶命名大師」）</li><li>按「安裝」</li></ol><p class="note">Safari 請用選單「檔案 → 加入 Dock」。</p>');
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (standalone()) { hideAll(); return; }
    btns().forEach((b) => { b.hidden = false; b.addEventListener('click', install); });
  });
})();
