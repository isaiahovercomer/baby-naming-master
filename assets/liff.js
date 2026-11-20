/* 在 LINE 裏以 LIFF 開啟（https://liff.line.me/<LIFF_ID>）時：按「分享到 LINE」直接選朋友或群組，送出名字圖卡圖片。
   圖片先轉成 JPEG 上傳到後端（gas/Code.gs 的 doPost，存在雲端硬碟），再用 liff.shareTargetPicker 傳送。
   沒有設定 LIFF_ID，或不是在 LINE 裏開啟時，什麼都不做（改用系統分享選單）。 */
(function () {
  'use strict';
  const LIFF_ID = window.BN_LIFF_ID || '';
  if (!LIFF_ID || !/\bLine\//i.test(navigator.userAgent)) return;
  window.BN.liffUrl = 'https://liff.line.me/' + LIFF_ID;
  const sdk = document.createElement('script');
  sdk.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
  sdk.onload = () => {
    window.liff.init({ liffId: LIFF_ID }).then(() => {
      if (!window.liff.isInClient() || !window.liff.isApiAvailable('shareTargetPicker')) return;
      window.BN.liffShare = async (blob, text) => {
        const url = await upload(blob);
        if (!url) return false;
        const res = await window.liff.shareTargetPicker([
          { type: 'image', originalContentUrl: url, previewImageUrl: url },
          { type: 'text', text: text + '\n👶 主恢復寶寶命名大師 ' + window.BN.liffUrl },
        ], { isMultiple: true });
        if (res && res.status === 'success') window.BN.toast('已傳送到 LINE');
        return true;
      };
    }).catch(() => {});
  };
  document.head.appendChild(sdk);

  /** PNG → 白底 JPEG（LINE 預覽圖上限 1MB），上傳後回傳圖片網址 */
  async function upload(blob) {
    if (!window.BN_API) return '';
    window.BN.toast('上傳圖片中…');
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
    try {
      const r = await fetch(window.BN_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ a: 'img', data }) }).then((x) => x.json());
      return r.ok ? r.url : '';
    } catch (e) { return ''; }
  }
})();
