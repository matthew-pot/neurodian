// Tests for 2.72.0: Rattle in Write code. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const Plugin = require('../main.js');
const ai = Plugin.aiInternals;

test('2.72.0: Rattle stands next to Rust and is found by its names', () => {
  const ids = ai.AI_CODE_LANGS.map(v => v.id);
  assert.equal(ids.indexOf('rattle'), ids.indexOf('rust') + 1);
  const p = { s: { ai: { lang: 'ja', codeLang: 'python', codePinned: [], codeRecent: [] } }, save() {} };
  for (const q of ['Rattle', 'rattle', 'ラトル']) assert.equal(ai.aiSiteItems(p, 'code', q)[0].id, 'rattle', q);
});

test('2.72.0: the model is told the rules of Rattle, and only for Rattle', () => {
  const a = ai.aiAction('ai-code'), sys = id => a.buildPrompt('x', {}, id).system;
  assert.match(sys('rattle'), /^Write Rattle code that implements/);
  assert.match(sys('rattle'), /It is not Rust.*`requires \{ P \}`.*do not say that the code is proved/s);
  for (const id of ['rust', 'python', 'json']) assert.doesNotMatch(sys(id), /Rattle|undefined/, id);
});

test('2.72.0: the name carries the warning in every language, but not in what the model is told', () => {
  const t = require('../tools/text/aiText15.json');
  for (const [lang, x] of Object.entries(t)) assert.match(x.cl_rattle, /^Rattle ?[(（].+[)）]$/, lang);
  assert.equal(ai.aiT({ lang: 'ja' }, 'cl_rattle'), 'Rattle（サービスへの実装は非推奨）');
  assert.doesNotMatch(ai.aiAction('ai-code').buildPrompt('x', {}, 'rattle').system, /cl_rattle|not recommended/);
});

test('2.72.0: Rattle code goes in a block that Obsidian can colour', async () => {
  const r = await ai.aiAction('ai-code').finalize({ code: 'fn main() {}' }, { option: 'rattle', plugin: {} });
  assert.match(JSON.stringify(r), /```rust\\nfn main\(\) \{\}\\n```/);
});
