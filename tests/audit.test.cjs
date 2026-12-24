const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function extractIndexScript() {
  const html = fs.readFileSync('index.html', 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0, 'index.html should contain inline script');
  return scripts[scripts.length - 1][1];
}

function makeMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

function runIndexScript({ search = '', hash = '', sessionInit = {}, fetchImpl = async () => ({ ok: true, json: async () => ({ items: [] }) }), windowExtra = {}, bnExtra = {} } = {}) {
  const sessionStorage = makeMockStorage();
  for (const [k, v] of Object.entries(sessionInit)) sessionStorage.setItem(k, v);

  const elements = new Map();
  const makeEl = (id, props = {}) => {
    const listeners = {};
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      hidden: false,
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      children: [],
      classList: {
        _set: new Set(),
        add(...cs) { cs.forEach((c) => this._set.add(c)); },
        remove(...cs) { cs.forEach((c) => this._set.delete(c)); },
        toggle(c, f) { const on = f === undefined ? !this._set.has(c) : !!f; on ? this._set.add(c) : this._set.delete(c); return on; },
        contains(c) { return this._set.has(c); },
      },
      setAttribute() {},
      addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
      dispatchEvent(ev) { (listeners[ev.type] || []).forEach((fn) => fn(ev)); },
      focus() {},
      scrollIntoView() {},
      requestSubmit() { this._submitted = true; },
      querySelectorAll() { return []; },
      _listeners: listeners,
      ...props,
    };
    if (id) elements.set(id, el);
    return el;
  };

  ['blocks', 'blocksCap', 'why', 'moreQ', 'qSur', 'qName', 'qFull', 'qG', 'qV', 'qT', 'shareBox',
    'shareOk', 'askSub', 'goBtn', 'err', 'order', 'sibs', 'sibHint', 'nlen', 'ask', 'top',
    'name', 'surname', 'vision', 'traits', 'fullname', 'past', 'pastList', 'pastMore', 'hot',
    'hotList', 'replay', 'f'].forEach((id) => makeEl(id));
  elements.get('nlen').value = '2';
  elements.get('order').value = '1';
  elements.get('shareOk').checked = true;
  elements.get('shareOk').disabled = false;

  const sibBox = makeEl('sib-wrap');
  const radios = {
    M: makeEl('', { value: 'M', checked: false }),
    F: makeEl('', { value: 'F', checked: false }),
    A: makeEl('', { value: 'A', checked: true }),
  };
  let sibInputs = [];
  const modeBtns = ['en', 'cn', 'mean'].map((m) => makeEl('', { dataset: { mode: m } }));

  const location = {
    origin: 'https://baby-naming-master.pages.dev',
    pathname: '/',
    search,
    hash,
    get href() { return this.origin + this.pathname + this.search + this.hash; },
  };
  const replacedUrls = [];
  const history = {
    replaceState(_state, _title, url) {
      replacedUrls.push(url);
      const u = new URL(url, location.href);
      location.pathname = u.pathname;
      location.search = u.search;
      location.hash = u.hash;
    },
  };

  const toasts = [];
  const timeouts = [];
  const BN = {
    N: [{ id: 0, en: 'Hannah', zh: '哈拿', m: '恩典', g: 'F', pop: 3 }],
    esc: (s) => String(s ?? ''),
    cardHTML: () => '',
    bindCards: () => {},
    blocksHTML: () => '',
    primaryEn: (n) => n.en,
    copyText: () => {},
    saveImage: () => {},
    shareLine: () => {},
    shotTop: () => '',
    shortM: (m) => m,
    pageUrl: () => 'https://baby-naming-master.pages.dev/',
    toast: (msg) => toasts.push(msg),
    track: () => {},
    recommend: () => ({
      top: [{ n: { id: 0, en: 'Hannah', zh: '哈拿', m: '恩典', g: 'F' }, score: 95, reasons: [] }],
      nm: { py: [], given: '恩慈' },
      wantV: [],
      wantT: [],
    }),
    kw: { load: async () => ({}), keywords: () => [], tagsOf: () => [] },
    cn: { bind: () => {}, recommend: () => ({ top: [], wantV: [], wantT: [] }), cardHTML: () => '', shotTop: () => '' },
    meaning: { bind: () => {}, prefetch: async () => {}, explain: () => null, cardHTML: () => '' },
    ...bnExtra,
  };

  const document = {
    getElementById: (id) => elements.get(id) || null,
    querySelector: (sel) => {
      if (sel === '.sib') return sibBox;
      const m = /^input\[name=gender\]\[value="([MFA])"\]$/.exec(sel);
      if (m) return radios[m[1]];
      if (sel === 'input[name=gender]:checked') return Object.values(radios).find((r) => r.checked) || radios.A;
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === '.mode' || sel === '[data-mode]') return modeBtns;
      if (sel === '.sib-in') return sibInputs;
      return [];
    },
  };
  elements.get('order').addEventListener('change', () => {
    const count = Math.max(0, Number(elements.get('order').value) - 1);
    sibInputs = Array.from({ length: count }, () => makeEl(''));
  });

  const context = {
    window: Object.defineProperties({ BN, BN_API: 'https://example.invalid/exec', BNTour: { seen: () => true, start: () => {} } }, Object.getOwnPropertyDescriptors(windowExtra)),
    document,
    location,
    history,
    sessionStorage,
    URL,
    URLSearchParams,
    Event: class Event { constructor(type) { this.type = type; } },
    Map,
    Set,
    Date,
    Promise,
    matchMedia: () => ({ matches: true }),
    setTimeout: (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; },
    fetch: fetchImpl,
  };
  vm.createContext(context);
  vm.runInContext(extractIndexScript(), context);
  return { context, elements, radios, getSibInputs: () => sibInputs, location, replacedUrls, sessionStorage, toasts, timeouts };
}

