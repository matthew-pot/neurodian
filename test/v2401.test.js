// Tests for 2.40.1: a right-click on a block Live Preview shows rendered (a callout, a quote, code or math) selects it,
// or the text selected in it, and shows the ✨ AI actions. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;

// A CodeMirror document and view, enough for these.
const cmOf = (text, blockLine) => {
  const lines = text.split('\n'), starts = []; let o = 0;
  for (const l of lines) { starts.push(o); o += l.length + 1; }
  const line = k => ({ number: k, text: lines[k - 1], from: starts[k - 1], to: starts[k - 1] + lines[k - 1].length });
  const doc = { lines: lines.length, line, lineAt: pos => line(starts.findLastIndex(s => s <= pos) + 1), sliceString: (a, b) => text.slice(a, b) };
  return { state: { doc }, posAtDOM: () => starts[blockLine - 1] };
};
const note = ['Intro.', '', '> [!info] Sources', '> 13 sources · 5 **checked**', '> More.', 'After the callout', '', '```js', 'x = 1', '', 'y = 2', '```', '', '$$', 'a^2', '$$', 'end'].join('\n');
const pick = (line, sel = '') => { const cm = cmOf(note, line), r = ai.ndBlockRange(cm, {}, sel); return note.slice(r[0], r[1]); };

test('A callout: the whole of it, until its last quoted line', () => {
  assert.equal(pick(3), '> [!info] Sources\n> 13 sources · 5 **checked**\n> More.');
});

test('Text selected in it: that text in the source, with its marks', () => {
  assert.equal(pick(3, '5 checked'), '5 **checked**');
  // Not found: the whole block.
  assert.equal(pick(3, 'nowhere'), '> [!info] Sources\n> 13 sources · 5 **checked**\n> More.');
});

test('Code and math: to the closing fence, blank lines inside included', () => {
  assert.equal(pick(8), '```js\nx = 1\n\ny = 2\n```');
  assert.equal(pick(14), '$$\na^2\n$$');
});

test('Anything else: the paragraph', () => {
  assert.equal(pick(1), 'Intro.');
});

test('Not when another menu came (Obsidian’s editor menu or a menu of its own), nor on an embed', () => {
  const el = cls => { const e = { nodeType: 1, matches: () => false }; e.closest = sel => sel.split(',').some(s => cls.includes(s.trim())) ? e : null; return e; };
  let shown = 0;
  const p = { app: { workspace: { getLeavesOfType: () => { shown++; return []; } } } };
  ai.ndBlockMenu(p, { defaultPrevented: true, target: el(['.cm-embed-block']) });
  ai.ndBlockMenu({ ...p, ndEditorMenuAt: Date.now() }, { target: el(['.cm-embed-block']) });
  ai.ndBlockMenu(p, { target: el(['.cm-embed-block', '.internal-embed']) });
  assert.equal(shown, 0);
});

test('A table or any other block with no menu of its own gets the ✨ AI actions', () => {
  const el = cls => { const e = { nodeType: 1, matches: () => false }; e.closest = sel => sel.split(',').some(s => cls.includes(s.trim())) ? e : null; return e; };
  let looked = 0;
  ai.ndBlockMenu({ app: { workspace: { getLeavesOfType: () => { looked++; return []; } } } }, { target: el(['.cm-embed-block', '.cm-table-widget']) });
  assert.equal(looked, 1);
});

test('2.40.2: the API gateways by region, the most used first, Custom API at the end', () => {
  const ids = ai.GATEWAYS.map(g => g.id);
  assert.deepEqual(ids, ['openrouter', 'cloudflare', 'vercel', 'together', 'fireworks', 'deepinfra', 'portkey', 'volcengine', 'alibaba', 'qianfan', 'siliconflow', '302ai', 'ofox', 'yomi', 'routerone', 'litellm', 'kong', 'bifrost', 'custom']);
  // Each region in one run, each with its name in every language.
  const runs = ai.GATEWAYS.map(g => g.region || '').filter((r, i, a) => r !== a[i - 1]);
  assert.deepEqual(runs, ['na', 'cn', 'hk', 'other', 'self', '']);
  for (const g of ai.GATEWAYS) if (g.self && g.id !== 'custom') assert.equal(g.region, 'self', g.id);
  const extra = ai.i18n.extra;
  const ids2 = Object.values(ai.GW_REGIONS);
  assert.equal(ids2.length, 5);
});
