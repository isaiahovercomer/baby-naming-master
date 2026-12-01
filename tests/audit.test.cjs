const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('anonymous search and event writes are disabled', () => {
  const context = { ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) } };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('gas/Code.gs', 'utf8'), context);
  assert.equal(context.doGet({ parameter: { a: 'add', n: '林○', top: 'David:1' } }).ok, false);
  assert.equal(context.doGet({ parameter: { a: 'ev', ev: 'open', ids: 'David' } }).ok, false);
});

test('failed data requests can be retried', async () => {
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
