// Tests for 2.76.0: Pin to the top is now Pin actions, and its window chooses the top or the bottom of the menu.
// Run: node --test test/v2760.test.js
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
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;

class FakeMenu {
  constructor() { this.items = []; }
  addSeparator() { this.items.push('|'); return this; }
  addItem(cb) {
    const it = { title: '', disabled: false, sub: null };
    const api = {
      setTitle: t => { it.title = t; return api; }, setIcon: i => { it.icon = i; return api; },
      setDisabled: d => { it.disabled = !!d; return api; }, setChecked: c => { it.checked = c; return api; }, setIsLabel: () => api,
      onClick: f => { it.click = f; return api; }, setSubmenu: () => (it.sub = new FakeMenu()),
    };
    cb(api); this.items.push(it); return this;
  }
  titles() { return this.items.map(x => x === '|' ? '|' : bare(x.title)); }
}
const bare = t => String(t).replace(/^\p{Extended_Pictographic}️? /u, '');
const plugin = (more = {}) => ({ lang: 'ja', t: k => k, s: { ai: { ...ai.aiDefaults, menuAdapt: false, ...more } }, save() { this.saved = (this.saved || 0) + 1; } });
const editor = { getValue: () => 'word', listSelections: () => [{ anchor: { line: 0, ch: 0 }, head: { line: 0, ch: 4 } }], posToOffset: p => p.ch };
const target = { ok: true, from: 0, to: 4, text: 'word', input: 'word' };
const menuOf = p => { const m = new FakeMenu(); ai.aiMenuActions(p, m, editor, null, target, ''); return m; };
const DAY = 864e5;

test('2.76.0: pins at the top by default, as before', () => {
  const p = plugin({ menuPinned: ['ai-quiz', '>ai-rewrite'] });
  assert.equal(ai.aiMenuPinPos(p), 'top');
  assert.equal(ai.aiDefaults.menuPinPos, 'top');
  assert.deepEqual(menuOf(p).titles().slice(0, 3), ['クイズ・フラッシュカードを作る', '書き直しを提案…', '|']);
});

test('2.76.0: at the bottom, the pins come after the other actions, just above Pin actions and Edit menu', () => {
  const p = plugin({ menuPinned: ['ai-quiz', '>ai-rewrite'], menuPinPos: 'bottom' });
  const t = menuOf(p).titles();
  assert.deepEqual(t.slice(-6), ['|', 'クイズ・フラッシュカードを作る', '書き直しを提案…', '|', 'アクションをピン留め', 'メニューを編集']);
  assert.notEqual(t[0], 'クイズ・フラッシュカードを作る');
  assert.equal(t.filter(x => x === 'クイズ・フラッシュカードを作る').length, 1, 'a pinned item leaves its place');
  assert.notEqual(t[t.length - 7], '|', 'no two separators in a row');
  // The action of a submenu keeps its submenu's emoji there too.
  assert.match(menuOf(p).items.find(x => x !== '|' && bare(x.title) === '書き直しを提案…').title, /^✏️ /);
  // With nothing pinned, the menu ends as before.
  const q = plugin({ menuPinPos: 'bottom' });
  assert.deepEqual(menuOf(q).titles().slice(-4), ['クイズ・フラッシュカードを作る', '|', 'アクションをピン留め', 'メニューを編集']);
  // An unknown value is the top.
  assert.equal(ai.aiMenuPinPos(plugin({ menuPinPos: 'left' })), 'top');
});

test('2.76.0: at the bottom, on an embed with More AI actions, the pins come after it', () => {
  // A line that is one embed (a PDF): the actions for it first, the others under More AI actions.
  const p = { ...plugin({ menuPinned: ['ai-quiz'], menuPinPos: 'bottom', menuAdapt: true }), app: { metadataCache: { getFirstLinkpathDest: () => ({ extension: 'pdf', path: 'a.pdf', basename: 'a' }) } } };
  const ed = { getValue: () => '![[a.pdf]]', listSelections: () => [{ anchor: { line: 0, ch: 3 }, head: { line: 0, ch: 3 } }], posToOffset: x => x.ch };
  const m = new FakeMenu();
  ai.aiMenuActions(p, m, ed, { file: { path: 'n.md' } }, { ok: true, from: 3, to: 3, text: '', input: '' }, '');
  const t = m.titles(), more = ai.aiT(p, 'moreActions');
  assert.ok(t.includes(more), 'More AI actions is shown');
  assert.deepEqual(t.slice(t.indexOf(more) + 1), ['|', 'クイズ・フラッシュカードを作る', '|', 'アクションをピン留め', 'メニューを編集']);
});

test('2.76.0: the item is named Pin actions, without "top", in every language, and the window offers both places', () => {
  const t = require('../tools/text/aiTextMenuEdit.json');
  assert.equal(t.ja.menuPin, 'アクションをピン留め');
  assert.equal(t.en.menuPin, 'Pin actions');
  for (const [lang, x] of Object.entries(t)) {
    for (const k of ['menuPin', 'menuPinPos', 'menuPinPosDesc', 'menuPinPos_top', 'menuPinPos_bottom']) assert.ok(x[k] && (lang === 'en' || x[k] !== t.en[k]), lang + ' ' + k);
    assert.ok(!x.menuPin.endsWith('…'), lang);
  }
  assert.deepEqual(ai.AI_MENU_PIN_POS, ['top', 'bottom']);
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  assert.ok(src.includes("x.setValue(aiMenuPinPos(p)).onChange(v=>{p.s.ai.menuPinPos=v;p.save();});"));
});
