// Tests for 2.28.0: Make a document… from an empty note, in a chosen language, and the research report;
// Translate… with mixed languages and its replace/keep choice; Make an image… with OpenRouter, always embedded.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  return load.call(this, request, parent, isMain);
};
const ai = require('../main.js').aiInternals;
const plugin = (ai_ = {}) => ({ s: { ai: { ...ai.aiDefaults, ...ai_ } }, lang: 'en', save() {}, ai: { jobs: new Map(), views: new Set(), procs: new Set(), notices: new Set() } });

// ---------- Translate ----------
test('Language by script: mostly Japanese or Korean only, not a word of it in another language', () => {
  assert.equal(ai.aiScriptLang('This is an English sentence with one 日本語 word.'), '');
  assert.equal(ai.aiScriptLang('Read the chapter 「はじめに」 before the meeting, then write a summary of it.'), '');
  assert.equal(ai.aiScriptLang('これは日本語の文で、English も少し混じっている。'), 'ja');
  assert.equal(ai.aiScriptLang('한국어 문장입니다. 오늘은 날씨가 좋습니다.'), 'ko');
  assert.equal(ai.aiScriptLang('中文句子没有假名。'), '');
  assert.equal(ai.aiScriptLang('Code `関数()` and https://example.com/日本 and [[ノート]] are left out.'), '');
  assert.equal(ai.aiScriptLang(''), '');
});

test('Translate: the prompt asks to translate every part in another language', () => {
  const a = ai.aiAction('ai-translate');
  const { system } = a.buildPrompt('Hello 世界', { plugin: plugin() }, { lang: 'ja', enc: 'none', from: '', pairs: false });
  assert.match(system, /may mix languages: translate every part that is not written in the target language/);
  assert.match(system, /never leave the material untranslated/);
});

test('Translate: replaced, the translation as it is; kept, in a quote below', async () => {
  const a = ai.aiAction('ai-translate'), p = plugin();
  const base = { plugin: p, input: 'Hello', option: { lang: 'ja', enc: 'none', from: 'en', pairs: false } };
  const r = await a.finalize({ text: 'こんにちは\n' }, { ...base, mode: 'replace' });
  assert.equal(r.kind, 'write'); assert.equal(r.markdown, 'こんにちは');
  const k = await a.finalize({ text: 'こんにちは' }, { ...base, mode: 'append' });
  assert.match(k.markdown, /^> \[!quote\]/);
  assert.equal(ai.aiOptMode({ mode: 'replace' }), 'replace');
  assert.equal(ai.aiOptMode({ mode: 'append' }), 'append');
  assert.equal(ai.aiOptMode({ mode: 'all' }), '');
  assert.equal(ai.aiOptMode('ja'), '');
  assert.equal(ai.aiDefaults.trReplace, true);
});

test('Language list: the first item can be named (Automatic for a document)', () => {
  const p = plugin({ langPinned: [], langRecent: [] });
  const items = ai.aiLangItems(p, '', 'Automatic (language of the note)');
  assert.equal(items[0].type, 'detect'); assert.equal(items[0].text, 'Automatic (language of the note)');
});

// ---------- Make a document… ----------
test('Document kinds: Research report is the first of the general formats; Report stays', () => {
  assert.ok(ai.AI_DOC_KINDS.includes('research-report') && ai.AI_DOC_KINDS.includes('report'));
  const general = ai.AI_DOC_TYPES.filter(t => t.cat === 'format').map(t => t.id);
  assert.equal(general[0], 'research-report');
  assert.match(ai.aiDocSystem('research-report', false), /research report: a summary of the findings first/);
  assert.ok(ai.aiAction('ai-document').emptyOk);
});

test('Document: the language chosen, and an empty note written from its title', () => {
  assert.match(ai.aiDocSystem('report', false, undefined, '', { outLang: 'French (France)' }), /Write the whole document in French \(France\), whatever language/);
  assert.doesNotMatch(ai.aiDocSystem('report', false, undefined, '', { outLang: 'French (France)' }), /same language as the material/);
  assert.match(ai.aiDocSystem('report', false, undefined, '', { fromTopic: true }), /The note is empty: the material gives only the topic/);
  assert.equal(ai.aiDocTopic({ basename: 'Kyoto trip' }), 'Kyoto trip');
  assert.equal(ai.aiDocTopic({ basename: 'Untitled 3' }), '');
  assert.equal(ai.aiDocTopic({ basename: '無題のファイル' }), '');
});

