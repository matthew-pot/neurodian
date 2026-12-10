'use strict';
// 2.21.0: Make a web page and embed it.
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');

class Stub { constructor() {} }
const notices = [];
class Notice { constructor(m) { notices.push(m); } hide() { this.hidden = true; } }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const FAKE = path.join(__dirname, 'fake-claude.js');

test('the AI menu: Embed a link, Embed content, then 🪟 Make a web page and embed it (2.26.0)', () => {
  const d = ai.AI_MENU_DEFAULT, i = d.indexOf('ai-embed');
  assert.deepEqual(d.slice(i - 1, i + 2), ['ai-link-card', 'ai-embed', 'ai-page']);
  assert.equal(ai.AI_MENU_EMOJI['ai-page'], '🪟');
  assert.equal(ai.aiT({ lang: 'ja' }, 'webPage'), 'Webアプリを作って埋め込む');
  assert.doesNotMatch(ai.aiT({ lang: 'en' }, 'webPage'), /…$/);
});

test('the page keeps no external script, frame, base or policy of its own', () => {
  const h = ai.aiPageClean('```html\n<!DOCTYPE html><html><head><script src="https://cdn.x/a.js"></script><link rel="stylesheet" href="https://x/a.css"><base href="https://x/"><meta http-equiv="refresh" content="0;url=https://x"></head><body><iframe src="https://x"></iframe><p>ok</p><script>let a=1</script></body></html>\n```');
  assert.doesNotMatch(h, /cdn\.x|a\.css|<base|refresh|<iframe/);
  assert.match(h, /<p>ok<\/p>/); assert.match(h, /let a=1/);
  assert.match(ai.aiPageClean('<p>bare</p>'), /<body>\n<p>bare<\/p>/);
});

