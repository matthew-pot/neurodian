// Tests for 2.31.0: Summarize text or PDF, and Summarize video or audio apart from it.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

const notices = [];
class Stub { constructor() {} }
class Notice { constructor(m) { notices.push(String(m)); } hide() {} }
// The window to choose a file (where the test stops a transcript from going on).
class Pick { constructor() {} setPlaceholder() {} open() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Pick, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  return load.call(this, request, parent, isMain);
};
const Plugin = require('../main.js');
const ai = Plugin.aiInternals, J = Plugin.revjInternals;
const LANGS = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];

class FakeMenu {
  constructor() { this.items = []; }
  addSeparator() { this.items.push('|'); return this; }
  addItem(cb) {
    const it = { title: '', disabled: false, sub: null };
    const api = {
      setTitle: t => { it.title = t; return api; }, setIcon: i => { it.icon = i; return api; },
      setDisabled: d => { it.disabled = !!d; return api; }, setChecked: () => api, setIsLabel: () => api,
      onClick: f => { it.click = f; return api; }, setSubmenu: () => (it.sub = new FakeMenu()),
    };
    cb(api); this.items.push(it); return this;
  }
  find(t) { return this.items.find(x => x !== '|' && x.title.endsWith(t)); }
}
// An editor showing one line, the cursor on it.
const lineEditor = text => ({ getValue: () => text, listSelections: () => [{ anchor: { line: 0, ch: 1 }, head: { line: 0, ch: 1 } }], getCursor: () => ({ line: 0, ch: 1 }), posToOffset: p => p.ch, offsetToPos: o => ({ line: 0, ch: o }) });
// A plugin whose links lead to a file with that extension.
const plug = (ext, more = {}) => ({
  lang: 'ja', t: k => k, s: { ai: { ...ai.aiDefaults, ...more } }, save() {},
  app: { metadataCache: { getFirstLinkpathDest: () => ext ? { extension: ext, path: 'a.' + ext, basename: 'a' } : null, resolvedLinks: {} },
    vault: { cachedRead: async () => '', getFiles: () => [], getMarkdownFiles: () => [], getAbstractFileByPath: () => null } },
});
const info = { file: { path: 'n.md', basename: 'n' } };

test('Summarize video or audio: an action of its own, with ✂️, after Summarize text or PDF', () => {
  const a = ai.aiAction('ai-summarize-media');
  assert.ok(a && a.sumMenu && a.mediaOnly && !a.noCommand && !a.routable);
  assert.equal(a.applyMode, 'append');
  assert.equal(ai.AI_MENU_EMOJI['ai-summarize-media'], '✂️');
  assert.equal(ai.AI_MENU_EMOJI['ai-summarize'], '📝');
  const d = ai.AI_MENU_DEFAULT;
  assert.equal(d[d.indexOf('ai-summarize') + 1], 'ai-summarize-media');
  // Not suggested by Let AI improve the note: it needs the line of an embed.
  assert.ok(ai.IM_SKIP.has('ai-summarize-media') && !ai.IM_SKIP.has('ai-summarize'));
  // Its summary is the same as Summarize text or PDF's.
  const o = { unit: 'chars', n: 200 };
  assert.deepEqual(a.buildPrompt('本文', {}, o), ai.aiAction('ai-summarize').buildPrompt('本文', {}, o));
});

test('Names in the 15 languages: a document, and video or audio; no "…"', () => {
  assert.equal(ai.aiT({ lang: 'ja' }, 'summarize'), '文章・PDFを要約する');
  assert.equal(ai.aiT({ lang: 'ja' }, 'sumMedia'), '動画・音声を要約する');
  assert.equal(ai.aiT({ lang: 'en' }, 'summarize'), 'Summarize text or PDF');
  assert.equal(ai.aiT({ lang: 'en' }, 'sumMedia'), 'Summarize video or audio');
  for (const lang of LANGS) {
    const s = ai.aiT({ lang }, 'summarize'), m = ai.aiT({ lang }, 'sumMedia'), n = ai.aiT({ lang }, 'sumMediaNone');
    for (const [k, v] of [['summarize', s], ['sumMedia', m], ['sumMediaNone', n]]) assert.ok(v && v !== k, lang + ' ' + k);
    assert.notEqual(s, m, lang);
    assert.doesNotMatch(m, /…$/, lang); assert.doesNotMatch(s, /…$/, lang);
    assert.ok(Object.prototype.hasOwnProperty.call(ai.aiText[lang], 'sumMedia'), lang);
  }
});

