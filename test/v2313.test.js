// Tests for 2.31.3: Retitle the note proposes names that start with a capital letter.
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

test('rtPrompt asks for a capital letter at the start of each name, but keeps words written that way on purpose', () => {
  for (const n of [1, 5]) {
    const r = ai.rtPrompt('todo later', 'drink a glass of water right after waking up.', n);
    assert.match(r.system, /^Propose \d+ names/);
    assert.match(r.system, /start it with a capital letter even if the note and its current name are all in lowercase/);
    assert.match(r.system, /such as iPhone, a command or code/);
    assert.match(r.stdin, /<name>\ntodo later\n<\/name>/);
  }
});