function loadGasContext() {
  const appended = [];
  const hotWritten = [];
  const cacheMap = new Map();
  const sheet = {
    appendRow: (row) => appended.push(row),
    getLastRow: () => 1 + hotWritten.length,
    getRange: (_r, _c, _nr, _nc) => ({
      setValues: (rows) => hotWritten.push(...rows),
      setFontWeight: () => {},
      getValues: () => [],
    }),
    setFrozenRows: () => {},
    getName: () => '搜尋紀錄',
  };
  const ss = {
    getSheetByName: () => sheet,
    insertSheet: () => sheet,
    getSheets: () => [sheet],
    getId: () => 'sheet-1',
    getUrl: () => 'https://example.invalid/sheet',
  };
  const context = {
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'sheet-1', setProperty: () => {} }) },
    SpreadsheetApp: { openById: () => ss, create: () => ss },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (cacheMap.has(k) ? cacheMap.get(k) : null),
        put: (k, v) => cacheMap.set(k, String(v)),
      }),
    },
    Date,
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('gas/Code.gs', 'utf8'), context);
  return { context, appended, hotWritten };
}

test('item 1: anonymous search and event writes are restored with validation and formula injection protection', () => {
  const { context, appended, hotWritten } = loadGasContext();

  // Valid a=add masks raw name, validates top list, writes row
  assert.deepEqual(
    context.doGet({ parameter: { a: 'add', n: '林恩慈', g: 'F', top: 'Hannah:95,David:88' } }),
    { ok: true },
  );
  assert.equal(appended.length, 1);
  assert.equal(appended[0][1], '林○慈');
  assert.equal(appended[0][2], 'F');
  assert.equal(appended[0][3], 'Hannah:95,David:88');

  // Unknown gender defaults to A; formula injection & bad scores are rejected
  assert.deepEqual(
    context.doGet({ parameter: { a: 'add', n: '林○慈', g: '=1+1', top: '=SUM(A1),-10,Bad:999' } }),
    { ok: false },
  );
  assert.deepEqual(
    context.doGet({ parameter: { a: 'add', n: '=cmd|calc', g: 'M', top: 'David:90' } }),
    { ok: false },
  );
  assert.equal(appended.length, 1);

  // safeCell_ neutralizes leading formula prefixes and strips control characters
  assert.equal(context.safeCell_('=SUM(1,2)'), "'=SUM(1,2)");
  assert.equal(context.safeCell_('+1+1'), "'+1+1");
  assert.equal(context.safeCell_('-A1'), "'-A1");
  assert.equal(context.safeCell_('@SUM(1)'), "'@SUM(1)");
  assert.equal(context.safeCell_('  =HYPERLINK("x")'), "'  =HYPERLINK(\"x\")");
  assert.equal(context.safeCell_('\t=1+1\r\n'), "'=1+1");

  // Valid a=ev writes heat rows
  assert.deepEqual(
    context.doGet({ parameter: { a: 'ev', ev: 'rec', ids: 'David:1,Ruth:2,Hannah:5' } }),
    { ok: true },
  );
  assert.deepEqual(
    context.doGet({ parameter: { a: 'ev', ev: 'open', ids: 'David' } }),
    { ok: true },
  );
  assert.equal(hotWritten.length, 4);
  assert.deepEqual([...hotWritten[0].slice(1)], ['David', 'rec', 3]);
  assert.deepEqual([...hotWritten[3].slice(1)], ['David', 'open', 3]);

  // Invalid a=ev payloads are rejected
  assert.deepEqual(context.doGet({ parameter: { a: 'ev', ev: '=cmd', ids: 'David' } }), { ok: false });
  assert.deepEqual(context.doGet({ parameter: { a: 'ev', ev: 'open', ids: '=HYPERLINK("x"),-David' } }), { ok: false });
  assert.equal(hotWritten.length, 4);
});