test('Document from an empty note: written into the note, with the title as the topic', async () => {
  const calls = [];
  const ctx = { plugin: plugin(), file: { basename: 'Kyoto trip', path: 'Kyoto trip.md' }, from: 0, phase() {}, settings: {},
    callCli: async req => { calls.push(req); return { text: '# Kyoto trip\n\nBody\n' }; } };
  const r = await ai.aiDocExecute('', ctx, { kind: 'report', here: true, request: '', lang: 'fr' });
  assert.equal(r.kind, 'write'); assert.equal(r.markdown, '# Kyoto trip\n\nBody');
  assert.match(calls[0].stdin, /Topic \(the title of the note\): Kyoto trip/);
  assert.match(calls[0].system, /The note is empty/);
  assert.match(calls[0].system, /Write the whole document in French/);
  // No title and no instructions: nothing to write about.
  const none = await ai.aiDocExecute('', { ...ctx, file: { basename: 'Untitled', path: 'Untitled.md' } }, { kind: 'report', here: true, request: '' });
  assert.equal(none.kind, 'fail');
  // A note with text still makes a new note.
  const made = await ai.aiDocExecute('Some text', ctx, { kind: 'report', request: '', folder: '', name: 'X' });
  assert.equal(typeof made.create, 'function');
});

// ---------- Make an image… with OpenRouter ----------
test('Make an image with OpenRouter: the model writes what to draw, the Image API makes it, the note gets the embed', async () => {
  const p = plugin({ miRouterModel: '' });
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
  const saved = [], sent = [];
  p.app = {
    secretStorage: null,
    vault: { getConfig: () => false, createBinary: async (where, data) => { saved.push({ where, data }); return { path: where, basename: 'Torii' }; } },
    fileManager: {
      getAvailablePathForAttachment: async name => 'att/' + name,
      generateMarkdownLink: (f, src, sub, alias) => '[[' + f.path + (alias ? '|' + alias : '') + ']]',
    },
  };
  const oldFetch = globalThis.fetch, oldKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'test-key';
  globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body), auth: init.headers.Authorization }); return { ok: true, status: 200, json: async () => ({ data: [{ b64_json: png.toString('base64'), media_type: 'image/png' }] }) }; };
  try {
    const ctx = { plugin: p, file: { path: 'Note.md' }, signal: new AbortController().signal, phase() {},
      callCli: async () => ({ prompt: 'A red torii gate in snow', aspect: '16:9', alt: '雪の中の赤い鳥居', title: 'Torii' }) };
    const r = await ai.aiMiRouterRun('京都の鳥居', ctx, '', 'm');
    assert.equal(r.kind, 'write');
    assert.equal(r.markdown, '![[att/Torii.png|480]]');
    assert.equal(sent[0].url, 'https://openrouter.ai/api/v1/images');
    assert.equal(sent[0].body.model, 'google/gemini-3.1-flash-lite-image');
    assert.equal(sent[0].body.prompt, 'A red torii gate in snow');
    assert.equal(sent[0].body.aspect_ratio, '16:9');
    assert.equal(sent[0].auth, 'Bearer test-key');
    assert.deepEqual(Buffer.from(saved[0].data), png);
    // Another image model set in the window.
    p.s.ai.miRouterModel = 'openai/gpt-image-2';
    await ai.aiMiRouterRun('京都の鳥居', ctx, '', 'm');
    assert.equal(sent[1].body.model, 'openai/gpt-image-2');
    // No image in the answer.
    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ data: [] }) });
    assert.equal((await ai.aiMiRouterRun('x', ctx, '', 'm')).kind, 'fail');
    // An error of OpenRouter is shown as such.
    globalThis.fetch = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'model does not support image output' } }) });
    await assert.rejects(ai.aiMiRouterRun('x', ctx, '', 'm'), e => e.kind === 'cliError' && /image output/.test(e.detail));
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.OPENROUTER_API_KEY; else process.env.OPENROUTER_API_KEY = oldKey;
  }
});

test('Make an image: always embedded, also when its text cannot be found any more', async () => {
  assert.ok(ai.aiAction('ai-make-image').mustEmbed);
  const file = { path: 'Note.md' };
  let data = 'Intro\n\nThe text was here, edited.\n\nLast paragraph.\n';
  const p = plugin();
  p.app = { vault: { getAbstractFileByPath: x => (x === file.path ? file : null), process: async (f, fn) => { data = fn(data); } } };
  const job = { id: 'j', file, view: null, from: 7, to: 34, text: 'The text was here.' };
  assert.equal(await ai.aiWriteNear(p, job, '![[img.png]]'), true);
  assert.equal(data, 'Intro\n\nThe text was here, edited.\n\n![[img.png]]\n\nLast paragraph.\n');
  // The note is gone: nothing to embed into.
  assert.equal(await ai.aiWriteNear(p, { ...job, file: { path: 'Gone.md' } }, 'x'), false);
});
