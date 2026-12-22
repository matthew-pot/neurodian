// Tests for 2.63.0: pins at the top of the AI menu, Edit menu at its bottom, and the actions not used lately.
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

test('Menu pins: pinned items come first, above a separator, and are not shown twice', () => {
  const p = plugin();
  assert.ok(ai.aiMenuSetPin(p, 'ai-quiz', true));
  assert.ok(ai.aiMenuSetPin(p, '>ai-rewrite', true));
  const t = menuOf(p).titles();
  assert.deepEqual(t.slice(0, 3), ['クイズ・フラッシュカードを作る', '書き直しを提案…', '|']);
  assert.equal(t.filter(x => x === 'クイズ・フラッシュカードを作る').length, 1, 'a pinned item leaves its place');
  // The pinned item keeps its submenu; the action of a submenu is an action of its own, with its submenu's emoji.
  const m = menuOf(p);
  assert.ok(m.items[0].sub, 'Quiz keeps its submenu');
  assert.match(m.items[1].title, /^✏️ /);
  assert.equal(m.items[1].sub, null);
  // Unpinned: back in its place.
  ai.aiMenuSetPin(p, 'ai-quiz', false);
  ai.aiMenuSetPin(p, '>ai-rewrite', false);
  assert.notEqual(menuOf(p).titles()[0], 'クイズ・フラッシュカードを作る');
});

test('Menu pins: pinning shows a hidden item, hiding unpins it, and there are 12 at most', () => {
  const p = plugin({ menuHidden: ['ai-quiz'] });
  ai.aiMenuSetPin(p, 'ai-quiz', true);
  assert.ok(!p.s.ai.menuHidden.includes('ai-quiz'));
  ai.aiMenuSetHidden(p, ['ai-quiz'], true);
  assert.deepEqual(p.s.ai.menuPinned, []);
  // An action of a submenu stays pinned even with its submenu hidden.
  ai.aiMenuSetPin(p, '>ai-explain', true);
  ai.aiMenuSetHidden(p, ['ai-explain-brief'], true);
  assert.deepEqual(ai.aiMenuPins(p).map(x => x.key), ['>ai-explain']);
  assert.ok(menuOf(p).titles().includes('説明する（詳しく）'));
  // Unknown, removed or repeated pins are left out.
  p.s.ai.menuPinned = ['ai-gone', '>ai-gone', '|', '>ai-explain', '>ai-explain'];
  assert.deepEqual(ai.aiMenuPins(p).map(x => x.key), ['>ai-explain']);
  const q = plugin(), subs = ai.aiMenuSubs(q);
  for (const x of subs.slice(0, ai.AI_MENU_PIN_MAX)) assert.ok(ai.aiMenuSetPin(q, x.key, true));
  assert.equal(ai.aiMenuSetPin(q, subs[ai.AI_MENU_PIN_MAX].key, true), false, 'no more than 12');
  assert.equal(ai.aiMenuPins(q).length, ai.AI_MENU_PIN_MAX);
});

test('Edit menu is the last item of the menu, after a separator, with its emoji, and has no ellipsis', () => {
  const m = menuOf(plugin());
  const last = m.items[m.items.length - 1];
  assert.equal(m.items[m.items.length - 3], '|');
  assert.equal(m.items[m.items.length - 2].title, '📌 アクションをピン留め');
  assert.equal(last.title, '⚙️ メニューを編集');
  assert.ok(typeof last.click === 'function');
  for (const lang of Object.keys(ai.aiText)) {
    assert.doesNotMatch(ai.aiT({ lang }, 'menuEdit'), /…$/, lang);
    for (const k of ['menuEditDesc', 'menuPin', 'menuUnpin', 'menuSubItems', 'menuUnused', 'menuHideChecked']) assert.notEqual(ai.aiT({ lang }, k), k, lang + ' ' + k);
    assert.match(ai.aiT({ lang }, 'menuUnusedDesc', { days: 60 }), /60/, lang);
    assert.match(ai.aiT({ lang }, 'menuPinMax', { n: 12 }), /12/, lang);
  }
});

test('Use: each action started is kept with its time, under the item of the menu it belongs to', () => {
  const p = plugin();
  ai.aiNoteUse(p, 'ai-translate', 1000);
  assert.deepEqual(p.s.ai.used, { 'ai-translate': 1000 });
  assert.equal(p.s.ai.usedSince, 1000);
  assert.ok(p.saved >= 1);
  assert.notEqual(p.s.ai.used, ai.aiDefaults.used, 'the defaults are not changed');
  const list = ['ai-run-instruction', 'ai-proofread', 'ai-explain-brief', 'ai-embed', 'ai-translate', '|'];
  assert.equal(ai.aiMenuItemOf(list, 'ai-translate'), 'ai-translate');
  assert.equal(ai.aiMenuItemOf(list, 'ai-run-instruction-replace'), 'ai-run-instruction');
  assert.equal(ai.aiMenuItemOf(list, 'ai-notation'), 'ai-proofread');
  assert.equal(ai.aiMenuItemOf(list, 'ai-explain'), 'ai-explain-brief');
  assert.equal(ai.aiMenuItemOf(list, 'ai-video'), 'ai-embed');
  assert.equal(ai.aiMenuItemOf(list, 'ai-nothing'), '');
});

