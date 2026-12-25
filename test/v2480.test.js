// Tests for 2.48.0: the ✨ AI actions of several notes selected in the file explorer.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('module');

class Stub { constructor() {} }
class TFile {
  constructor(p) { this.path = p; this.name = p.split('/').pop(); this.basename = this.name.replace(/\.[^.]+$/, ''); this.extension = p.split('.').pop(); }
}
class TFolder {
  constructor(p, children = []) { this.path = p; this.name = p.split('/').pop(); this.children = children; for (const c of children) c.parent = this; }
  isRoot() { return this.path === '/'; }
}
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder, TFile, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

// A vault: /, Notes (a, b, pic.png, Sub (c)), Private (x), Other (d).
const F = {};
for (const p of ['Notes/a.md', 'Notes/b.md', 'Notes/pic.png', 'Notes/Sub/c.md', 'Private/x.md', 'Other/d.md']) F[p] = new TFile(p);
const sub = new TFolder('Notes/Sub', [F['Notes/Sub/c.md']]);
const notes = new TFolder('Notes', [F['Notes/a.md'], F['Notes/b.md'], F['Notes/pic.png'], sub]);
const root = new TFolder('/', [notes, new TFolder('Private', [F['Private/x.md']]), new TFolder('Other', [F['Other/d.md']])]);
const byPath = new Map([['Notes', notes], ['Notes/Sub', sub]]);
const p = { app: { vault: { getRoot: () => root, getAbstractFileByPath: x => byPath.get(x) || null } }, s: { blocked: ['Private'], memory: {}, ai: {} }, lang: 'ja' };

test('2.48.0: only the notes AI may read, the others counted', () => {
  const r = ai.fdChosen(p, [F['Notes/b.md'], F['Notes/pic.png'], F['Notes/a.md'], F['Private/x.md'], sub]);
  assert.deepEqual(r.notes.map(f => f.path), ['Notes/a.md', 'Notes/b.md']);
  assert.equal(r.skipped, 1);
  assert.equal(r.other, 2, 'an image and a folder');
});

test('2.48.0: the folder that holds them all, and Organize only for notes of one folder', () => {
  assert.equal(ai.fdCommon(p, [F['Notes/a.md'], F['Notes/b.md']]), notes);
  assert.equal(ai.fdCommon(p, [F['Notes/a.md'], F['Notes/Sub/c.md']]), notes);
  assert.equal(ai.fdCommon(p, [F['Notes/a.md'], F['Other/d.md']]), root);
  assert.ok(ai.fdActionsFor([F['Notes/a.md'], F['Notes/b.md'], F['Notes/pic.png']]).includes('organize'));
  const mixed = ai.fdActionsFor([F['Notes/a.md'], F['Notes/Sub/c.md']]);
  assert.ok(!mixed.includes('organize'));
  assert.deepEqual(mixed, ai.FD_ACTIONS.filter(k => k !== 'organize'));
});

test('2.48.0: the menu of the selection, with the emoji and names of the folder menu', () => {
  const titles = [];
  const menu = { addItem: fn => { const item = { setTitle: t => (titles.push(t), item), setIcon: () => item, onClick: () => item, setDisabled: () => item, setSubmenu: () => menu }; fn(item); return menu; }, addSeparator: () => menu };
  ai.fsMenu(p, menu, [F['Notes/a.md'], F['Notes/b.md']]);
  assert.match(titles[0], /^✨ /);
  assert.deepEqual(titles.slice(-ai.FD_ACTIONS.length).map(t => t.split(' ')[0]), ai.FD_ACTIONS.map(k => ai.FD_EMOJI[k]));
  assert.ok(titles.includes('🧹 フォルダをクリーンアップする'));
  // No file selected: no menu (2.80.0: files that are not notes have one, with Organize alone).
  const none = [];
  ai.fsMenu(p, { addItem: fn => { none.push(fn); } }, [sub]);
  assert.equal(none.length, 0);
  assert.match(SRC, /on\('files-menu',\(menu,files,source\)=>\{if\(source==='file-explorer-context-menu'\)fsMenu\(p,menu,files\);\}\)\)/);
});

test('2.48.0: the start window names the selection, without the subfolder switch', () => {
  const m = SRC.slice(SRC.indexOf('class FDStartModal'), SRC.indexOf('// A notice with the progress'));
  assert.match(m, /this\.chosen\?T\(this\.files\?'fsChosenFiles':'fsChosen'\)/);
  assert.match(m, /this\.chosen\?fdChosen\(P,this\.chosen\):fdNotes\(P,this\.folder,sub\)/);
  assert.match(m, /if\(k!=='organize' && !this\.chosen\)new Setting/);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    assert.notEqual(ai.aiT({ lang }, 'fsChosen'), 'fsChosen', lang);
    assert.match(ai.aiT({ lang }, 'fsOther', { n: 2 }), /2/, lang);
  }
});
