// Tests for 2.44.0: the catalog of models for the local server, downloaded through Ollama.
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

test('The catalog: names only, no sizes or versions to keep up to date', () => {
  const ids = ai.LOCAL_CATALOG.map(m => m.id);
  for (const id of ['gpt-oss', 'gemma4', 'llama4', 'qwen3.5', 'ministral-3', 'qwen3-coder-next', 'deepseek-r1', 'phi4', 'qwen3', 'nemotron-3-nano', 'qwen2.5-coder', 'qwen3-coder', 'devstral-small-2', 'glm-4.7-flash', 'gemma3', 'llama3.3']) assert.ok(ids.includes(id), id);
  assert.ok(ids.some(i => /plamo-2-translate/i.test(i)) && ids.some(i => /Nemotron-Nano-9B-v2-Japanese/i.test(i)) && ids.some(i => /ELYZA-JP-8B/i.test(i)));
  for (const m of ai.LOCAL_CATALOG) {
    assert.ok(!/:/.test(m.id.replace(/^hf\.co\//, '')), m.id + ': no tag');
    assert.deepEqual(Object.keys(m).sort(), ['id', 'name'], m.id);
  }
  assert.equal(new Set(ids).size, ids.length);
});

test('The lists: the server’s models first, then the catalog’s it lacks, marked', () => {
  const have = ['gemma3:1b', 'qwen3:latest'];
  const c = ai.localChoices(have);
  assert.deepEqual(c.slice(0, 2), have);
  assert.ok(!c.includes('qwen3'), 'qwen3:latest is qwen3');
  assert.ok(c.includes('gemma3'), 'gemma3:1b is not gemma3 (its default)');
  const p = { t: k => ({ localGet: 'to download' })[k] || k, modelChoices: { local: have } };
  assert.equal(ai.localShown(p, 'gpt-oss'), 'GPT-OSS · gpt-oss (to download)');
  assert.equal(ai.localShown(p, 'gemma3:1b'), 'gemma3:1b');
  p.modelChoices.local = [...have, 'gpt-oss:latest'];
  assert.equal(ai.localShown(p, 'gpt-oss'), 'GPT-OSS · gpt-oss');
  assert.equal(ai.ollamaRoot('http://localhost:11434/v1'), 'http://localhost:11434');
});

test('Wired: the panel, the windows and the settings ask Ollama for a missing model', () => {
  assert.match(SRC, /if\(p==='local'\)localEnsure\(this,s\.models\.local\);/);
  assert.match(SRC, /if\(prov==='local' && v\)localEnsure\(p,v\);/);
  assert.match(SRC, /x\.inputEl\.addEventListener\('change',\(\)=>localEnsure\(p,models\[a\.id\]\)\)/);
  assert.match(SRC, /ollamaRoot\(api\.base\)\+'\/api\/pull'/);
});
