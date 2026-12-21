// Tests for 2.71.3: the hint of the round button, shown for a moment. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const Plugin = require('../main.js');

const mk = () => {
  const set = new Set(), p = Object.create(Plugin.prototype);
  Object.assign(p, { s: { layout: 'float', floatMiniStyle: 'button' }, mini: true, set, root: { classList: { add: c => set.add(c), remove: c => set.delete(c) } } });
  return p;
};
const shown = p => p.set.has('nd-tip-on');

test('2.71.3: the hint waits, shows for a moment, and does not come back by itself', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const p = mk(); p.miniTip(true);
  t.mock.timers.tick(799); assert.equal(shown(p), false);
  t.mock.timers.tick(1); assert.equal(shown(p), true);
  t.mock.timers.tick(1200); assert.equal(shown(p), false);
  t.mock.timers.tick(10000); assert.equal(shown(p), false);
});

test('2.71.3: pressing or leaving the button takes the hint away, also before it is shown', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const p = mk(); p.miniTip(true); t.mock.timers.tick(800); p.miniTip(false); assert.equal(shown(p), false);
  p.miniTip(true); t.mock.timers.tick(500); p.miniDrag({ button: 2 }); t.mock.timers.tick(5000); assert.equal(shown(p), false);
  // Not with the bar open.
  p.mini = false; p.miniTip(true); t.mock.timers.tick(800); assert.equal(shown(p), false);
});