test('Not used lately: only after 60 days of counting, pins and items used left out', () => {
  const now = Date.UTC(2027, 3, 1);
  const p = plugin({ usedSince: now - 30 * DAY, used: {} });
  assert.deepEqual(ai.aiMenuUnused(p, now), [], 'nothing before 60 days of counting');
  p.s.ai.usedSince = now - 90 * DAY;
  p.s.ai.used = { 'ai-translate': now - 2 * DAY, 'ai-notation': now - 10 * DAY, 'ai-summarize': now - 70 * DAY };
  ai.aiMenuSetPin(p, 'ai-quiz', true);
  const un = ai.aiMenuUnused(p, now), ids = un.map(x => x.id);
  assert.ok(!ids.includes('ai-translate'), 'used 2 days ago');
  assert.ok(!ids.includes('ai-proofread'), 'one of its actions was used 10 days ago');
  assert.ok(!ids.includes('ai-quiz'), 'pinned');
  assert.deepEqual(un.find(x => x.id === 'ai-summarize'), { id: 'ai-summarize', last: now - 70 * DAY });
  assert.equal(un.find(x => x.id === 'ai-structure').last, 0, 'never used since counting');
  // Hidden items are not suggested again.
  ai.aiMenuSetHidden(p, ['ai-summarize'], true);
  assert.ok(!ai.aiMenuUnused(p, now).some(x => x.id === 'ai-summarize'));
});

test('Chat: the question is set off by seven - as the answer is by seven =; turns of five are still found', () => {
  const patch = require('../main.js').patchTurn;
  const e = { id: 'n1', user: 'You', question: 'Q', provider: 'AI', answer: null };
  const pending = patch('', e);
  assert.match(pending, /^-------\n\n\*\*You\*\*\n\nQ\n\n<!-- neurodian:n1:pending -->\n$/);
  assert.equal(ai.aiTurnStart(pending, e), 0, 'the start of the seven, not two characters in');
  const old = '-----\n\n**You**\n\nq\n\n=======\n\n**AI**\n\na\n\n=======\n<!-- neurodian:o1:complete -->\n';
  assert.equal(ai.aiTurnStart(old, { id: 'o1', user: 'You' }), 0);
  const both = patch(old, e);
  assert.equal(ai.aiTurnStart(both, e), old.length + 1);
  assert.ok(both.slice(old.length + 1).startsWith('-------\n'));
  const done = patch(both, { ...e, answer: 'A' });
  assert.match(done, /\n-------\n\n\*\*You\*\*\n\nQ\n\n=======\n\n\*\*AI\*\*\n\nA\n\n=======\n<!-- neurodian:n1:complete -->/);
});

test('Pin to the top, in the menu, opens a window (2.73.0): a menu would close at each click', () => {
  const it = menuOf(plugin()).items.find(x => x !== '|' && x.title === '📌 アクションをピン留め');
  assert.equal(it.sub, null);
  assert.equal(typeof it.click, 'function');
  assert.equal(typeof ai.AIMenuPinModal, 'function');
});

test('Menu pins (2.73.0): a pin is moved to a place, and the menu follows', () => {
  const p = plugin({ menuPinned: ['ai-quiz', 'ai-translate', '>ai-rewrite'] });
  const keys = () => ai.aiMenuPins(p).map(x => x.key);
  assert.ok(ai.aiMenuMovePin(p, '>ai-rewrite', 0));
  assert.deepEqual(keys(), ['>ai-rewrite', 'ai-quiz', 'ai-translate']);
  assert.equal(menuOf(p).titles()[0], '書き直しを提案…');
  ai.aiMenuMovePin(p, '>ai-rewrite', 1);
  assert.deepEqual(keys(), ['ai-quiz', '>ai-rewrite', 'ai-translate']);
  ai.aiMenuMovePin(p, 'ai-quiz', 99);
  assert.deepEqual(keys(), ['>ai-rewrite', 'ai-translate', 'ai-quiz']);
  assert.equal(ai.aiMenuMovePin(p, 'ai-summarize', 0), false, 'not pinned');
  // A pin that is not shown now keeps its place, and is not lost.
  p.s.ai.menuPinned = ['ai-quiz', 'ai-gone', 'ai-translate', 'ai-quiz'];
  ai.aiMenuMovePin(p, 'ai-translate', 0);
  assert.deepEqual(p.s.ai.menuPinned, ['ai-translate', 'ai-gone', 'ai-quiz']);
});

test('Menu pins (2.73.0): the texts of the window are in every language', () => {
  const t = require('../tools/text/aiTextMenuEdit.json');
  for (const [lang, x] of Object.entries(t)) for (const k of ['menuPinned', 'menuPinnedDesc', 'menuPinnedNone', 'menuPinDesc', 'menuPinSearch']) assert.ok(x[k] && (lang === 'en' || x[k] !== t.en[k]), lang + ' ' + k);
  for (const x of Object.values(t)) assert.match(x.menuPinDesc, new RegExp(ai.AI_MENU_PIN_MAX));
});
