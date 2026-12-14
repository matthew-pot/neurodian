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

const closeIt = m => { m.contentEl = { empty() {} }; m.onClose(); };

test('2.61.0 atlas: offered once the chat has been used, with the estimate and the notice', async () => {
  opened.length = 0;
  const p = plugin({ chats: at.AT_ASK_CHATS });
  await at.atFirstAsk(p);
  assert.equal(opened.length, 1);
  assert.ok(opened[0] instanceof at.AtAskModal);
  assert.equal(opened[0].first, true);
  assert.equal(opened[0].c.n, 2);
  // Counted before the window opens: quitting Obsidian with it open still counts.
  assert.equal(p.s.atlas.shown, 1);
  assert.equal(p.s.atlas.on, false);
  await at.atFirstAsk(p);
  assert.equal(opened.length, 1, 'not twice in one start');
});

test('2.61.0 atlas: the messages of the chat are counted until it is offered', async () => {
  const p = plugin();
  for (let i = 0; i < 5; i++) await at.atBeforeSend(p, {}, { prompt: '' }, 'A question', null);
  await at.atBeforeSend(p, {}, { prompt: '' }, '/help', null);
  assert.equal(p.s.atlas.chats, at.AT_ASK_CHATS, 'counted up to the threshold, slash commands not');
  opened.length = 0;
  const few = plugin({ chats: at.AT_ASK_CHATS - 1 });
  await at.atFirstAsk(few);
  assert.equal(opened.length, 0, 'not before the chat has been used');
});

test('2.61.0 atlas: Decline is the answer; closed, it is offered again a day later, twice at most', async () => {
  opened.length = 0;
  const p = plugin({ chats: at.AT_ASK_CHATS });
  await at.atFirstAsk(p);
  closeIt(opened[0]);
  assert.notEqual(p.s.atlas.asked, true);
  assert.ok(p.s.atlas.later > 0);
  const t = p.s.atlas.later;
  assert.equal(at.atAskDue({ ...p, _atAsked: false }, t + 3600e3), false, 'not within a day');
  assert.equal(at.atAskDue({ ...p, _atAsked: false }, t + 25 * 3600e3), true, 'a day later');
  // The next start, a day later.
  p._atAsked = false; p.s.atlas.later = 1;
  await at.atFirstAsk(p);
  assert.equal(opened.length, 2);
  assert.equal(p.s.atlas.shown, at.AT_ASK_MAX);
  closeIt(opened[1]);
  assert.equal(p.s.atlas.asked, true, 'closed the second time: not offered again');
  // Answered (Decline or Start): closing does not ask for later.
  const q = plugin({ chats: at.AT_ASK_CHATS });
  await at.atFirstAsk(q);
  const m = opened[2]; m.answered = true; q.s.atlas.asked = true;
  closeIt(m);
  assert.equal(q.s.atlas.later, 0);
});

test('2.60.0 atlas: not asked when on, already asked, with no notes, or while another window is open', async () => {
  opened.length = 0;
  await at.atFirstAsk(plugin({ on: true, chats: 9 }));
  await at.atFirstAsk(plugin({ asked: true, chats: 9 }));
  const empty = plugin({ chats: 9 }, []);
  await at.atFirstAsk(empty);
  assert.equal(opened.length, 0);
  // No notes yet: asked at a later start, when there are some.
  assert.ok(!empty.s.atlas.shown);
  modalOpen = true;
  const busy = plugin({ chats: 9 });
  await at.atFirstAsk(busy);
  modalOpen = false;
  assert.equal(opened.length, 0);
  assert.ok(!busy.s.atlas.shown);
});

test('2.60.0 atlas: not asked at the first start after installing, but at the next one', async () => {
  opened.length = 0;
  const p = plugin({ chats: 9 });
  p.firstStart = true;
  await at.atFirstAsk(p);
  assert.equal(opened.length, 0);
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
  const keys = ['atAskRecord', 'atWhyHead', 'atWhy1', 'atWhy2', 'atWhy3', 'atSendSkip', 'atSend', 'atSendLocal', 'atSendCost', 'atAskLater', 'atAskNo', 'atOnDesc'];
  assert.equal(Object.keys(t).length, 15);
  for (const [lang, v] of Object.entries(t)) {
    for (const k of keys) assert.ok(typeof v[k] === 'string' && v[k].trim(), lang + ' ' + k);
    assert.ok(v.atSend.includes('{provider}'), lang);
    assert.ok(v.atAskLater.includes('Neurodian') && v.atAskLater.includes(v.atSettings), lang);
    assert.ok(!v.atAskLater.includes('{atlas}'), lang);
    assert.ok(v.atWhy3.includes(v.atFind), lang);
    assert.ok(v.atAskRecord.includes(v.atRecord), lang);
    // The folders AI cannot access are named as in the settings.
    assert.ok(!v.atSendSkip.includes('{blocked}'), lang);
  }
});