test('The menu of an embed: Summarize video or audio on audio and video, Summarize text or PDF on the others', () => {
  for (const k of ['audio', 'video', 'web']) {
    assert.ok(J.ND_EMBED_MENU[k].includes('ai-summarize-media'), k);
    assert.ok(!J.ND_EMBED_MENU[k].includes('ai-summarize'), k);
    assert.ok(J.ND_EMBED_MENU[k].includes('ai-transcribe'), k);
  }
  for (const k of ['note', 'pdf', 'image']) {
    assert.ok(J.ND_EMBED_MENU[k].includes('ai-summarize'), k);
    assert.ok(!J.ND_EMBED_MENU[k].includes('ai-summarize-media'), k);
  }
  assert.deepEqual(ai.ND_MEDIA_KINDS, ['audio', 'video', 'web']);
});

test('Where it works: a line that is an embedded audio, video or video of a site', () => {
  assert.equal(ai.ndMediaTarget(plug('mp4'), lineEditor('![[a.mp4]]'), info, null), true);
  assert.equal(ai.ndMediaTarget(plug('m4a'), lineEditor('![[a.m4a]]'), info, null), true);
  assert.equal(ai.ndMediaTarget(plug('pdf'), lineEditor('![[a.pdf]]'), info, null), false);
  assert.equal(ai.ndMediaTarget(plug('png'), lineEditor('![[a.png]]'), info, null), false);
  assert.equal(ai.ndMediaTarget(plug(null), lineEditor('some text'), info, null), false);
  assert.equal(ai.ndMediaTarget(plug('mp4'), lineEditor('![[a.mp4]]'), null, null), false);
  // A target already read from an embed (a transcript of a video of a site).
  assert.equal(ai.ndMediaTarget(plug(null), lineEditor('x'), info, { embed: { kind: 'web' } }), true);
  assert.equal(ai.ndMediaTarget(plug(null), lineEditor('x'), info, { embed: { kind: 'pdf' } }), false);
});

test('The editor menu: Summarize video or audio is off away from such an embed, with its lengths on one', () => {
  const tg = { ok: true, from: 0, to: 9, text: 'some text', input: 'some text' };
  const m = new FakeMenu();
  ai.aiMenuActions(plug(null, { menuAdapt: false }), m, lineEditor('some text'), info, tg, '');
  assert.equal(m.find('動画・音声を要約する').disabled, true);
  assert.equal(m.find('文章・PDFを要約する').disabled, false);
  assert.match(m.find('動画・音声を要約する').title, /^✂️ /);
  // Right-clicked on an embedded video: only the actions on it; Summarize video or audio with its lengths.
  const line = '![[a.mp4]]', at = { ok: true, from: 0, to: line.length, text: line, input: line, atEmbed: true };
  const e = new FakeMenu();
  ai.aiMenuActions(plug('mp4'), e, lineEditor(line), info, at, '', new Set(J.ND_EMBED_MENU.video));
  const item = e.find('動画・音声を要約する');
  assert.ok(item && !item.disabled && item.sub);
  assert.ok(!e.find('文章・PDFを要約する'));
  // The lengths are counted in the unit of the note (here Japanese: characters).
  const j = new FakeMenu();
  ai.aiMenuActions(plug('mp4'), j, lineEditor('京都旅行の記録\n' + line), info, { ...at, from: 8, to: 8 + line.length }, '', new Set(J.ND_EMBED_MENU.video));
  assert.ok(j.find('動画・音声を要約する').sub.items.some(x => x !== '|' && /字/.test(x.title)));
});

test('Anywhere else it says where it works; Summarize text or PDF on a video does what it does', async () => {
  notices.length = 0;
  ai.aiStart(plug(null), ai.aiAction('ai-summarize-media'), lineEditor('some text'), info);
  assert.deepEqual(notices, ['ノートに埋め込んだ動画・音声の行で使ってください。']);
  // On a PDF too.
  notices.length = 0;
  assert.equal(ai.ndEmbedStart(plug('pdf'), ai.aiAction('ai-summarize-media'), lineEditor('![[a.pdf]]'), info), false);
  ai.aiStart(plug('pdf'), ai.aiAction('ai-summarize-media'), lineEditor('![[a.pdf]]'), info);
  assert.deepEqual(notices, ['ノートに埋め込んだ動画・音声の行で使ってください。']);
  // On a video, both are taken by the video and named as Summarize video or audio (the transcript is made first).
  for (const id of ['ai-summarize', 'ai-summarize-media']) {
    notices.length = 0;
    const p = plug('mp4');
    // Once it has said what it does, the embed is gone: the transcript stops there (at the window to choose a file).
    const dest = p.app.metadataCache.getFirstLinkpathDest;
    p.app.metadataCache.getFirstLinkpathDest = (...x) => notices.length ? null : dest(...x);
    assert.equal(ai.ndEmbedStart(p, ai.aiAction(id), lineEditor('![[a.mp4]]'), info), true, id);
    await new Promise(r => setTimeout(r, 20));
    assert.ok(notices.some(n => n.includes('動画・音声を要約する')), id + ': ' + notices.join(' / '));
  }
});
