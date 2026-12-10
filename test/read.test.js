// Tests for AI actions chosen in reading view, 2.22.2. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class MarkdownView { }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub, MarkdownView,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  return load.call(this, request, parent, isMain);
};
const ai = require('../main.js').aiInternals;

test('Text shown in reading view is found in the source, with its Markdown', () => {
  const src = '# Title\n\nFirst **bold** and [[Note|alias]] here.\n\n- item A\n- item B\n';
  const at = (t) => { const r = ai.ndReadFind(src, t); return r && src.slice(r[0], r[1]); };
  assert.equal(at('item B'), 'item B');
  assert.equal(at('bold and alias here.'), '**bold** and [[Note|alias]] here.');
  assert.equal(at('First bold'), 'First **bold**');
  assert.equal(at('item A item B'), 'item A\n- item B');
  assert.equal(ai.ndReadFind(src, 'not there'), null);
  assert.equal(ai.ndReadFind(src, '   '), null);
});

test('Japanese text without spaces, across emphasis and a link', () => {
  const src = '最初の段落です。**太字**と[[リンク|別名]]があります。';
  const r = ai.ndReadFind(src, 'の段落です。太字と別名');
  assert.equal(src.slice(r[0], r[1]), 'の段落です。**太字**と[[リンク|別名]]');
});

test('Line offsets of a block', () => {
  const doc = 'a\nbb\nccc\n';
  assert.deepEqual(ai.ndReadLineOffsets(doc, 1, 1), [2, 4]);
  assert.deepEqual(ai.ndReadLineOffsets(doc, 0, 2), [0, 8]);
});

test('Editor commands also run in reading view', () => {
  const calls = [];
  const view = Object.assign(new MarkdownView(), { editor: { getValue: () => '' , setCursor() {}, offsetToPos: o => o }, file: {}, getMode: () => 'source' });
  const p = { app: { workspace: { getActiveViewOfType: () => view } } };
  const c = ai.ndAnyModeCmd(p, { id: 'x', name: 'x', editorCheckCallback: (checking, ed, info) => { calls.push([checking, info === view]); return true; } });
  assert.equal(c.editorCheckCallback, undefined);
  assert.equal(typeof c.checkCallback, 'function');
  assert.equal(c.checkCallback(true), true);
  c.checkCallback(false);
  assert.deepEqual(calls, [[true, true], [false, true]]);
  const d = ai.ndAnyModeCmd(p, { id: 'y', name: 'y', editorCallback: (ed, info) => calls.push(['run', info === view]) });
  assert.equal(d.checkCallback(true), true);
  d.checkCallback(false);
  assert.deepEqual(calls.at(-1), ['run', true]);
  const none = { app: { workspace: { getActiveViewOfType: () => null } } };
  assert.equal(ai.ndAnyModeCmd(none, { id: 'z', name: 'z', editorCallback: () => {} }).checkCallback(true), false);
});

test('Reading view with nothing selected: only the actions on the whole note', () => {
  assert.equal(ai.ndReadWholeOk({ wholeNote: true }), true);
  assert.equal(ai.ndReadWholeOk({ retitleMenu: true }), true);
  assert.equal(ai.ndReadWholeOk({ dictPanel: true }), true);
  for (const a of [{}, { emptyOk: true }, { noteInput: true }, { panel: true }, { tasksMenu: true }, undefined]) assert.equal(ai.ndReadWholeOk(a), false);
  // A command of an action on a line is not offered then; one on the whole note is.
  const view = Object.assign(new MarkdownView(), { file: {}, getMode: () => 'preview', containerEl: { ownerDocument: { getSelection: () => null } },
    previewMode: { containerEl: { contains: () => false } }, editor: { getValue: () => 'text', setCursor() {}, offsetToPos: o => o } });
  const p = { app: { workspace: { getActiveViewOfType: () => view } } };
  const cmd = (act) => ai.ndAnyModeCmd(p, { id: 'x', name: 'x', editorCheckCallback: () => true }, act).checkCallback(true);
  assert.equal(cmd({}), false);
  assert.equal(cmd(undefined), false);
  assert.equal(cmd({ wholeNote: true }), true);
  assert.equal(cmd('list'), true);
  // aiStart refuses an action on a line there.
  const q = { s: { ai: {} }, lang: 'en', ndReadCmd: null };
  assert.equal(ai.ndReadStart(q, {}, view, ai.ndReadNone()), true);
});

test('aiStart leaves editing view alone, and an embed', () => {
  const p = {};
  assert.equal(ai.ndReadStart(p, {}, { getMode: () => 'source' }, undefined), false);
  assert.equal(ai.ndReadStart(p, {}, { getMode: () => 'preview' }, { embed: {} }), false);
});
