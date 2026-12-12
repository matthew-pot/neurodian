// Tests for 2.47.1: the colours of Decorate the text, apart for every colour vision and readable in light and dark mode.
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
const ai = require('../main.js').aiInternals;
const CSS = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = c => { const [r, g, b] = c.map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const over = (h, a, bg) => rgb(h).map((x, i) => a * x + (1 - a) * rgb(bg)[i]);
function palette(sel) {
  const m = new RegExp('^' + sel.replace('.', '\\.') + '\\{(--nd-deco[^}]*)\\}', 'm').exec(CSS);
  assert.ok(m, sel);
  return Object.fromEntries([...m[1].matchAll(/--nd-deco-([a-z]+)(-bg)?:(#[0-9A-F]{6})([0-9A-F]{2})?;/g)].map(x => [x[1] + (x[2] || ''), { hex: x[3], a: x[4] ? parseInt(x[4], 16) / 255 : 1 }]));
}

test('2.47.1: four colours, each 4.5:1 or more on the page and on its own tint, in light and dark mode', () => {
  for (const [sel, bgs] of [['body', ['#ffffff', '#f6f6f6']], ['body.theme-dark', ['#1e1e1e', '#262626']]]) {
    const pal = palette(sel);
    for (const c of ai.IM_DECO_COLORS) {
      const fg = pal[c].hex, tint = pal[c + '-bg'];
      for (const bg of bgs) assert.ok(contrast(rgb(fg), rgb(bg)) >= 4.5, sel + ' ' + c + ' on ' + bg);
      assert.ok(contrast(rgb(fg), over(tint.hex, tint.a, bgs[0])) >= 4.5, sel + ' ' + c + ' on its tint');
      // Not glaring: well below the contrast of the text of the note.
      assert.ok(contrast(rgb(fg), rgb(bgs[0])) <= 10, sel + ' ' + c + ' not glaring');
    }
  }
});

test('2.47.1: what the AI writes is written as the four colours, with the theme’s colour after each', () => {
  assert.deepEqual(ai.IM_DECO_COLORS, ['red', 'blue', 'green', 'purple']);
  assert.equal(ai.imDecoStyle('color: var(--color-orange)'), 'color: var(--nd-deco-red, var(--color-red))');
  assert.equal(ai.imDecoStyle('color:var(--color-cyan)'), 'color: var(--nd-deco-blue, var(--color-blue))');
  assert.equal(ai.imDecoStyle('background-color: var(--color-pink)'), 'background-color: var(--nd-deco-purple-bg, rgba(var(--color-purple-rgb), 0.2))');
  assert.equal(ai.imDecoStyle('font-size:1.25em'), 'font-size: 1.25em');
  const kept = '<span style="color: var(--nd-deco-green, var(--color-green))">ok</span>';
  assert.equal(ai.imDecoClean(kept, ''), kept, 'what it wrote before is kept as it is');
  assert.equal(ai.imDecoClean('<span style="color: var(--color-yellow); color: var(--color-red)">x</span>', ''), '<span style="color: var(--nd-deco-red, var(--color-red))">x</span>');
  assert.equal(ai.imDecoClean('<span style="color: var(--color-red, url(x)); position: fixed">x</span>', ''), '<span style="color: var(--nd-deco-red, var(--color-red))">x</span>');
  assert.equal(ai.imDecoClean('<span style="color: red">x</span>', ''), '<span>x</span>', 'only the colours of the list');
});

test('2.47.1: the prompt names four colours, one for each kind of thing, and colour is never the only sign', () => {
  const s = ai.AI_DECORATE.buildPrompt('x').system;
  for (const c of ['red', 'blue', 'green', 'purple']) assert.match(s, new RegExp('var\\(--color-' + c + '\\) for'));
  for (const c of ['orange', 'yellow', 'cyan', 'pink']) assert.doesNotMatch(s, new RegExp('--color-' + c));
  assert.match(s, /Color is never the only sign/);
});

test('2.47.1: notes decorated before show the four colours instead of the theme’s bright ones', () => {
  for (const [old, c] of Object.entries(ai.IM_DECO_NEAR)) {
    assert.ok(new RegExp('span\\[style\\^="color: var\\(--color-' + old + '\\)"\\][^{]*\\{--color-' + old + ':var\\(--nd-deco-' + c + '\\)\\}').test(CSS), 'text ' + old);
    assert.ok(new RegExp('mark\\[style\\*="background-color: var\\(--color-' + old + '\\)"\\][^{]*\\{--color-' + old + ':var\\(--nd-deco-' + c + '-bg\\)\\}').test(CSS), 'background ' + old);
  }
});
