// Tests for 2.43.0: the panel's model as a choice of model for each AI action.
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
const plugin = (prov, models, ai0) => ({ s: { provider: prov, models, gwService: 'openrouter', gwUrls: {}, ai: { provider: 'panel', models: {}, codexModels: {}, routerModels: {}, localModels: {}, ...ai0 } }, t: k => k === 'auto' ? 'Auto' : k, lang: 'en', modelChoices: {} });

test('2.43.0: an action with no model of its own runs the panel’s model; "action" its own', () => {
  const tr = ai.aiAction('ai-translate');
  let p = plugin('local', { local: 'gemma3:12b' }, {});
  assert.equal(ai.aiModel(p, tr), 'gemma3:12b');
  p = plugin('openrouter', { openrouter: 'deepseek/deepseek-chat' }, {});
  assert.equal(ai.aiModel(p, tr), 'deepseek/deepseek-chat');
  p = plugin('claude', { claude: 'opus' }, {});
  assert.equal(ai.aiModel(p, tr), 'opus');
  // The panel with no model: the provider's own default, as in the panel; never Neurodian's choice of Claude model.
  p = plugin('claude', {}, {});
  assert.equal(ai.aiModel(p, tr), '');
  // The action's own model, and a model of its own, when chosen.
  p = plugin('claude', { claude: 'opus' }, { models: { 'ai-translate': 'action' } });
  assert.equal(ai.aiModel(p, tr), tr.model);
  p = plugin('local', { local: 'gemma3:12b' }, { localModels: { 'ai-translate': 'qwen3:8b' } });
  assert.equal(ai.aiModel(p, tr), 'qwen3:8b');
});

test('With the panel’s model, the panel’s thinking effort; a chosen one first', () => {
  const tr = ai.aiAction('ai-translate');
  const p = plugin('claude', { claude: 'opus' }, { actionEfforts: {} });
  p.s.efforts = { claude: 'high' };
  assert.equal(ai.aiEffort(p, tr), 'high');
  assert.equal(ai.aiEffortChosen(p, tr), '', 'the windows show no choice');
  p.s.ai.models['ai-translate'] = 'action';
  assert.equal(ai.aiEffort(p, tr), '');
  p.s.ai.actionEfforts = { claude: { 'ai-translate': 'low' } };
  assert.equal(ai.aiEffort(p, tr), 'low');
});

test('Every choice of model: the panel’s first (the default), then the action’s own', () => {
  const p = plugin('local', { local: 'gemma3:12b' }, {});
  const o = ai.aiModelOptions(p, { model: 'Auto' }, '');
  assert.deepEqual(o.slice(0, 2).map(x => x[0]), ['', 'action']);
  assert.match(o[0][1], /^Same as the panel \(gemma3:12b\)$/);
  assert.match(o[1][1], /^Recommended for this action \(Auto\)$/);
  // The window, the submenu, the dictionary's window and its settings use it; the settings of each action too.
  assert.equal((SRC.match(/aiModelOptions\(p,d,/g) || []).length, 5, 'its definition and four uses');
  assert.match(SRC, /x\.addOption\('',aiPanelModelLabel\(p\)\)\.addOption\('action',aiT\(p,'tuneAction'/);
});
