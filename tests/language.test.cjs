const { test } = require('node:test');
const assert = require('node:assert/strict');
const { detectLanguage, resolveLanguage } = require('../assets/language.js');

test('Chinese in the browser language list selects Traditional Chinese; otherwise English', () => {
  for (const tag of ['zh', 'zh-TW', 'zh-HK', 'zh-CN', 'zh-Hant', 'zh-Hans']) assert.equal(detectLanguage([tag]), 'zh');
  assert.equal(detectLanguage(['ja-JP', 'zh-TW']), 'zh');
  assert.equal(detectLanguage(['en-US']), 'en');
  assert.equal(detectLanguage(['ja-JP']), 'en');
  assert.equal(detectLanguage([], 'zh-TW'), 'zh');
  assert.equal(detectLanguage([], 'ko'), 'en');
});

test('a valid saved choice overrides browser languages', () => {
  assert.equal(resolveLanguage('en', ['zh-TW']), 'en');
  assert.equal(resolveLanguage('zh', ['en-US']), 'zh');
  assert.equal(resolveLanguage('invalid', ['ja-JP']), 'en');
});
