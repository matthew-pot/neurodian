// Tests for 2.74.0: suggested links added automatically, and no notice when none is left. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

const notices = [];
class Stub { constructor() {} }
class TFile { constructor(p) { this.path = p; this.basename = p.replace(/\.md$/, ''); this.extension = 'md'; this.stat = { mtime: 1 }; } }
class Notice { constructor(m) { notices.push(m); } hide() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {}, TFile, Notice }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const at = require('../main.js').atlasInternals;
const node = () => ({ textContent: '', appendChild(x) { return x; } });
globalThis.window = globalThis.window || { setTimeout };
globalThis.activeDocument = { createDocumentFragment: node, createElement: node };

function setup(notes, atlas = {}) {
  notices.length = 0;
  const data = { ...notes }, files = Object.fromEntries(Object.keys(notes).map(k => [k, new TFile(k)])), front = {};
  const p = {
    s: { lang: 'en', memory: { hour: 0 }, atlas: { on: true, record: true, nightly: true, ...atlas } }, save: async () => {},
    app: {
      vault: { adapter: {}, getMarkdownFiles: () => Object.values(files), getAbstractFileByPath: x => files[x] || null, process: async (f, fn) => { if (data[f.path] === null) throw new Error('locked'); data[f.path] = fn(data[f.path]); } },
      metadataCache: { resolvedLinks: {}, getFileCache: f => ({ frontmatter: front[f.path] }) },
      fileManager: { generateMarkdownLink: t => '[[' + t.basename + ']]' },
    },
  };
  const A = at.atModel(p);
  A.loaded = true; A.state = at.atEmptyState();
  for (const k of Object.keys(notes)) A.cards.set(k, { path: k, title: k, aliases: [], tags: [], summary: k, entities: [], dates: [], claims: [], hash: k, mtime: 1 });
  return { p, A, data, files, front, links: p.app.metadataCache.resolvedLinks };
}
const pair = (a, b) => ({ k: at.atKey(a, b), from: a, to: b, d: 0.5 });
const learn = (A, a, b) => { A.state.learn[at.atKey(a, b)] = { d: 0.6, ab: 3, ba: 0 }; };

test('2.74.0: suggestions of no more use are not counted', () => {
  const names = ['A.md', 'B.md', 'C.md', 'D.md', 'E.md', 'F.md'];
  const { p, A, files, front, links } = setup(Object.fromEntries(names.map(n => [n, n])));
  at.atS(p).pending = { list: [pair('A.md', 'B.md'), pair('A.md', 'C.md'), pair('A.md', 'D.md'), pair('E.md', 'F.md'), pair('F.md', 'A.md')] };
  assert.equal(at.atLinkList(p).length, 5);
  links['C.md'] = { 'A.md': 1 };               // linked since, the other way
  delete files['D.md'];                        // gone
  front['E.md'] = { 'excalidraw-plugin': 'parsed' };
  A.state.no[at.atKey('F.md', 'A.md')] = true; // discarded
  assert.deepEqual(at.atLinkList(p).map(x => x.to), ['B.md']);
});

test('2.74.0: no notice at night when nothing is left to review, one when something is', async () => {
  const { p, links } = setup({ 'A.md': 'a', 'B.md': 'b' }, { pending: { list: [pair('A.md', 'B.md')] } });
  links['A.md'] = { 'B.md': 1 };
  await at.atNightly(p);
  assert.equal(notices.length, 0);
  assert.equal(p.s.atlas.pending, null);
  const q = setup({ 'A.md': 'a', 'B.md': 'b' });
  learn(q.A, 'A.md', 'B.md');
  await at.atNightly(q.p);
  assert.equal(notices.length, 1);
  assert.equal(q.data['A.md'], 'a', 'nothing written without being asked');
});

test('2.74.0: when automatic, links are written at night without a notice, and one taken out does not come back', async () => {
  const { p, A, data } = setup({ 'A.md': 'a\n', 'B.md': 'b' }, { autoLink: true });
  learn(A, 'A.md', 'B.md');
  await at.atNightly(p);
  assert.equal(data['A.md'], 'a\n\n[[B]]\n');
  assert.equal(notices.length, 0);
  assert.equal(p.s.atlas.pending, null);
  data['A.md'] = 'a\n';
  learn(A, 'A.md', 'B.md');
  await at.atNightly(p);
  assert.equal(data['A.md'], 'a\n');
});

test('2.74.0: the button writes those suggested now and turns it on; what fails stays suggested', async () => {
  const { p, data } = setup({ 'A.md': 'a', 'B.md': 'b', 'C.md': null }, { pending: { list: [pair('A.md', 'B.md'), pair('C.md', 'B.md')] } });
  assert.equal(at.atS(p).autoLink, false, 'off by default');
  await at.atLinkAutoOn(p);
  assert.equal(p.s.atlas.autoLink, true);
  assert.equal(data['A.md'], 'a\n\n[[B]]\n');
  assert.deepEqual(p.s.atlas.pending.list.map(x => x.from), ['C.md']);
  assert.match(notices[0], /^1 links added\. From now on/);
  assert.match(notices[1], /locked/);
});

test('2.74.0: the texts are in every language', () => {
  const t = require('../tools/text/aiTextAtlas.json');
  for (const [lang, x] of Object.entries(t)) for (const k of ['atLinkAuto', 'atLinkAutoDesc', 'atLinkAutoOn']) assert.ok(x[k], lang + ' ' + k);
});
