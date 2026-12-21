// Tests for 2.71.0: the round button hidden by a right-click, and the bar shown for an approval. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const Plugin = require('../main.js');

const mk = (extra = {}) => {
  const p = Object.create(Plugin.prototype), host = { appendChild(x) { x.parentElement = host; } };
  Object.assign(p, { s: { layout: 'float', floatMini: true, chatShown: true, history: true }, app: { workspace: { containerEl: host } }, draft: 'kept', files: [],
    root: { hidden: false, parentElement: host, classList: { add() {}, remove() {} } }, visible: true, mini: true, expanded: false, autoOpen: false, painted: 0, focused: 0, input: null,
    save() {}, padNote() {}, syncTab() {}, paint() { this.painted++; this.input = { focus: () => { this.focused++; } }; } }, extra);
  return p;
};

test('2.71.0: hidden from the round button, the next click on the icon opens the bar with its draft', () => {
  const p = mk(); p.hideMini();
  assert.equal(p.visible, false); assert.equal(p.root.hidden, true);
  assert.equal(p.mini, false); assert.equal(p.s.floatMini, false); assert.equal(p.draft, 'kept');
  p.toggle(false);
  assert.equal(p.visible, true); assert.equal(p.root.hidden, false); assert.equal(p.mini, false); assert.equal(p.isOpen(), true);
});

test('2.71.0: an approval shows the hidden bar without taking the focus', () => {
  const p = mk(); p.hideMini(); p.openTemp();
  assert.equal(p.visible, true); assert.equal(p.root.hidden, false); assert.equal(p.isOpen(), true);
  assert.equal(p.painted, 1); assert.equal(p.focused, 0);
  // Open already: nothing is painted again. Minimized: opened, as before. In a view: nothing.
  p.openTemp(); assert.equal(p.painted, 1);
  const m = mk(); m.openTemp(); assert.equal(m.mini, false); assert.equal(m.painted, 1);
  const v = mk(); v.s.layout = 'right'; v.openTemp(); assert.equal(v.painted, 0);
});
