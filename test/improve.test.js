// Tests for Let AI improve the note (2.23.0). Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');

class Stub { constructor() {} }
const notices = [];
class Notice { constructor(m) { notices.push(m); } hide() {} }
// A window "opens" by calling onModal, which answers it as the user would, and closes at once.
let onModal = () => {};
class Modal { constructor(app) { this.app = app; this.contentEl = { empty() {} }; } open() { onModal(this); this.onClose(); } }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const FAKE = path.join(__dirname, 'fake-claude.js');
fs.chmodSync(FAKE, 0o755);

test('the AI menu: 🪄 Let AI improve the note right below Write by voice, before the separator', () => {
  const d = ai.AI_MENU_DEFAULT, i = d.indexOf('ai-voice-write');
  assert.deepEqual(d.slice(i + 1, i + 3), ['ai-improve', '|']);
  assert.equal(ai.AI_MENU_EMOJI['ai-improve'], '🪄');
  const a = ai.aiAction('ai-improve');
  assert.equal(a.category, ai.aiAction('ai-voice-write').category);
  assert.ok(a.wholeNote, 'the whole note, or the selection');
  assert.ok(ai.ndReadWholeOk(a), 'also in reading view with nothing selected');
  assert.equal(ai.aiT({ lang: 'ja' }, 'improve'), 'AIにノートの改善をまかせる');
  for (const lang of ['en', 'ja', 'de', 'fr', 'ko', 'zh-CN']) {
    const t = ai.aiT({ lang }, 'improve');
    assert.ok(t && t !== 'improve', lang); assert.doesNotMatch(t, /…$/, 'no ellipsis in labels');
    for (const k of ['imTitle', 'imDesc', 'imRun', 'imNone', 'imGone']) assert.notEqual(ai.aiT({ lang }, k), k, lang + ' ' + k);
  }
  // A saved order gets it there too.
  const p = { s: { ai: { menu: ['ai-prompt', 'ai-run-instruction', 'ai-voice', 'ai-voice-write', '|', 'ai-translate'], menuMoves: 99 } }, save() {} };
  const list = ai.aiMenuLayout(p);
  assert.equal(list[list.indexOf('ai-voice-write') + 1], 'ai-improve');
});

test('the candidates: every action of the AI menu, but none that needs the user’s own words', () => {
  const p = { s: { ai: {} }, save() {} };
  const ids = ai.imCandidates(p).map(a => a.id);
  for (const id of ['ai-improve', 'ai-prompt', 'ai-run-instruction', 'ai-voice', 'ai-voice-write']) assert.ok(!ids.includes(id), id);
  for (const id of ['ai-translate', 'ai-proofread', 'ai-rewrite', 'ai-summarize', 'ai-highlight', 'ai-structure', 'ai-tags-links', 'ai-diagram', 'ai-quiz', 'ai-explain', 'ai-review', 'ai-ideas', 'ai-retitle']) assert.ok(ids.includes(id), id);
  // A hidden action is not suggested.
  const q = { s: { ai: { menuHidden: ['ai-diagram'] } }, save() {} };
  assert.ok(!ai.imCandidates(q).map(a => a.id).includes('ai-diagram'));
  const prompt = ai.imCheckPrompt(ai.imCandidates(p), 'Japanese');
  assert.match(prompt, /"ai-structure": Structure/); assert.match(prompt, /in Japanese/);
});

test('the order they run in: proofreading, structure, marks, what is written below, renaming last', () => {
  const p = { s: { ai: { applyModes: {} } } };
  const ids = ['ai-retitle', 'ai-summarize', 'ai-highlight', 'ai-structure', 'ai-proofread'];
  assert.deepEqual(ai.imOrder(p, ids.map(ai.aiAction)).map(a => a.id), ['ai-proofread', 'ai-structure', 'ai-highlight', 'ai-summarize', 'ai-retitle']);
});

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'note-cli-im-test-')), log = dir + '.log';
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log;
  // No note is open: the actions chosen are not run, and a notice says so.
  const p = { s: { claude: FAKE, claudeAuth: 'auto', ai: { applyModes: {} } }, app: { workspace: { getLeavesOfType: () => [] } }, lang: 'en', save() {}, ai: { dir: path.join(dir, 'work'), procs: new Set(), jobs: new Map(), views: new Set() } };
  const done = () => { fs.rmSync(log, { force: true }); fs.rmSync(dir, { recursive: true, force: true }); onModal = () => {}; };
  return { p, log, done };
}

