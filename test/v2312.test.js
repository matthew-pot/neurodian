// Tests for 2.31.2: bold inside colored text written as HTML by Decorate the text, and capitals in Check spelling and grammar.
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
const G = '<span style="color: var(--color-green)">';

test('Decorate: Markdown inside the HTML of decoration is written as HTML (Live Preview shows its asterisks)', () => {
  assert.equal(ai.imDecoHtml(G + '**green**</span>: about 80 C', ''), G + '<b>green</b></span>: about 80 C');
  assert.equal(ai.imDecoHtml('<mark>**a**, *b* and ==c==</mark>', ''), '<mark><b>a</b>, <i>b</i> and <mark>c</mark></mark>');
  assert.equal(ai.imDecoHtml('<u>**a <i>b</i>**</u>', ''), '<u><b>a <i>b</i></b></u>');
});

test('Decorate: Markdown around the HTML of decoration too; plain Markdown, code and the note’s own lines are kept', () => {
  assert.equal(ai.imDecoHtml('**' + G + 'green</span>** tea', ''), '<b>' + G + 'green</span></b> tea');
  assert.equal(ai.imDecoHtml('plain **bold**, ==mark== and snake_case_name, a*b*c', ''), 'plain **bold**, ==mark== and snake_case_name, a*b*c');
  assert.equal(ai.imDecoHtml('`' + G + '**x**</span>`', ''), '`' + G + '**x**</span>`');
  assert.equal(ai.imDecoHtml('```\n' + G + '**x**</span>\n```', ''), '```\n' + G + '**x**</span>\n```');
  const own = G + '**mine**</span>';
  assert.equal(ai.imDecoHtml(own + '\n\n' + G + '**new**</span>', own), own + '\n\n' + G + '<b>new</b></span>');
  // Tags that do not close in order are left as they are.
  assert.equal(ai.imDecoHtml('<span>**x</span>**', ''), '<span>**x</span>**');
});

test('Decorate: what is written, and the check of the words, after the change', async () => {
  const ctx = { plugin: { lang: 'en', s: { ai: {} } }, input: 'green: about 80 C\n' };
  const r = await ai.imDecoFinalize({ text: G + '**green**</span>: about 80 C' }, ctx);
  assert.equal(r.kind, 'write');
  assert.equal(ai.imDecoWords(G + '<b>green</b></span>: about 80 C'), ai.imDecoWords('green: about 80 C'));
  assert.match(ai.AI_DECORATE.buildPrompt('x').system, /Markdown is not shown inside HTML[^.]*<b>, <i> and <mark>/);
});

test('Check spelling and grammar: a sentence that starts in lowercase and a name in lowercase are errors, in every type', () => {
  const p = { lang: 'en', s: { ai: { proofAutoDefault: true, proofGenre: 'auto' } }, save() {} };
  for (const genre of [undefined, 'notes', 'casual']) {
    const t = ai.aiPfPrompt('typos', 'all real tea comes from one plant, camellia sinensis.', { plugin: p }, genre ? { genre } : null).system;
    assert.match(t, /a sentence that starts with a lowercase letter and a proper noun or a scientific name written in lowercase/, String(genre));
    assert.match(t, /whatever the type of document/);
    assert.match(t, /iPhone/, 'words written that way on purpose are kept');
  }
  // Only Check spelling and grammar: Make notation consistent and Suggest a rewrite are as before.
  assert.doesNotMatch(ai.aiPfPrompt('notation', 'x', { plugin: p }, null).system, /starts with a lowercase letter/);
});
