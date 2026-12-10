// Tests for 2.29.0: actions side by side, Emoji as a target language, Send while recording.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  return load.call(this, request, parent, isMain);
};
const Plugin = require('../main.js');
const ai = Plugin.aiInternals;
const plugin = (ai_ = {}) => ({ s: { ai: { ...ai.aiDefaults, ...ai_ } }, lang: 'en', save() {}, ai: { jobs: new Map(), views: new Set(), procs: new Set(), notices: new Set() } });


test('Emoji: a target language of its own group, named in every interface language', () => {
  const l = ai.AI_LANGUAGES.find(x => x.id === 'zxx-x-emoji');
  assert.ok(l);
  assert.equal(l.category, 'other');
  assert.equal(ai.AI_LANGUAGES.at(-1).id, 'zxx-x-emoji');
  assert.match(ai.aiLangPrompt('zxx-x-emoji'), /emoji only/);
  assert.equal(ai.aiLangLabel({ lang: 'en', locale: 'en' }, 'zxx-x-emoji'), 'Emoji');
  assert.equal(ai.aiLangLabel({ lang: 'ja', locale: 'ja', s: { ai: {} } }, 'zxx-x-emoji'), '絵文字語');
  assert.equal(ai.aiLangLabel({ lang: 'ko', locale: 'ko' }, 'zxx-x-emoji'), '이모지어');
  assert.equal(ai.aiLangLabel({ lang: 'fr', locale: 'fr' }, 'zxx-x-emoji'), 'Émoji');
});

test('Emoji: found by its name and by its line', () => {
  const p = { lang: 'ja', locale: 'ja', save() {}, s: { ai: { ...ai.aiDefaults } } };
  for (const q of ['絵文字', 'emoji', 'zxx']) assert.ok(ai.aiLangSearch(p, q).some(l => l.id === 'zxx-x-emoji'), q);
});

test('Translate into Emoji: the prompt names the emoji language', () => {
  const a = ai.aiAction('ai-translate');
  const { system } = a.buildPrompt('Good morning', { plugin: plugin() }, { lang: 'zxx-x-emoji', enc: 'none', from: '', pairs: false });
  assert.match(system, /Emoji language/);
});

test('Send while recording: the recording goes into the input and is sent', async () => {
  const S = {};
  const run = async ok => {
    const calls = [];
    const me = { S, dead: false, finishVoice: async () => { calls.push('stop'); return ok; }, submit: async () => { calls.push('submit'); } };
    await Plugin.prototype.voiceSend.call(me);
    assert.equal(me.finishVoice, null);
    return calls;
  };
  assert.deepEqual(await run(true), ['stop', 'submit']);
  assert.deepEqual(await run(false), ['stop']);
  // Another tab in front once it is written: nothing is sent.
  const me = { S, dead: false, submit: async () => assert.fail('sent') };
  me.finishVoice = async () => { me.S = {}; return true; };
  await Plugin.prototype.voiceSend.call(me);
  // Not recording: nothing.
  await Plugin.prototype.voiceSend.call({ finishVoice: null, submit: async () => assert.fail('sent') });
});