test('item 1: frontend track sends a=ev with CORS fetch and deduplicates per day', () => {
  const calls = [];
  const localStorage = makeMockStorage();
  const context = {
    window: { NAMES: [], BN_API: 'https://example.invalid/exec' },
    document: { querySelector: () => null },
    navigator: { userAgent: 'Mozilla/5.0' },
    location: { origin: 'https://baby-naming-master.pages.dev', pathname: '/', href: 'https://baby-naming-master.pages.dev/' },
    localStorage,
    URL,
    Date,
    fetch: (url, opts) => { calls.push({ url: String(url), opts }); return Promise.resolve({ ok: true }); },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('assets/common.js', 'utf8'), context);

  context.window.BN.track('open', ['David']);
  context.window.BN.track('open', ['David']); // deduplicated same day
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /a=ev&ev=open&ids=David/);
  assert.equal(calls[0].opts, undefined, 'must not use opaque no-cors mode');
});

test('item 2: stateUrl keeps form PII out of URL and uses sessionStorage only when saving for login', async () => {
  const env = runIndexScript();
  env.elements.get('name').value = '林恩慈';
  env.elements.get('vision').value = '蒙神恩典';
  env.elements.get('traits').value = '愛笑';
  await env.elements.get('f')._listeners.submit[0]({ preventDefault() {} });

  // External browser link (save=false) must not write sessionStorage or include PII in URL
  const extUrl = env.context.window.BN.stateUrl(false);
  assert.equal(extUrl, 'https://baby-naming-master.pages.dev/');
  assert.equal(env.sessionStorage.getItem('bn.form'), null);

  // LINE login redirect (save=true) stores form in sessionStorage and keeps URL clean
  const loginUrl = env.context.window.BN.stateUrl(true);
  assert.equal(loginUrl, 'https://baby-naming-master.pages.dev/');
  const stored = JSON.parse(env.sessionStorage.getItem('bn.form'));
  assert.equal(stored.data.name, '林恩慈');
  assert.equal(stored.data.v, '蒙神恩典');
  assert.equal(stored.data.t, '愛笑');
});

