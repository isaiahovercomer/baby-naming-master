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

function runIndexScript({ search = '', hash = '', sessionInit = {}, fetchImpl = async () => ({ ok: true, json: async () => ({ items: [] }) }) } = {}) {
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
  elements.get('shareOk').disabled = true;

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
    window: { BN, BN_API: 'https://example.invalid/exec', BNTour: { seen: () => true, start: () => {} } },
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

test('item 1: anonymous search and event writes are disabled', () => {
  const context = { ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }) } };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('gas/Code.gs', 'utf8'), context);
  assert.deepEqual(context.doGet({ parameter: { a: 'add', n: '林○', top: 'David:1' } }), { ok: false, error: 'disabled' });
  assert.deepEqual(context.doGet({ parameter: { a: 'ev', ev: 'open', ids: 'David' } }), { ok: false, error: 'disabled' });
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

test('item 4: disabled search record sharing never optimistically renders unconfirmed record or uses no-cors', async () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /<input type="checkbox" id="shareOk" disabled>/);
  assert.ok(!html.includes("mode: 'no-cors'"), 'must not send unreadable no-cors write requests');

  const fetchUrls = [];
  const env = runIndexScript({
    fetchImpl: async (u) => { fetchUrls.push(String(u)); return { ok: true, json: async () => ({ items: [] }) }; },
  });
  // Even if shareOk were forced checked in DOM, sharePast must not add to pastList or send a=add
  env.elements.get('shareOk').checked = true;
  env.elements.get('name').value = '林恩慈';
  await env.elements.get('f')._listeners.submit[0]({ preventDefault() {} });

  assert.equal(env.elements.get('pastList').innerHTML, '');
  assert.ok(!fetchUrls.some((u) => u.includes('a=add')));
  assert.ok(env.toasts.some((t) => t.includes('暫停新增首頁搜尋紀錄')));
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
