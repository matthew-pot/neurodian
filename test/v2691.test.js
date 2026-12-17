// Tests for 2.69.1: Translate keeps its low effort with another model. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;

const tr = ai.aiAction('ai-translate'), other = ai.aiAction('ai-proofread');
const mk = (provider, extra = {}) => ({ lang: 'en', s: { provider, ai: { lang: 'en', provider, models: {}, codexModels: {}, routerModels: {}, localModels: {}, actionEfforts: {} }, models: { claude: 'opus', codex: 'gpt-x', local: 'gemma3:12b' }, efforts: { claude: 'high', codex: 'high' }, ...extra }, save() {}, t: k => k });

test('2.69.1: a low effort with any model chosen for Translate, shown as the default', () => {
  for (const [provider, model] of [['claude', 'sonnet'], ['claude', 'opus'], ['codex', 'gpt-y']]) {
    const p = mk(provider);
    ai.aiTuneSet(p, 'ai-translate', 'model', model);
    assert.equal(ai.aiModel(p, tr), model);
    assert.equal(ai.aiModelFor(p, provider, ai.aiModel(p, tr), ai.aiEffort(p, tr)).effort, 'low', provider + ' ' + model);
    assert.equal(ai.aiTuneDefaults(p, tr).effort, 'Low');
    // An effort chosen by the user comes first; the panel's model brings the panel's effort.
    ai.aiTuneSet(p, 'ai-translate', 'effort', 'medium');
    assert.equal(ai.aiEffort(p, tr), 'medium');
    ai.aiTuneSet(p, 'ai-translate', 'effort', '');
    ai.aiTuneSet(p, 'ai-translate', 'model', 'panel');
    assert.equal(ai.aiEffort(p, tr), 'high');
    assert.equal(ai.aiTuneDefaults(p, tr).effort, 'High');
  }
});

test('2.69.1: other actions and other services are as before', () => {
  const p = mk('claude');
  ai.aiTuneSet(p, 'ai-proofread', 'model', 'sonnet');
  assert.equal(ai.aiEffort(p, other), '');
  // A model of a gateway or a local model may know no effort: none is sent unless chosen.
  for (const provider of ['openrouter', 'local']) {
    const q = mk(provider);
    ai.aiTuneSet(q, 'ai-translate', 'model', 'vendor/model');
    assert.equal(ai.aiEffort(q, tr), '', provider);
  }
  // A class of Codex brings its own effort.
  const c = mk('codex');
  ai.aiTuneSet(c, 'ai-translate', 'model', '@strong:high');
  assert.equal(ai.aiModelFor(c, 'codex', ai.aiModel(c, tr), ai.aiEffort(c, tr)).effort, 'high');
});

test('2.69.1: in a window, the default effort shown follows the model chosen there', () => {
  const selects = [];
  const node = () => ({
    createDiv: node, createSpan: () => ({}),
    createEl(tag) {
      if (tag !== 'select') return node();
      const x = { options: [], createEl: (_, o) => { const opt = { text: o.text }; x.options.push(opt); return opt; }, addEventListener: (_, f) => { x.change = f; } };
      selects.push(x); return x;
    },
  });
  const p = mk('claude');
  ai.aiTuneRow(p, node(), 'ai-translate');
  const [model, effort] = selects, low = effort.options[0].text;
  model.value = 'panel'; model.change();
  assert.notEqual(effort.options[0].text, low); assert.match(effort.options[0].text, /High/);
  model.value = 'sonnet'; model.change();
  assert.equal(effort.options[0].text, low);
});