test('item 2: restore reads sessionStorage on LINE login return, ignores URL PII, and cleans URL', () => {
  const env = runIndexScript({
    search: '?code=oauth123&state=st456&name=URL_INJECTED&openExternalBrowser=1',
    sessionInit: {
      'bn.form': JSON.stringify({
        time: Date.now(),
        data: { mode: 'cn', sur: '林', len: '2', g: 'F', v: '平安喜樂', t: '溫柔', sib: '恩惠' },
      }),
    },
  });
  assert.equal(env.sessionStorage.getItem('bn.form'), null, 'sessionStorage entry should be consumed once');
  assert.equal(env.elements.get('surname').value, '林');
  assert.equal(env.elements.get('name').value, '', 'must not read form fields from URL');
  assert.equal(env.elements.get('vision').value, '平安喜樂');
  assert.equal(env.radios.F.checked, true);
  assert.deepEqual(env.getSibInputs().map((i) => i.value), ['恩惠']);
  assert.equal(env.location.search, '?code=oauth123&state=st456');
  assert.equal(env.location.hash, '#cn');
  const submitTimer = env.timeouts.find((t) => t.ms === 400);
  assert.ok(submitTimer, 'should schedule form submit');
  submitTimer.fn();
  assert.equal(env.elements.get('f')._submitted, true);
});

test('item 2: restore strips legacy PII and openExternalBrowser params when not returning from login', () => {
  const env = runIndexScript({
    search: '?run=1&name=林恩慈&v=恩典&openExternalBrowser=1',
    sessionInit: {
      'bn.form': JSON.stringify({ time: Date.now() - 31 * 60e3, data: { mode: 'en', name: '過期' } }),
    },
  });
  assert.equal(env.location.search, '');
  assert.equal(env.elements.get('name').value, '');
  assert.equal(env.sessionStorage.getItem('bn.form'), null, 'expired sessionStorage entry should be cleared');
});

test('item 2: service worker never caches navigation requests containing query parameters', async () => {
  const listeners = {};
  const putCalls = [];
  const caches = {
    open: async () => ({
      put: async (req) => { putCalls.push(req.url); },
      match: async () => null,
      addAll: async () => {},
    }),
    match: async () => null,
    keys: async () => [],
  };
  const context = {
    self: {
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
      skipWaiting: () => {},
      clients: { claim: () => {} },
    },
    location: { origin: 'https://baby-naming-master.pages.dev' },
    caches,
    URL,
    fetch: async () => ({ ok: true, clone: () => ({ ok: true }) }),
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('sw.js', 'utf8'), context);

  const runNav = async (url) => {
    let p;
    listeners.fetch({
      request: { method: 'GET', url, mode: 'navigate' },
      respondWith: (res) => { p = res; },
    });
    await p;
    await new Promise((r) => setImmediate(r));
  };

  await runNav('https://baby-naming-master.pages.dev/?name=%E6%9E%97&code=123');
  assert.equal(putCalls.length, 0, 'navigation URL with query string must not be cached');

  await runNav('https://baby-naming-master.pages.dev/');
  assert.deepEqual(putCalls, ['https://baby-naming-master.pages.dev/']);
});

test('item 3: failed data requests can be retried', async () => {
  let fail = true, calls = 0;
  const context = { window: { BN: {} }, fetch: async () => { calls++; if (fail) throw Error('offline'); return { ok: true, json: async () => ({}) }; }, Set, Map, Promise };
  vm.createContext(context); vm.runInContext(fs.readFileSync('assets/kw.js', 'utf8'), context);
  await assert.rejects(context.window.BN.kw.load());
  fail = false;
  await context.window.BN.kw.load();
  assert.ok(calls >= 6);
  fail = true;
  await assert.rejects(context.window.BN.kw.vpLoad([['恩', '慈']]));
  fail = false;
  await context.window.BN.kw.vpLoad([['恩', '慈']]);
});

