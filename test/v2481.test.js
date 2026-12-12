// Tests for 2.48.1: drag to select in the file explorer.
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
globalThis.MouseEvent ??= class MouseEvent { constructor(type, o = {}) { this.type = type; Object.assign(this, o); } };
const ai = require('../main.js').aiInternals;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

// A file explorer of five rows, 20 px each from y = 100, and the window around it.
function explorer({ on = true } = {}) {
  const paths = ['a.md', 'b.md', 'Folder', 'Folder/c.md', 'd.md'];
  const rows = paths.map((p, i) => ({ path: p, top: 100 + i * 20, getAttribute: () => p }));
  for (const r of rows) r.closest = () => r;
  const items = Object.fromEntries(paths.map(p => [p, { path: p }]));
  const winL = {}, boxL = {};
  const win = {
    addEventListener: (t, f) => { (winL[t] ||= []).push(f); }, removeEventListener: (t, f) => { winL[t] = (winL[t] || []).filter(x => x !== f); },
    requestAnimationFrame: () => 1, cancelAnimationFrame: () => {}, setTimeout: f => f,
  };
  const list = { scrollTop: 0, getBoundingClientRect: () => ({ left: 0, right: 200, top: 100, bottom: 200 }) };
  const doc = { defaultView: win, elementFromPoint: (x, y) => rows.find(r => y >= r.top && y < r.top + 20) || null };
  const box = { ownerDocument: doc, contains: () => true, querySelector: () => list };
  const calls = [];
  const tree = {
    selectedDoms: new Set(), activeDom: null,
    clearSelectedDoms() { this.selectedDoms.clear(); calls.push('clear'); },
    handleItemSelection(e, it) { calls.push([e.shiftKey, this.activeDom.path, it.path]); const a = paths.indexOf(this.activeDom.path), b = paths.indexOf(it.path); for (let i = Math.min(a, b); i <= Math.max(a, b); i++) this.selectedDoms.add(items[paths[i]]); return true; },
  };
  const view = { containerEl: box, navFileContainerEl: list, fileItems: items, tree };
  const p = { s: { ai: on ? {} : { dragSelect: false } }, registerDomEvent: (el, t, f) => { (boxL[t] ||= []).push(f); } };
  const ev = (o = {}) => ({ button: 0, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...o });
  return { p, view, tree, calls, winL, boxL, list, items, ev, fire: (t, e) => { for (const f of boxL[t] || []) f(e); return e; }, fireWin: (t, e) => { for (const f of [...(winL[t] || [])]) f(e); return e; } };
}

test('2.48.1: a drag from an item not selected selects every item to the pointer, and keeps the selection', () => {
  const x = explorer();
  assert.equal(ai.feAttach(x.p, x.view), true);
  assert.equal(ai.feAttach(x.p, x.view), false, 'once per file explorer');
  x.fire('mousedown', x.ev({ clientX: 50, clientY: 125 }));
  const start = x.fire('dragstart', x.ev({ clientX: 50, clientY: 126 }));
  assert.ok(start.prevented && start.stopped, 'Obsidian’s move does not start');
  x.fireWin('mousemove', { clientX: 50, clientY: 185 });
  assert.deepEqual([...x.tree.selectedDoms].map(i => i.path), ['b.md', 'Folder', 'Folder/c.md', 'd.md']);
  x.fireWin('mousemove', { clientX: 50, clientY: 145 });
  assert.deepEqual([...x.tree.selectedDoms].map(i => i.path), ['b.md', 'Folder'], 'shrinks back');
  assert.deepEqual(x.calls.filter(c => Array.isArray(c)).at(-1), [true, 'b.md', 'Folder'], 'Shift-click’s range, from where the drag started');
  // Upwards, and past the top of the list.
  x.fireWin('mousemove', { clientX: 400, clientY: 20 });
  assert.deepEqual([...x.tree.selectedDoms].map(i => i.path), ['a.md', 'b.md']);
  x.fireWin('mouseup', {});
  const click = x.fireWin('click', x.ev());
  assert.ok(click.prevented && click.stopped, 'the click that ends the drag does not open the item');
  assert.deepEqual([...x.tree.selectedDoms].map(i => i.path), ['a.md', 'b.md']);
  assert.equal((x.winL.mousemove || []).length, 0, 'listeners removed');
});

test('2.48.1: a drag from a selected item, with a modifier, or with the setting off, is Obsidian’s', () => {
  for (const [opt, down] of [[{}, { clientX: 50, clientY: 105, selected: true }], [{}, { clientX: 50, clientY: 105, altKey: true }], [{}, { clientX: 50, clientY: 105, shiftKey: true }], [{ on: false }, { clientX: 50, clientY: 105 }]]) {
    const x = explorer(opt);
    ai.feAttach(x.p, x.view);
    if (down.selected) x.tree.selectedDoms.add(x.items['a.md']);
    x.fire('mousedown', x.ev(down));
    const e = x.fire('dragstart', x.ev({ clientX: 50, clientY: 106 }));
    assert.ok(!e.prevented, JSON.stringify(down));
  }
  // Without Obsidian's selection functions, nothing is attached.
  const x = explorer();
  delete x.tree.handleItemSelection;
  assert.equal(ai.feAttach(x.p, x.view), false);
});

test('2.48.1: the list scrolls near its ends; the point stays inside it', () => {
  const r = { left: 0, right: 200, top: 100, bottom: 400 };
  assert.ok(ai.feScroll(r, 105) < 0 && ai.feScroll(r, 395) > 0);
  assert.equal(ai.feScroll(r, 250), 0);
  assert.ok(ai.feScroll(r, 0) <= ai.feScroll(r, 105), 'faster farther out');
  assert.deepEqual(ai.fePoint(r, -50, 50), { x: 8, y: 102 });
  assert.match(SRC, /feSetup\(p\);/);
  assert.match(SRC, /setName\(T\('dragSelect'\)\)\.setDesc\(T\('dragSelectDesc'\)\)\.addToggle\(x=>x\.setValue\(s\.dragSelect!==false\)/);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of ['dragSelect', 'dragSelectDesc']) assert.notEqual(ai.aiT({ lang }, k), k, lang + ' ' + k);
});
