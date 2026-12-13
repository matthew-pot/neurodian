// Tests for 2.55.0: a right-click beside a line after its text, or in reading view on a place with nothing, works on the
// whole note. Run: node --test test/*.test.js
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

// 2.56.0: quick, routine actions run their own fast model by default, like Translate (2.55.0).
const OWN = {
  'ai-translate': ['haiku', 'low', 'standard:low'], 'ai-voice-write': ['sonnet', 'low', 'standard:low'], 'ai-define': ['sonnet', 'low', 'standard:low'],
  'ai-ruby': ['sonnet', 'medium', 'standard:medium'], 'ai-highlight': ['sonnet', 'low', 'standard:low'], 'ai-explain-brief': ['sonnet', 'low', 'standard:low'],
  'ai-retitle': ['sonnet', 'low', 'standard:low'], 'ai-tags-links': ['sonnet', 'low', 'standard:low'], 'ai-map': ['haiku', 'low', 'light:low'],
  'ai-stock': ['haiku', 'low', 'light:low'], 'ai-related': ['haiku', 'low', 'light:low']
};
const plugin = (provider, extra = {}) => ({ s: { ai: { provider, models: {}, codexModels: {}, routerModels: {}, localModels: {}, actionEfforts: {}, codexTiers: {}, ...extra }, models: {} }, t: k => k, save() {} });

test('2.56.0: quick actions run their own model and effort when none is chosen', () => {
  for (const [id, [model, effort, codex]] of Object.entries(OWN)) {
    const a = ai.aiAction(id);
    assert.equal(a.ownModel, true, id);
    assert.equal(a.model, model, id); assert.equal(a.effort, effort, id); assert.equal(a.codex, codex, id);
    const p = plugin('claude');
    assert.equal(ai.aiModel(p, a), model, id);
    assert.equal(ai.aiEffort(p, a), effort, id);
  }
});

test('2.56.0: choosing the panel or a model for a quick action still wins', () => {
  const a = ai.aiAction('ai-retitle');
  const p = plugin('claude', { models: { 'ai-retitle': 'opus' } });
  assert.equal(ai.aiModel(p, a), 'opus');
  assert.equal(ai.aiOwnModel(p, a), false);
});

test('2.56.0: heavy actions keep running the panel’s model', () => {
  for (const id of ['ai-rewrite', 'ai-review', 'ai-code', 'ai-summarize', 'ai-proofread', 'ai-document', 'ai-improve']) {
    assert.ok(!ai.aiAction(id).ownModel, id);
    assert.equal(ai.aiOwnModel(plugin('claude'), ai.aiAction(id)), false, id);
  }
});
