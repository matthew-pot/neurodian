// Tests for 2.32.0: Add detail and Tidy up, two actions of the AI menu that Let AI improve the note can suggest.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class Notice { constructor() {} hide() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;

test('Names, emoji and place in the menu: right after Structure the note, no ellipsis', () => {
  assert.equal(ai.aiT({ lang: 'en' }, 'elaborate'), 'Add detail');
  assert.equal(ai.aiT({ lang: 'en' }, 'tidy'), 'Tidy up');
  assert.equal(ai.aiT({ lang: 'ja' }, 'elaborate'), '詳しくする');
  assert.equal(ai.aiT({ lang: 'ja' }, 'tidy'), '整理する');
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of ['elaborate', 'tidy']) assert.doesNotMatch(ai.aiT({ lang }, k), /…$/, lang + ' ' + k);
  assert.equal(ai.AI_MENU_EMOJI['ai-elaborate'], '🌱');
  assert.equal(ai.AI_MENU_EMOJI['ai-tidy'], '🧹');
  const shown = ai.aiMenuShown({ s: { ai: {} } }), i = shown.indexOf('ai-structure');
  assert.deepEqual(shown.slice(i, i + 3), ['ai-structure', 'ai-elaborate', 'ai-tidy']);
  assert.equal(ai.aiAction('ai-elaborate').wholeNote, true);
  assert.equal(ai.aiAction('ai-tidy').applyMode, 'replace');
});

test('Let AI improve the note can suggest them, and runs Tidy up, then Add detail, before Structure the note', () => {
  const ids = ai.imCandidates({ s: { ai: {} } }).map(a => a.id);
  assert.ok(ids.includes('ai-elaborate') && ids.includes('ai-tidy'));
  const prompt = ai.imCheckPrompt(ai.imCandidates({ s: { ai: {} } }), 'English');
  assert.match(prompt, /"ai-elaborate": Add detail/);
  assert.match(prompt, /no "ai-tidy" unless the note repeats itself/);
  const p = { s: { ai: {} } }, runs = ['ai-structure', 'ai-elaborate', 'ai-tidy', 'ai-proofread'].map(id => ({ a: ai.aiAction(id) }));
  assert.deepEqual(ai.imOrder(p, runs).map(x => x.a.id), ['ai-proofread', 'ai-tidy', 'ai-elaborate', 'ai-structure']);
});

test('Tidy up: asks to keep facts, links and numbers, and names what the result lost', () => {
  const r = ai.tdPrompt('Rice. Rice.');
  assert.match(r.system, /Remove repetitions/);
  assert.match(r.system, /Keep every distinct fact, number, date, name, decision, task, link, URL, tag/);
  assert.match(r.system, /Do not add anything/);
  const before = 'Boil 1.2 cups of water. See [[Rice]] and https://example.org/rice #cooking[^1]';
  assert.deepEqual(ai.tdLost(before, 'Boil 1.2 cups of water. See [[Rice]].'), ['https://example.org/rice', '#cooking', '[^1]']);
  assert.deepEqual(ai.tdLost(before, before), []);
  assert.ok(!ai.tdKeep('a&#39;b').includes('#39'));
});

test('Add detail: a fact added needs a checked source; an added sentence without one is left out, the note’s own are kept', async () => {
  const r = ai.elPrompt('Rinse the rice.', { lang: 'en' });
  assert.match(r.system, /right after the sentence that states it put a marker \[\^s1\]/);
  assert.match(r.system, /Do not add a fact you could not find a source for/);
  assert.match(r.system, /Keep every sentence of the material/);
  const input = 'Rinse the rice. Cook it.';
  assert.equal(ai.elDrop('Rinse the rice. Starch makes it sticky.[^s1] Cook it.', '[^s1]', input), 'Rinse the rice. Cook it.');
  // A marker put after a sentence of the note: only the marker goes.
  assert.equal(ai.elDrop('Rinse the rice.[^s2] Cook it.', '[^s2]', input), 'Rinse the rice. Cook it.');
  // An added list item that loses its only sentence goes with its line.
  assert.equal(ai.elDrop('- Rinse the rice.\n- Use 1.2 cups of water.[^s1]\n- Cook it.', '[^s1]', input), '- Rinse the rice.\n- Cook it.');
  // Japanese sentences end with 。 and no space.
  assert.equal(ai.elDrop('米を研ぐ。でんぷんが粘りの元になる。[^s1]炊く。', '[^s1]', '米を研ぐ。炊く。'), '米を研ぐ。炊く。');
  // Through finalize: the source cannot be reached (requestUrl answers 404), so the sentence is not written.
  const out = { text: 'Rinse the rice. Starch makes it sticky.[^s1] Cook it.', sources: [{ id: 's1', kind: 'web', title: 'x', authors: [], year: '', isbn: '', doi: '', url: 'https://example.org/x' }], citeStyle: 'chicago' };
  const res = await ai.elFinalize(out, { plugin: { lang: 'en', s: { ai: {} } }, input, signal: null });
  assert.equal(res.kind, 'write');
  assert.equal(typeof res.confirm, 'function');
});