test('suggestions from the menu with what they would do, five shown by default, those recommended checked', async () => {
  const { p, log, done } = setup();
  const input = '# Note\n\nThis is teh note.\n';
  const many = ['ai-proofread', 'ai-structure', 'ai-highlight', 'ai-summarize', 'ai-tags-links', 'ai-quiz', 'ai-diagram', 'ai-translate'];
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ suggestions: [
    { action: 'ai-proofread', reason: '1 typo: “teh”', recommended: true },
    { action: 'ai-voice', reason: 'not a candidate', recommended: true },
    { action: 'ai-proofread', reason: 'again', recommended: true },
    ...many.slice(1).map(action => ({ action, reason: 'x', recommended: false }))] });
  const windows = [];
  onModal = m => { windows.push(m); m.answer = m.visible().filter(i => i.checked); };
  try {
    notices.length = 0;
    const r = await ai.aiExecute(p, { action: ai.aiAction('ai-improve'), text: input, from: 0, to: input.length, ctrl: new AbortController() });
    assert.match(JSON.parse(fs.readFileSync(log, 'utf8')).stdin, /^<material>\n# Note/);
    assert.equal(await r.confirm(input), null, 'the job writes nothing itself');
    assert.equal(windows[0].items.length, many.length, 'every useful action, the limit only hides some');
    const items = windows[0].visible();
    assert.equal(items.length, 5);
    assert.deepEqual(items.map(i => i.id), many.slice(0, 5));
    assert.deepEqual([items[0].label, items[0].detail, items[0].checked], ['✏️ Check spelling and grammar', '1 typo: “teh”', true]);
    assert.ok(items.slice(1).every(i => !i.checked));
    await new Promise(res => setTimeout(res, 20));
    assert.deepEqual(notices, ['The note is no longer open, so the remaining actions were not run.']);
  } finally { done(); }
});

test('nothing to suggest, or nothing chosen: nothing is run', async () => {
  const { p, done } = setup();
  try {
    const input = 'Fine.\n', job = () => ({ action: ai.aiAction('ai-improve'), text: input, from: 0, to: input.length, ctrl: new AbortController() });
    process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ suggestions: [] });
    notices.length = 0;
    assert.equal(await (await ai.aiExecute(p, job())).confirm(input), null);
    assert.deepEqual(notices, ['Nothing to improve was found.']);
    process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ suggestions: [{ action: 'ai-summarize', reason: 'x', recommended: true }] });
    onModal = m => { m.answer = null; };
    notices.length = 0;
    assert.equal(await (await ai.aiExecute(p, job())).confirm(input), null);
    await new Promise(res => setTimeout(res, 20));
    assert.deepEqual(notices, []);
  } finally { done(); }
});

test('the limit: a number or none, from the settings or the window, shows more or fewer without asking again', async () => {
  const acts = ai.imCandidates({ s: { ai: {} }, save() {} });
  assert.equal(ai.imMax({ s: { ai: {} } }), 5);
  assert.equal(ai.imMax({ s: { ai: { improveMax: 3 } } }), 3);
  assert.equal(ai.imMax({ s: { ai: { improveMax: 500 } } }), 99);
  assert.equal(ai.imMax({ s: { ai: { improveMax: 3, improveAll: true } } }), Infinity);
  assert.doesNotMatch(ai.imCheckPrompt(acts, 'English'), /at most/, 'the AI gives every useful action');
  assert.equal(ai.aiT({ lang: 'ja' }, 'imNoLimit'), '上限なし');
  const { p, done } = setup();
  const ids = ['ai-proofread', 'ai-structure', 'ai-highlight', 'ai-summarize', 'ai-tags-links', 'ai-quiz', 'ai-diagram'];
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ suggestions: ids.map(action => ({ action, reason: 'x', recommended: true })) });
  const shown = [];
  onModal = m => {
    shown.push(m.visible().map(i => i.id));
    p.s.ai.improveMax = 2; shown.push(m.visible().map(i => i.id));
    p.s.ai.improveAll = true; shown.push(m.visible().map(i => i.id));
    p.s.ai.improveAll = false; m.answer = m.visible().filter(i => i.checked);
  };
  try {
    const input = 'Note.\n';
    await (await ai.aiExecute(p, { action: ai.aiAction('ai-improve'), text: input, from: 0, to: input.length, ctrl: new AbortController() })).confirm(input);
    assert.deepEqual(shown, [ids.slice(0, 5), ids.slice(0, 2), ids]);
    await new Promise(res => setTimeout(res, 20));
  } finally { done(); }
});
