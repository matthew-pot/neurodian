// Tests for 2.70.0: the place of the Neurodian icon, and the microphone shown or hidden. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const Plugin = require('../main.js');

const icon = () => {
  const set = new Set(), attrs = {};
  return {
    attrs, addClass: (...c) => c.forEach(x => set.add(x)), setAttribute: (k, v) => { attrs[k] = v; },
    classList: { toggle: (c, on) => { if (on) set.add(c); else set.delete(c); }, remove: c => set.delete(c), contains: c => set.has(c) },
  };
};
const mk = iconPos => {
  const p = Object.create(Plugin.prototype);
  p.s = { layout: 'float', iconPos }; p.lang = 'en'; p.visible = true; p.mini = false; p.files = []; p.made = [];
  p.addRibbonIcon = (name, title, click) => { const x = icon(); x.click = click; p.made.push(x); return x; };
  p.statusTab = icon();
  return p;
};
const off = x => x.classList.contains('nd-icon-off');

test('2.70.0: in the status bar no ribbon icon is made', () => {
  const p = mk('status'); p.placeIcon();
  assert.equal(p.tab, p.statusTab); assert.equal(off(p.statusTab), false); assert.equal(p.made.length, 0);
});

test('2.70.0: moved to the ribbon and back, one icon is shown and the ribbon icon is made once', () => {
  const p = mk('status'); p.placeIcon(); p.statusTab.classList.toggle('is-busy', true);
  p.s.iconPos = 'ribbon'; p.placeIcon();
  assert.equal(p.tab, p.ribbonTab); assert.equal(off(p.ribbonTab), false); assert.equal(off(p.statusTab), true);
  assert.equal(p.statusTab.classList.contains('is-busy'), false);
  // The state goes to the icon shown, and it opens and closes the chat.
  assert.equal(p.ribbonTab.classList.contains('is-active'), true); assert.equal(p.ribbonTab.attrs['aria-expanded'], 'true');
  let toggled = 0; p.toggle = () => { toggled++; }; p.ribbonTab.click(); assert.equal(toggled, 1);
  p.s.iconPos = 'status'; p.placeIcon();
  assert.equal(p.tab, p.statusTab); assert.equal(off(p.statusTab), false); assert.equal(off(p.ribbonTab), true);
  p.s.iconPos = 'ribbon'; p.placeIcon(); assert.equal(p.made.length, 1);
});

test('2.70.0: the texts are in every language, packed in main.js', () => {
  const texts = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/text/aiTextIcons.json'), 'utf8'));
  assert.equal(Object.keys(texts).length, 15);
  for (const [lang, t] of Object.entries(texts)) {
    assert.deepEqual(Object.keys(t), Object.keys(texts.en), lang);
    for (const [k, v] of Object.entries(t)) { assert.ok(v, lang + ' ' + k); assert.equal(Plugin.aiInternals.aiText?.[lang]?.[k] ?? v, v); }
  }
});
