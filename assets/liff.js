/* 分享圖片到 LINE（LIFF shareTargetPicker）：
   - 打開網站不需要登入 LINE；按「分享到 LINE」時才載入 LINE SDK。
   - 還沒登入 → 先把圖片暫存在這個分頁（sessionStorage），跳到 LINE 登入；登入回來後自動帶回剛才的結果，
     並跳出「傳送到 LINE」視窗，按下去就能選朋友或群組。
   - 在 LINE 裏從 liff.line.me 開啟（已登入）→ 直接跳出選朋友的畫面。
   圖片先轉成 JPEG，上傳到後端（gas/Code.gs 的 doPost，存在雲端硬碟，30 天後刪除），再用 liff.shareTargetPicker 傳送。 */
(function () {
  'use strict';
  const LIFF_ID = window.BN_LIFF_ID || '';
  const BN = window.BN;
  if (!LIFF_ID || !BN) return;
  BN.liffUrl = 'https://liff.line.me/' + LIFF_ID;
  const KEY = 'bn.share';
  let ready = null;
  const loadSdk = () => ready || (ready = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
    s.onload = () => window.liff.init({ liffId: LIFF_ID }).then(() => res(window.liff)).catch(rej);
    s.onerror = rej;
    document.head.appendChild(s);
  }));
  const pending = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const P = new URLSearchParams(location.search);
  // 在 LINE 裏、剛從 LINE 登入回來、或有還沒送出的圖片時，才先載入 SDK
  if (/\bLine\//i.test(navigator.userAgent) || P.has('code') || P.has('liff.state') || pending()) loadSdk().then(afterLogin).catch(() => {});

  BN.liffShare = async (blob, text) => {
    let L;
    try { L = await loadSdk(); } catch (e) { return false; }
    const data = await toJpeg(blob);
    if (!L.isLoggedIn()) {
      try { sessionStorage.setItem(KEY, JSON.stringify({ data, text, t: Date.now() })); } catch (e) { return false; }
      BN.toast('請先登入 LINE，登入後就能選朋友或群組傳送圖片');
      L.login({ redirectUri: (BN.stateUrl && BN.stateUrl()) || location.href });
      return true;
    }
    if (!L.isApiAvailable('shareTargetPicker')) return false;
    if (L.isInClient()) return send(await upload(data), text); // LINE 裏：直接選朋友
    return await offer(data, text); // 上傳失敗時交給呼叫端提供替代方式
  };

  function afterLogin(L) {
    const p = pending();
    if (!p || !L.isLoggedIn()) return;
    sessionStorage.removeItem(KEY);
    if (Date.now() - p.t > 30 * 60e3) return;
    setTimeout(async () => { if (!await offer(p.data, p.text)) { const bin = atob(p.data), arr = Uint8Array.from(bin, c => c.charCodeAt(0)); await BN.showImage(new Blob([arr], { type: 'image/jpeg' }), '寶寶命名大師.jpg', '上傳失敗，請下載或長按圖片儲存後分享。'); } }, 1200); // 等剛才的結果重新算好
  }

  /** 顯示圖片和「傳送到 LINE」按鈕（按鈕按下時直接打開選朋友的視窗，不會被瀏覽器擋下） */
  async function offer(data, text) {
    BN.toast('上傳圖片中…');
    const url = await upload(data);
    if (!url) { BN.toast('圖片上傳失敗，請使用其他分享方式'); return false; }
    const bin = atob(data), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    await BN.showImage(new Blob([arr], { type: 'image/jpeg' }), '寶寶命名大師.jpg', '已登入 LINE。按「傳送到 LINE」，選朋友或群組就能送出這張圖片。');
    const box = document.querySelector('.modal .acts');
    box.querySelectorAll('.line,.ext,.send').forEach((x) => x.remove());
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'act line send'; b.textContent = '傳送到 LINE';
    b.onclick = async () => { const ok = await send(url, text); if (ok) document.querySelector('.modal').classList.remove('show'); };
    box.prepend(b);
    b.focus();
    return true;
  }

  async function send(url, text) {
    if (!url) { BN.toast('圖片上傳失敗，請稍後再試'); return false; }
    try {
      const res = await window.liff.shareTargetPicker([
        { type: 'image', originalContentUrl: url, previewImageUrl: url },
        { type: 'text', text: text + '\n👶 主恢復寶寶命名大師 ' + BN.liffUrl },
      ], { isMultiple: true });
      if (res && res.status === 'success') BN.toast('已傳送到 LINE');
      return true;
    } catch (e) { BN.toast('LINE 分享失敗：' + e.message); return false; }
  }

  /** PNG → 白底 JPEG（LINE 預覽圖上限 1MB），回傳 base64 */
  async function toJpeg(blob) {
    const img = await createImageBitmap(blob);
    let scale = Math.min(1, 1600 / Math.max(img.width, img.height)), data = '';
    for (let q = 0.86; q >= 0.5; q -= 0.12) {
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      data = c.toDataURL('image/jpeg', q).split(',')[1];
      if (data.length < 1300000) break;
      scale *= 0.85;
    }
    return data;
  }
  async function upload(data) {
    if (!window.BN_API || !data) return '';
    try {
      const r = await fetch(window.BN_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ a: 'img', data }) }).then((x) => x.json());
      return r.ok ? r.url : '';
    } catch (e) { return ''; }
  }
})();