test('saved page: meta read back, date and sources added; the frame has no same origin and a policy with no network', () => {
  const P = { lang: 'ja', s: { ai: {} } };
  const doc = ai.aiPageDoc(P, { title: 'K-chart', asOf: '2026-12-08', html: '<html><head></head><body><h1>x</h1></body></html>', sources: [{ title: 'Spotify', url: 'https://charts.spotify.com/' }, { title: 'bad', url: 'javascript:alert(1)' }] }, {});
  assert.equal(ai.aiPageMeta(doc).title, 'K-chart');
  assert.equal(ai.aiPageMeta(doc).asOf, '2026-12-08');
  assert.match(doc, /データ時点：2026-12-08/); assert.match(doc, /charts\.spotify\.com/); assert.doesNotMatch(doc, /javascript:/);
  const on = ai.aiPageSrcdoc({ s: { ai: {} } }, doc, null), off = ai.aiPageSrcdoc({ s: { ai: { pageImages: false } } }, doc, null);
  assert.match(on, /default-src 'none'/); assert.match(on, /img-src data: blob: https:/);
  assert.match(off, /img-src data: blob:;/);
  assert.ok(on.indexOf('Content-Security-Policy') < on.indexOf('<h1>'), 'the policy comes first');
  assert.match(on, /postMessage\(\{ndPage:1/);
});

test('the block: file and request, made again from', () => {
  const t = ai.aiPageBlockText('Attachments/K chart.html', { request: 'Spotify `Korea`\nweekly', source: 'both', look: 'chart' });
  const b = ai.aiPageBlock(t.split('\n').slice(1, -1).join('\n'));
  assert.deepEqual(b, { file: 'Attachments/K chart.html', request: "Spotify 'Korea' weekly", source: 'both', look: 'chart', app: false });
  const ab = ai.aiPageBlock(ai.aiPageBlockText('A/b.html', { request: 'budget', source: 'web', look: 'auto', app: true }).split('\n').slice(1, -1).join('\n'));
  assert.equal(ab.app, true);
  assert.equal(ai.aiPageBlock('look: weird').look, 'auto');
  assert.equal(ai.aiPageMaterial('---\na: 1\n---\nBody\n```neurodian-page\nfile: x\n```\nMore'), 'Body\n\nMore');
});

test('Make: the AI is asked for a self-contained page, with web search unless the note is the only source', async () => {
  const P = { lang: 'en', s: { ai: {} } };
  const calls = [];
  const callCli = async req => { calls.push(req); return { title: 'T', asOf: '2026-12-01', html: '<html><head></head><body>hi</body></html>', sources: [] }; };
  const r = await ai.aiPageMake(P, { request: 'K-pop chart', source: 'web', look: 'auto', material: '' }, callCli);
  assert.equal(r.title, 'T'); assert.match(r.doc, /hi/);
  assert.equal(calls[0].tools, 'websearch');
  assert.match(calls[0].system, /no fetch, XMLHttpRequest or other network requests/);
  assert.match(calls[0].system, /may be shown with <img src="https:/);
  await ai.aiPageMake({ lang: 'en', s: { ai: { pageImages: false } } }, { request: 'x', source: 'note', look: 'table', material: 'data' }, callCli);
  assert.equal(calls[1].tools, 'none'); assert.match(calls[1].system, /No images from the web/); assert.match(calls[1].stdin, /data/);
  const big = await ai.aiPageMake(P, { request: 'x', source: 'web', look: 'auto' }, async () => ({ title: 'x', html: '<body>' + 'a'.repeat(1100000) + '</body>', sources: [] }));
  assert.ok(big.fail);
});

test('Proofread: Automatic (judged from the text) is the default type; once, the old default becomes it', () => {
  let p = { lang: 'ja', s: { ai: {} }, save() {} };
  assert.equal(ai.aiPfGenre(p).id, 'auto');
  assert.equal(ai.aiT(p, 'pfg_auto'), 'おまかせ（自動判定）');
  p = { lang: 'en', s: { ai: { proofGenre: 'general' } }, save() {} };
  assert.equal(ai.aiPfGenre(p).id, 'auto');
  p.s.ai.proofGenre = 'general';
  assert.equal(ai.aiPfGenre(p).id, 'general', 'chosen again afterwards: kept');
  p = { lang: 'en', s: { ai: { proofGenre: 'legal' } }, save() {} };
  assert.equal(ai.aiPfGenre(p).id, 'legal');
  const sys = ai.aiPfPrompt('typos', 'x', { plugin: { lang: 'en', s: { ai: { proofGenre: 'auto', proofAutoDefault: true } } } }, { genre: 'auto' }).system;
  assert.match(sys, /a type you judge from the text itself/);
});

test('the app: ndStore in its frame, its own data file only', async () => {
  assert.equal(ai.aiPageDataPath('A/Budget.html'), 'A/Budget.data.json');
  assert.equal(ai.aiPageDataPath('secret.md'), '', 'only for a page file');
  const app = ai.aiPageSrcdoc({ s: { ai: {} } }, '<html><head></head><body></body></html>', null, true);
  const page = ai.aiPageSrcdoc({ s: { ai: {} } }, '<html><head></head><body></body></html>', null, false);
  assert.match(app, /window\.ndStore=/); assert.doesNotMatch(page, /ndStore/);
  assert.ok(app.indexOf('Content-Security-Policy') < app.indexOf('ndStore'), 'the policy first');
  const files = new Map(), vault = { adapter: { exists: async p => files.has(p), read: async p => files.get(p) }, getAbstractFileByPath: p => files.has(p) ? Object.assign(Object.create(require('obsidian').TFile?.prototype || Object.prototype), { path: p }) : null, create: async (p, t) => files.set(p, t), modify: async (f, t) => files.set(f.path, t) };
  const P = { app: { vault }, s: { ai: {}, blocked: ['Private'] } };
  await ai.aiPageSaveData(P, 'A/Budget.html', { version: 1, items: [1] });
  assert.deepEqual(await ai.aiPageLoadData(P, 'A/Budget.html'), { version: 1, items: [1] });
  await assert.rejects(ai.aiPageSaveData(P, 'Private/x.html', {}), /blocked/);
  await assert.rejects(ai.aiPageSaveData(P, 'A/Budget.html', { big: 'a'.repeat(1100000) }), /too large/);
  const calls = [];
  await ai.aiPageMake({ lang: 'en', s: { ai: {} } }, { request: 'budget', source: 'note', look: 'auto', app: true, data: { version: 1 } }, async r => { calls.push(r); return { title: 't', html: '<body>x</body>', sources: [] }; });
  assert.match(calls[0].system, /window\.ndStore/); assert.match(calls[0].system, /keep reading data saved in the format of <current-data>/);
  assert.match(calls[0].stdin, /<current-data>\n\{"version":1\}/);
});

test('an empty note: Make a web app can be chosen; other actions on the note cannot', () => {
  const ed = { listSelections: () => [{ anchor: 0, head: 0 }], getValue: () => '', posToOffset: () => 0 };
  assert.deepEqual(ai.aiNoteTarget(ed, true), { ok: true, from: 0, to: 0, text: '', input: '' });
  assert.equal(ai.aiNoteTarget(ed).ok, false);
});
