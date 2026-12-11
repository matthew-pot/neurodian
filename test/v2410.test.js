// Tests for 2.41.0: Baidu Qianfan among the API gateways, and the service of a new install by language.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

test('Baidu Qianfan: its OpenAI-compatible API, among the services of China', () => {
  const g = ai.GATEWAYS.find(x => x.id === 'qianfan');
  assert.deepEqual(g, { region: 'cn', id: 'qianfan', name: 'Baidu Qianfan', url: 'https://qianfan.baidubce.com/v2' });
  const p = { secretStorage: { getSecret: n => /gw-qianfan$/.test(n) ? 'bce-v3/key' : '' } };
  const api = ai.directApi(p, { gwService: 'qianfan', gwUrls: {} }, 'openrouter');
  assert.equal(api.base, 'https://qianfan.baidubce.com/v2');
  assert.equal(api.key, 'bce-v3/key');
  assert.equal(api.name, 'Baidu Qianfan');
});

test('A new install: SiliconFlow in Simplified Chinese, OpenRouter otherwise; saved settings stay', () => {
  assert.equal(ai.gwDefault('zh'), 'siliconflow');
  assert.equal(ai.gwDefault('zh-CN'), 'siliconflow');
  for (const l of ['zh-TW', 'zh-HK', 'en', 'ja', 'ko', 'de', '']) assert.equal(ai.gwDefault(l), 'openrouter', l);
  assert.match(SRC, /this\.s=\{\.\.\.defaults,\.\.\.this\.raw\.terminalV1\};\n\s*if\(!existing\)this\.s\.gwService=gwDefault\(getLanguage\(\)\);/);
});

test('The order of the list: North America first; in Simplified Chinese mainland China, Hong Kong, region unknown, then North America', () => {
  const regions = lang => ai.gwOrdered(lang).map(g => g.region || '').filter((r, i, a) => r !== a[i - 1]);
  assert.deepEqual(regions('en'), ['na', 'hk', 'other', 'cn', 'self', '']);
  assert.deepEqual(regions('ja'), ['na', 'hk', 'other', 'cn', 'self', '']);
  assert.deepEqual(regions('zh-TW'), ['na', 'hk', 'other', 'cn', 'self', '']);
  assert.deepEqual(regions('zh-CN'), ['cn', 'hk', 'other', 'na', 'self', '']);
  assert.deepEqual(ai.gwOrdered('zh-CN').slice(0, 4).map(g => g.id), ['volcengine', 'alibaba', 'qianfan', 'siliconflow']);
  // Every service once, whatever the language.
  for (const l of ['en', 'zh-CN']) assert.equal(new Set(ai.gwOrdered(l).map(g => g.id)).size, ai.GATEWAYS.length);
});
