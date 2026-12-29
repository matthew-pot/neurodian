// Tests for 2.82.0: Note Atlas in the status bar only when chosen in the settings. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');

class Stub { constructor() {} }
// A setting that records its name and its toggle; any other control is accepted and ignored.
const made = [];
class Setting {
  constructor() { this.descEl = { createDiv() {} }; made.push(this); }
  setName(n) { this.name = n; return this; }
  setDesc() { return this; }
  setHeading() { return this; }
  addText() { return this; }
  addDropdown() { return this; }
  addButton() { return this; }
  addToggle(f) { const t = { setValue: v => { this.value = v; return t; }, onChange: g => { this.change = g; return t; } }; f(t); return this; }
}
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {}, Setting }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const at = require('../main.js').atlasInternals;

const mk = atlas => {
  const bar = { hidden: true, textContent: '', attrs: {}, toggleAttribute(k, on) { this[k] = on; }, setAttribute(k, v) { this.attrs[k] = v; } };
  return {
    s: { atlas }, lang: 'en', _atBar: bar, saved: 0, async save() { this.saved++; },
    app: { vault: { adapter: { getBasePath: () => '/nowhere' }, getMarkdownFiles: () => [] }, metadataCache: { resolvedLinks: {} } },
    _atlas: { cards: new Map(), edges: new Map(), loaded: true, notes: 5, queue: 5, pending: 0, rejected: {}, fail: new Map() },
  };
};

test('2.82.0: hidden by default, also with settings saved before, while notes are read and after an error', () => {
  for (const s of [undefined, { on: true, daily: 100 }]) {
    const p = mk(s); at.atS(p).on = true;
    assert.equal(at.atS(p).bar, false);
    at.atStatus(p); assert.equal(p._atBar.hidden, true);
    p._atlas.error = 'x'; at.atStatus(p); assert.equal(p._atBar.hidden, true);
  }
});

test('2.82.0: when chosen, shown while there are notes to read or after an error, as before', () => {
  const p = mk({ on: true, bar: true });
  at.atStatus(p); assert.equal(p._atBar.hidden, false); assert.match(p._atBar.textContent, /Note Atlas/);
  p._atlas.queue = 0; at.atStatus(p); assert.equal(p._atBar.hidden, true);
  p._atlas.error = 'x'; at.atStatus(p); assert.equal(p._atBar.hidden, false); assert.match(p._atBar.textContent, /⚠/);
  p.s.atlas.on = false; at.atStatus(p); assert.equal(p._atBar.hidden, true);
});

test('2.82.0: the toggle in the settings is off at first, saves, and changes the status bar at once', async () => {
  const p = mk({ on: true }); made.length = 0;
  at.atSettingsUI({ p, display() {} }, {});
  const x = made.find(m => m.name === 'Show in the status bar');
  assert.ok(x); assert.equal(x.value, false);
  // Opening the settings counted the notes again (none in this vault): there are some to read.
  await new Promise(r => setImmediate(r)); p._atlas.queue = 5;
  await x.change(true); assert.equal(p.s.atlas.bar, true); assert.equal(p.saved, 1); assert.equal(p._atBar.hidden, false);
  await x.change(false); assert.equal(p._atBar.hidden, true);
});

test('2.82.0: the texts are in every language, and name the state shown below by its label', () => {
  const texts = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/text/aiTextAtlas.json'), 'utf8'));
  assert.equal(Object.keys(texts).length, 15);
  for (const [lang, t] of Object.entries(texts)) { assert.ok(t.atBar, lang); assert.ok(t.atBarDesc.includes(t.atState), lang); }
});