test('item 4: search record only appears in pastList after a=add succeeds (no optimistic write or no-cors)', async () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /<input type="checkbox" id="shareOk">/);
  assert.ok(!html.includes("mode: 'no-cors'"), 'must not send unreadable no-cors write requests');

  // Case A: backend returns { ok: false } -> record must NOT be rendered in pastList
  const failUrls = [];
  const envFail = runIndexScript({
    fetchImpl: async (u) => {
      const s = String(u);
      failUrls.push(s);
      if (s.includes('a=add')) return { ok: true, json: async () => ({ ok: false }) };
      return { ok: true, json: async () => ({ items: [] }) };
    },
  });
  envFail.elements.get('name').value = '林恩慈';
  await envFail.elements.get('f')._listeners.submit[0]({ preventDefault() {} });
  await new Promise((r) => setImmediate(r));
  assert.ok(failUrls.some((u) => u.includes('a=add')));
  assert.equal(envFail.elements.get('pastList').innerHTML, '');
  assert.ok(envFail.toasts.some((t) => t.includes('送出失敗')));

  // Case B: backend resolves { ok: true } -> record is NOT rendered before response, IS rendered after
  let resolveAdd;
  const envOk = runIndexScript({
    fetchImpl: (u) => {
      const s = String(u);
      if (s.includes('a=add')) return new Promise((res) => { resolveAdd = () => res({ ok: true, json: async () => ({ ok: true }) }); });
      return Promise.resolve({ ok: true, json: async () => ({ items: [] }) });
    },
  });
  envOk.elements.get('name').value = '林恩慈';
  await envOk.elements.get('f')._listeners.submit[0]({ preventDefault() {} });
  assert.equal(envOk.elements.get('pastList').innerHTML, '', 'must not render before backend confirms');
  resolveAdd();
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));
  assert.match(envOk.elements.get('pastList').innerHTML, /林○慈/);
});

test('item 5: LINE image upload failure returns false so caller can fall back to alternative sharing', async () => {
  const toasts = [];
  const context = {
    window: {
      BN_LIFF_ID: '123456-test',
      BN_API: 'https://example.invalid/exec',
      BN: { toast: (m) => toasts.push(m), showImage: async () => {} },
      liff: {
        init: async () => {},
        isLoggedIn: () => true,
        isApiAvailable: () => true,
        isInClient: () => false,
      },
    },
    navigator: { userAgent: 'Mozilla/5.0' },
    location: { search: '' },
    URLSearchParams,
    sessionStorage: makeMockStorage(),
    document: {
      head: { appendChild: (s) => { if (s.onload) s.onload(); } },
      createElement: (tag) => {
        if (tag === 'canvas') {
          return {
            width: 0,
            height: 0,
            getContext: () => ({ fillStyle: '', fillRect() {}, drawImage() {} }),
            toDataURL: () => 'data:image/jpeg;base64,/9j/4AAQ',
          };
        }
        return {};
      },
    },
    createImageBitmap: async () => ({ width: 100, height: 100 }),
    fetch: async () => ({ json: async () => ({ ok: false, error: 'busy' }) }),
    Promise,
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('assets/liff.js', 'utf8'), context);

  const ok = await context.window.BN.liffShare({}, 'hello');
  assert.equal(ok, false, 'upload failure must return false to trigger fallback share flow');
  assert.ok(toasts.some((t) => t.includes('失敗')));
});

test('item 6: UI pages follow required traditional wording', () => {
  for (const file of ['index.html', 'names.html']) {
    const text = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /什麼|借著|借着|藉着/, `${file} should follow required wording`);
  }
});

const flush = () => new Promise((r) => setImmediate(r));

test('perf: pinyin is not loaded at page open, only on interaction, and queries wait for it', async () => {
  let loads = 0, release;
  const gate = new Promise((r) => { release = r; });
  const order = [];
  const env = runIndexScript({ bnExtra: {
    loadPinyin: () => { loads++; return gate; },
    recommend: () => { order.push('recommend'); return { top: [], nm: { py: [], given: '' }, wantV: [], wantT: [] }; },
  } });
  await flush();
  assert.equal(loads, 0, 'must not download pinyin while the page is idle');
  env.elements.get('f')._listeners.focusin[0]();
  assert.equal(loads, 1, 'starting to fill the form preloads pinyin');
  env.elements.get('name').value = '林恩慈';
  const p = env.elements.get('f')._listeners.submit[0]({ preventDefault() {} });
  await flush();
  assert.deepEqual(order, [], 'must not compute before pinyin is ready');
  order.push('pinyin ready'); release({});
  await p;
  assert.deepEqual(order, ['pinyin ready', 'recommend']);
});

