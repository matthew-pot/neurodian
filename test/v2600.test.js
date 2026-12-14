// Tests for 2.60.0: the atlas of notes is offered once at the first start, always with a notice that the notes go
// out through AI. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

const opened = [];
class Stub { constructor() {} }
class Modal { constructor(app) { this.app = app; } open() { opened.push(this); } }
class TFile { constructor(p) { this.path = p; this.basename = p.split('/').pop().replace(/\.md$/, ''); this.extension = 'md'; this.stat = { mtime: 1 }; } }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub, MarkdownView: Stub, Component: Stub, MarkdownRenderChild: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const main = require('../main.js');
const at = main.atlasInternals;

let modalOpen = false;
global.document = { querySelector: s => (s === '.modal-container' && modalOpen ? {} : null) };
global.window = global.window || globalThis;

const plugin = (atlas = {}, files = ['Notes/a.md', 'Notes/b.md'], provider = 'local', lang = 'en') => {
  const saved = [];
  const p = {
    lang, s: { ai: { provider }, atlas: { ...atlas } }, ai: {}, saved,
    app: { vault: { getMarkdownFiles: () => files.map(f => new TFile(f)), getAbstractFileByPath: () => null, cachedRead: async () => 'Some text of a note, long enough to be read.' }, metadataCache: { getFileCache: () => null } },
    save: async () => { saved.push(JSON.stringify(p.s.atlas)); },
    register: () => {},
  };
  return p;
};

test('2.60.0 atlas: asked once at the first start, with the estimate and the notice', async () => {
  opened.length = 0;
  const p = plugin();
  await at.atFirstAsk(p);
  assert.equal(opened.length, 1);
  assert.ok(opened[0] instanceof at.AtAskModal);
  assert.equal(opened[0].first, true);
  assert.equal(opened[0].c.n, 2);
  // Marked as asked before the window opens: closing it, or quitting Obsidian, is an answer.
  assert.equal(p.s.atlas.asked, true);
  assert.equal(p.s.atlas.on, false);
  await at.atFirstAsk(p);
  assert.equal(opened.length, 1, 'never asked twice');
});

test('2.60.0 atlas: not asked when on, already asked, with no notes, or while another window is open', async () => {
  opened.length = 0;
  await at.atFirstAsk(plugin({ on: true }));
  await at.atFirstAsk(plugin({ asked: true }));
  const empty = plugin({}, []);
  await at.atFirstAsk(empty);
  assert.equal(opened.length, 0);
  // No notes yet: asked at a later start, when there are some.
  assert.notEqual(empty.s.atlas.asked, true);
  modalOpen = true;
  const busy = plugin();
  await at.atFirstAsk(busy);
  modalOpen = false;
  assert.equal(opened.length, 0);
  assert.notEqual(busy.s.atlas.asked, true);
});

test('2.60.0 atlas: not asked at the first start after installing, but at the next one', async () => {
  opened.length = 0;
  const p = plugin();
  p.firstStart = true;
  await at.atFirstAsk(p);
  assert.equal(opened.length, 0);
  assert.notEqual(p.s.atlas.asked, true);
  assert.equal(p.saved.length, 1, 'the settings are saved, so the next start is not the first');
  p.firstStart = false;
  await at.atFirstAsk(p);
  assert.equal(opened.length, 1);
});

test('2.60.0 atlas: Start turns it on and marks it asked', async () => {
  const p = plugin();
  const t = global.setTimeout;
  global.window.setTimeout = () => 0;
  try { await at.atBegin(p); } finally { global.window.setTimeout = t; }
  assert.equal(p.s.atlas.on, true);
  assert.equal(p.s.atlas.asked, true);
  assert.equal(p.s.atlas.paused, false);
});

test('2.60.0 atlas: the notice names the outside service the notes go to, through AI', () => {
  const names = { claude: 'Claude Code', codex: 'Codex', openrouter: 'OpenRouter' };
  for (const [prov, name] of Object.entries(names)) {
    const en = at.atSendText(plugin({}, [], prov, 'en'));
    assert.match(en, /goes through the AI set for AI actions \(.*\) to the outside services behind it \(the AI provider, and an API gateway/);
    assert.ok(en.includes(name), prov);
    const ja = at.atSendText(plugin({}, [], prov, 'ja'));
    assert.match(ja, /AIアクションに設定したAI（.*）を通して、その先の外部のサービス（AIの提供元や、設定していればAPIゲートウェイ）/);
    assert.ok(ja.includes(name), prov);
  }
  // A local LLM may still be on another computer or on the internet: the notice says so.
  assert.match(at.atSendText(plugin({}, [], 'local', 'en')), /through AI to the server of the local LLM.*on another computer or on the internet/);
  assert.match(at.atSendText(plugin({}, [], 'local', 'ja')), /AIを通して.*ローカルLLM.*インターネット上/);
});

test('2.60.0 atlas: every language has the notice, the question and the settings path', () => {
  const t = require('../tools/text/aiTextAtlas.json');
  const keys = ['atWhyHead', 'atWhy1', 'atWhy2', 'atWhy3', 'atSendSkip', 'atSend', 'atSendLocal', 'atSendCost', 'atAskLater', 'atAskNo', 'atOnDesc'];
  assert.equal(Object.keys(t).length, 15);
  for (const [lang, v] of Object.entries(t)) {
    for (const k of keys) assert.ok(typeof v[k] === 'string' && v[k].trim(), lang + ' ' + k);
    assert.ok(v.atSend.includes('{provider}'), lang);
    assert.ok(v.atAskLater.includes('Neurodian') && v.atAskLater.includes(v.atSettings), lang);
    assert.ok(!v.atAskLater.includes('{atlas}'), lang);
    assert.ok(v.atWhy3.includes(v.atFind), lang);
    // The folders AI cannot access are named as in the settings.
    assert.ok(!v.atSendSkip.includes('{blocked}'), lang);
  }
});
