// Tests for Write by voice and Instruct by voice (2.20.0). Run: node --test test/*.test.js
'use strict';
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

test('vcJoin: a space only between words of languages written with spaces', () => {
  assert.equal(ai.vcJoin('Hello', 'world'), ' world');
  assert.equal(ai.vcJoin('Hello ', 'world'), 'world');
  assert.equal(ai.vcJoin('', 'world'), 'world');
  assert.equal(ai.vcJoin('Hello', '.'), '.');
  assert.equal(ai.vcJoin('今日は', '晴れです'), '晴れです');
  assert.equal(ai.vcJoin('メモ', 'OK'), 'OK');
});

test('the AI menu: Write by voice 🎙️ and Instruct by voice 📢 right after Run selected instruction', () => {
  const d = ai.AI_MENU_DEFAULT, i = d.indexOf('ai-run-instruction');
  assert.deepEqual(d.slice(i + 1, i + 3), ['ai-voice-write', 'ai-voice']);
  assert.equal(ai.AI_MENU_EMOJI['ai-voice-write'], '🎙️');
  assert.equal(ai.AI_MENU_EMOJI['ai-voice'], '📢');
  const w = ai.aiAction('ai-voice-write'), v = ai.aiAction('ai-voice');
  assert.equal(w.voiceMenu, 'write'); assert.equal(v.voiceMenu, 'instruct');
  assert.ok(v.route, 'the instruction is routed like Run selected instruction');
  for (const k of ['vcWrite', 'vcInstruct']) for (const lang of ['en', 'ja']) assert.doesNotMatch(ai.aiT({ lang }, k), /…$/, 'no ellipsis in labels');
});

test('Instruct by voice: the spoken instruction is routed, with the note around the selection', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'note-cli-vc-test-')), log = dir + '.log';
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log;
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ action: 'none', text: 'Good morning.' });
  try {
    const p = { s: { claude: FAKE, claudeAuth: 'auto', ai: {} }, app: {}, lang: 'en', ai: { dir: path.join(dir, 'work'), procs: new Set(), jobs: new Map() } };
    const job = { action: ai.aiAction('ai-voice'), text: 'おはよう', input: 'Translate this into English\n\n[Selected text]\nおはよう', noteText: '# Note\n⟦HERE⟧おはよう', ctrl: new AbortController() };
    const r = await ai.aiExecute(p, job);
    assert.equal(r.kind, 'write'); assert.equal(r.markdown, 'Good morning.');
    const seen = JSON.parse(fs.readFileSync(log, 'utf8'));
    assert.match(seen.stdin, /^<instruction>\nTranslate this into English\n\n\[Selected text\]\nおはよう\n<\/instruction>\n<note>\n# Note\n⟦HERE⟧おはよう\n<\/note>$/);
  } finally { fs.rmSync(log, { force: true }); fs.rmSync(dir, { recursive: true, force: true }); }
});

function fakePlugin(engine) {
  return {
    s: { ai: {}, voiceInkShortcut: '' }, app: { secretStorage: { getSecret: () => '' } }, lang: 'en', t: k => k, vt: k => k,
    voiceEngine: () => engine,
  };
}
const fakeView = () => { const ed = { focused: 0, focus() { this.focused++; } }; return { file: { path: 'a.md' }, editor: ed }; };

test('Write by voice with Superwhisper: its recording starts and stops, the cursor stays in the note', async () => {
  const cp = require('child_process'), saved = cp.execFile, calls = [];
  cp.execFile = (f, args, cb) => { calls.push([f, ...args]); (typeof cb === 'function' ? cb : arguments[3])(null); };
  const node = () => { const n = { children: [], appendChild(c) { this.children.push(c); }, addEventListener() {}, setText(t) { this.textContent = t; } }; n.ownerDocument = doc; return n; };
  const doc = { createElement: node, createDocumentFragment: node };
  global.document = doc;
  try {
    const p = fakePlugin('superwhisper'), v = fakeView();
    await ai.vcStart(p, 'write', v.editor, v);
    assert.equal(p.vc.phase, 'external'); assert.equal(v.editor.focused, 1);
    await ai.vcStart(p, 'write', v.editor, v);
    assert.equal(p.vc, null);
    if (process.platform === 'darwin') assert.deepEqual(calls.map(c => c.at(-1)), ['superwhisper://record/start', 'superwhisper://record/stop']);
  } finally { cp.execFile = saved; delete global.document; }
});

test('nothing records without the key or the model the method needs, nor without a note', async () => {
  notices.length = 0;
  const p = fakePlugin('openai'), v = fakeView();
  assert.match(ai.vcNotReady(p, 'openai'), /OpenAI API key/);
  assert.match(ai.vcNotReady(p, 'whisper'), /voiceModel/);
  assert.equal(ai.vcNotReady(p, 'superwhisper'), null);
  await ai.vcStart(p, 'write', v.editor, v);
  assert.equal(p.vc, undefined);
  await ai.vcStart(fakePlugin('superwhisper'), 'write', null, null);
  assert.equal(notices.length, 2);
});