test('perf: switching to Chinese or meaning mode preloads pinyin', () => {
  let loads = 0;
  runIndexScript({ hash: '#cn', bnExtra: { loadPinyin: () => { loads++; return Promise.resolve({}); } } });
  assert.equal(loads, 1);
});

test('perf: hot/list cache is versioned, validated, and safe without localStorage', async () => {
  const calls = [];
  const fetchImpl = async (u) => { calls.push(String(u)); return { ok: true, json: async () => ({ items: [{ id: 'Hannah', s: 5 }] }) }; };
  // 沒有 localStorage、讀取就丟錯、資料格式錯誤、版本不符：都不能出錯，且照常向後端抓
  const throwing = {}; Object.defineProperty(throwing, 'localStorage', { get() { throw new Error('SecurityError'); }, enumerable: true });
  for (const windowExtra of [{}, throwing]) {
    calls.length = 0;
    assert.doesNotThrow(() => runIndexScript({ fetchImpl, windowExtra }));
    await flush();
    assert.equal(calls.length, 2);
  }
  for (const bad of ['{bad', JSON.stringify({ v: 0, t: Date.now(), d: { items: [] } }), JSON.stringify({ v: 1, t: Date.now(), d: { items: [null] } }), JSON.stringify({ v: 1, t: 'x', d: { items: [] } })]) {
    const ls = makeMockStorage(); ls.setItem('bn.gas.hot', bad);
    calls.length = 0;
    runIndexScript({ fetchImpl, windowExtra: { localStorage: ls } });
    await flush(); await flush();
    assert.ok(calls.some((u) => u.includes('a=hot')), 'invalid cache must be ignored');
    const saved = JSON.parse(ls.getItem('bn.gas.hot'));
    assert.equal(saved.v, 1); assert.equal(typeof saved.t, 'number');
  }
  // 版本相符又是兩分鐘內的快取：先顯示，不再抓
  const ls = makeMockStorage();
  ls.setItem('bn.gas.hot', JSON.stringify({ v: 1, t: Date.now(), d: { items: [{ id: 'Hannah', s: 7 }] } }));
  calls.length = 0;
  const env = runIndexScript({ fetchImpl, windowExtra: { localStorage: ls } });
  assert.equal(env.elements.get('hot').hidden, false, 'cached hot list is shown immediately');
  await flush();
  assert.ok(!calls.some((u) => u.includes('a=hot')));
});

test('perf: a successful share is written back to the list cache with version and timestamp', async () => {
  const ls = makeMockStorage();
  const old = { v: 1, t: 123, d: { items: [{ n: '王○明', g: 'M', top: 'David:90' }] } };
  ls.setItem('bn.gas.list', JSON.stringify(old));
  const fetchImpl = async (u) => ({ ok: true, json: async () => (String(u).includes('a=add') ? { ok: true } : old.d) });
  const env = runIndexScript({ fetchImpl, windowExtra: { localStorage: ls }, bnExtra: { kw: { load: async () => ({}), keywords: () => [], tagsOf: () => [] } } });
  env.elements.get('name').value = '林恩慈';
  env.elements.get('shareOk').checked = true;
  await env.elements.get('f')._listeners.submit[0]({ preventDefault() {} });
  await flush(); await flush();
  const saved = JSON.parse(ls.getItem('bn.gas.list'));
  assert.equal(saved.v, 1);
  assert.equal(typeof saved.t, 'number');
  assert.deepEqual(saved.d.items.map((x) => x.n), ['林○慈', '王○明']);
});
