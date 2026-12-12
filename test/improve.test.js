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
  // No note to open (no file): the actions chosen are not run, and a notice says so.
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
    assert.deepEqual(notices, ['The note could not be opened (it may have been moved or deleted), so the remaining actions were not run.']);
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

test('the note for the actions: its tab (loaded if it was not yet), or a new tab; in editing view and in front', async () => {
  const file = { path: 'a.md' }, other = { path: 'b.md' };
  const mdView = (f, mode = 'source') => ({ file: f, editor: {}, getViewType: () => 'markdown', getMode: () => mode });
  const leafOf = (view, state) => ({ view, opened: [], setStates: [],
    getViewState() { return state || { type: 'markdown', state: { file: this.view?.file?.path, mode: this.view?.getMode?.() } }; },
    async loadIfDeferred() { if (state) { this.view = mdView(file); state = null; } },
    async openFile(f, o) { this.opened.push([f.path, o.state.mode]); this.view = mdView(f); },
    async setViewState(v) { this.setStates.push(v.state.mode); this.view = mdView(this.view.file, v.state.mode); } });
  const app = (leaves, exists = true) => {
    const ws = { leaves, made: [], active: null,
      iterateAllLeaves(cb) { for (const l of this.leaves) cb(l); },
      getLeaf(kind) { const l = leafOf(null); l.kind = kind; this.made.push(l); return l; },
      setActiveLeaf(l) { this.active = l; } };
    return { workspace: ws, vault: { getAbstractFileByPath: path => (exists ? { path } : null) } };
  };
  // Open in a tab not loaded yet (deferred): that tab, loaded.
  const deferred = leafOf({ getViewType: () => 'empty' }, { type: 'markdown', state: { file: 'a.md' } });
  let a = app([leafOf(mdView(other)), deferred]);
  let v = await ai.imView({ app: a }, file);
  assert.equal(v.file, file); assert.equal(a.workspace.active, deferred); assert.equal(a.workspace.made.length, 0);
  // In reading view: switched to editing view.
  const reading = leafOf(mdView(file, 'preview'));
  a = app([reading]);
  v = await ai.imView({ app: a }, file);
  assert.deepEqual(reading.setStates, ['source']); assert.equal(v.getMode(), 'source');
  // Closed, or another note opened in its tab meanwhile: a new tab, in editing view.
  a = app([leafOf(mdView(other))]);
  v = await ai.imView({ app: a }, file);
  assert.equal(v.file, file); assert.equal(a.workspace.made[0].kind, 'tab'); assert.deepEqual(a.workspace.made[0].opened, [['a.md', 'source']]);
  // Moved or deleted: nothing.
  assert.equal(await ai.imView({ app: app([], false) }, file), null);
});

test('reading view with nothing selected: the actions on the whole note can be chosen, even with a selection left in the hidden editor', () => {
  const doc = '# Title\n\nSome text here.\n';
  const pos = n => { const b = doc.slice(0, n).split('\n'); return { line: b.length - 1, ch: b[b.length - 1].length }; };
  const off = o => doc.split('\n').slice(0, o.line).reduce((n, l) => n + l.length + 1, 0) + o.ch;
  for (const [a, b] of [[9, 9], [9, 13]]) {
    const ed = { getValue: () => doc, listSelections: () => [{ anchor: pos(a), head: pos(b) }], posToOffset: off, offsetToPos: pos, getLine: i => doc.split('\n')[i], getCursor: () => pos(a) };
    const items = [];
    const menu = { addItem(f) { const it = { t: '', d: false, setTitle(t) { this.t = t; return this; }, setIcon() { return this; }, setDisabled(d) { this.d = d; return this; }, onClick() { return this; }, setSubmenu() { return menu; }, setChecked() { return this; }, setSection() { return this; } }; f(it); items.push(it); }, addSeparator() {} };
    const p = { s: { ai: { applyModes: {}, menuHidden: [] } }, lang: 'en', app: {}, save() {}, ai: { probe: null } };
    const log = console.error; console.error = () => {};
    try { ai.aiMenuActions(p, menu, ed, { file: { path: 'a.md' } }, ai.ndReadNone(), null); } catch {} finally { console.error = log; }
    for (const name of ['Let AI improve the note', 'Highlight the key points', 'Structure the note']) {
      const it = items.find(i => i.t.endsWith(name));
      assert.ok(it, name); assert.equal(it.d, false, name + (a === b ? '' : ', with a selection left'));
    }
  }
});

test('Make it rich: decoration, embeds and pictures, not in the menu; Embed… and Write code are not suggested', () => {
  const p = { s: { ai: {} }, save() {} };
  const ids = ai.imCandidates(p).map(a => a.id), rich = ai.imRichCandidates(p).map(a => a.id);
  for (const id of ['ai-embed', 'ai-code']) assert.ok(!ids.includes(id), id + ' would replace the whole note');
  for (const id of ['ai-decorate', 'ai-image', 'ai-video', 'ai-map', 'ai-link-card', 'ai-website', 'ai-diagram', 'ai-highlight']) assert.ok(rich.includes(id), id);
  assert.ok(!ai.aiMenuLayout(p).includes('ai-decorate'), 'Decorate is offered only in Make it rich');
  // Embed… hidden in the menu: no embeds.
  const h = ai.imRichCandidates({ s: { ai: { menuHidden: ['ai-embed'] } }, save() {} }).map(a => a.id);
  assert.ok(!h.includes('ai-video') && h.includes('ai-decorate'));
  const prompt = ai.imCheckPrompt(ai.imCandidates(p), 'English', ai.imRichCandidates(p));
  assert.match(prompt, /"ai-video": Embed[^:\n]*: Video/); assert.match(prompt, /"query"/); assert.match(prompt, /"place"/);
  assert.equal(ai.aiT({ lang: 'ja' }, 'imRich'), 'リッチにする');
});

test('Make it rich is off when the window opens; switched on, its part shows, each part with its own limit', async () => {
  const { p, done } = setup();
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ suggestions: [
    { action: 'ai-proofread', rich: false, reason: 'typos', recommended: true, query: '', place: '' },
    { action: 'ai-decorate', rich: true, reason: 'dates in color', recommended: true, query: '', place: '' },
    { action: 'ai-video', rich: true, reason: 'a video of the shrine', recommended: true, query: 'Fushimi Inari Taisha', place: 'Fushimi Inari' },
    { action: 'ai-map', rich: true, reason: 'a map', recommended: false, query: 'Gion, Kyoto', place: 'near Gion' },
    { action: 'ai-map', rich: true, reason: 'the same map again', recommended: false, query: 'Gion, Kyoto', place: 'Gion' },
    { action: 'ai-video', rich: true, reason: 'no query: dropped', recommended: true, query: '', place: '' },
    { action: 'ai-decorate', rich: false, reason: 'only in the rich part', recommended: true, query: '', place: '' }] });
  let seen = null;
  onModal = m => {
    seen = { off: m.visible().map(i => i.id) };
    m.rich = true; seen.on = m.visible().map(i => i.label);
    p.s.ai.improveMax = 1; seen.one = m.visible().map(i => i.id);
    m.answer = null;
  };
  try {
    const input = 'We see Fushimi Inari and stay near Gion.\n';
    await (await ai.aiExecute(p, { action: ai.aiAction('ai-improve'), text: input, from: 0, to: input.length, ctrl: new AbortController() })).confirm(input);
    assert.deepEqual(seen.off, ['ai-proofread']);
    assert.equal(seen.on.length, 4);
    assert.match(seen.on[1], /Decorate the text/); assert.match(seen.on[2], /Video: Fushimi Inari Taisha$/); assert.match(seen.on[3], /Map: Gion, Kyoto$/);
    assert.deepEqual(seen.one, ['ai-proofread', 'ai-decorate']);
  } finally { done(); }
});

test('the order: proofreading, structure, embeds, decoration, marks, below the text, renaming', () => {
  const p = { s: { ai: { applyModes: {} } } };
  const r = ['ai-retitle', 'ai-summarize', 'ai-highlight', 'ai-decorate', 'ai-video', 'ai-structure', 'ai-proofread'].map(id => ({ a: ai.aiAction(id), query: id === 'ai-video' ? 'x' : null }));
  assert.deepEqual(ai.imOrder(p, r).map(x => x.a.id), ['ai-proofread', 'ai-structure', 'ai-video', 'ai-decorate', 'ai-highlight', 'ai-summarize', 'ai-retitle']);
});

test('an embed goes on a line after the paragraph it belongs to', () => {
  const doc = 'Intro.\n\nWe see Fushimi Inari at dawn.\nThen lunch.\n\nLast part.\n';
  assert.equal(ai.imEmbedAt(doc, 'Fushimi Inari', 0, doc.length), doc.indexOf('\n\nLast'));
  assert.equal(ai.imEmbedAt(doc, 'Last part', 0, doc.length - 1), doc.length - 1);
  assert.equal(ai.imEmbedAt(doc, 'not there', 0, doc.length - 1), doc.length - 1, 'not found: at the end of the text');
});

test('Decorate: only decoration is kept, and a change of words is warned about', async () => {
  const input = 'Meet on <b>14 March</b> at Gion.\n\n```js\nx<y>z\n```\n';
  const md = 'Meet on <b>14 March</b> at <span style="color: var(--color-red); position: fixed" onclick="x()">Gion</span>.<script>alert(1)</script>\n\n```js\nx<y>z\n```';
  assert.equal(ai.imDecoClean(md, input), 'Meet on <b>14 March</b> at <span style="color: var(--nd-deco-red, var(--color-red))">Gion</span>.alert(1)\n\n```js\nx<y>z\n```');
  assert.equal(ai.imDecoWords('**Meet** on <u>14</u> ==March=='), ai.imDecoWords('Meet on 14 March'));
  const diffs = [];
  onModal = m => { diffs.push(m); m.answer = true; };
  try {
    const ctx = { plugin: { lang: 'en', s: { ai: {} } }, input: 'Meet at Gion.\n' };
    const ok = await (await ai.imDecoFinalize({ text: 'Meet at **Gion**.' }, ctx)).confirm();
    assert.deepEqual(ok, { text: 'Meet at **Gion**.\n' }); assert.equal(diffs[0].warning, '');
    await (await ai.imDecoFinalize({ text: 'Meet at **Kyoto**.' }, ctx)).confirm();
    assert.match(diffs[1].warning, /words seem to have changed/);
  } finally { onModal = () => {}; }
});

test('Run is the only question (2.24.1): the AI chooses the site, the language, the kind and the way to manage tasks', () => {
  const p = { s: { ai: {} }, save() {} };
  const prompt = ai.imCheckPrompt(ai.imCandidates(p), 'English', ai.imRichCandidates(p));
  assert.match(prompt, /"ai-video": [^\n]*\(choice: youtube, [^\n]*vimeo/);
  assert.match(prompt, /"ai-translate": [^\n]*\(choice: the code of the language/);
  assert.match(prompt, /"ai-document": [^\n]*\(choice: [^\n]*report/);
  assert.match(prompt, /"ai-tasks": [^\n]*\(choice: brain-dump/);
  assert.match(prompt, /put in "choice" the one that fits this note best/);
  assert.equal(ai.imChoiceOk(ai.aiAction('ai-video'), 'vimeo'), 'vimeo');
  assert.equal(ai.imChoiceOk(ai.aiAction('ai-video'), 'nowhere'), '', 'not one of its sites');
  assert.equal(ai.imChoiceOk(ai.aiAction('ai-translate'), 'ja'), 'ja');
  assert.equal(ai.imChoiceOk(ai.aiAction('ai-translate'), 'xx-nope'), '');
  assert.equal(ai.imChoiceOk(ai.aiAction('ai-summarize'), 'anything'), '', 'nothing to choose');
  // Those that show their result in a window or need your own input there are not suggested.
  const ids = ai.imCandidates(p).map(a => a.id);
  for (const id of ['ai-define', 'ai-math-input']) assert.ok(!ids.includes(id), id);
  assert.equal(ai.aiT({ lang: 'ja' }, 'imDesc').includes('何も尋ねずに'), true);
});

test('the windows of the actions go on by themselves while the suggestions run, and only then', async () => {
  const kinds = [...ai.IM_AUTO.keys()].map(C => C.name);
  for (const k of ['AISiteModal', 'AIDiagramModal', 'AITranslateModal', 'AIDocModal', 'TasksModal', 'AIDiffModal', 'AIChecklistModal', 'AIOptionModal', 'AICommonsModal']) assert.ok(kinds.includes(k), k);
  for (const k of ['Approval', 'IMModal', 'AIPromptModal']) assert.ok(!kinds.includes(k), k + ' is always asked');
  const go = name => ai.IM_AUTO.get([...ai.IM_AUTO.keys()].find(C => C.name === name));
  // A confirmation is applied.
  const diff = { close() { this.closed = true; } };
  go('AIDiffModal')(diff, '');
  assert.deepEqual([diff.answer, diff.closed], [true, true]);
  // A list: the AI's choice, or the first.
  const chosen = [];
  const opt = { items: [{ id: 'fit' }, { id: 'small' }], close() {}, onChooseItem(o) { chosen.push(o.id); } };
  go('AIOptionModal')(opt, 'small'); go('AIOptionModal')(opt, '');
  assert.deepEqual(chosen, ['small', 'fit']);
  // A site: the AI's choice, kept only if it is one of the sites (set checks it).
  const site = { set(id) { this.site = id; }, run() { this.ran = true; } };
  go('AISiteModal')(site, 'vimeo');
  assert.deepEqual([site.site, site.ran], ['vimeo', true]);
  // A diagram: the format the action finds best.
  const dg = { sel: 'gantt', run() { this.ran = this.sel; } };
  go('AIDiagramModal')(dg, '');
  assert.equal(dg.ran, 'auto');
  // Outside a run, a window waits for you.
  let answered = 0;
  onModal = () => { answered++; };
  try {
    const C = [...ai.IM_AUTO.keys()].find(C => C.name === 'AIDiffModal');
    const m = new C({ app: {} }, { title: '', before: '', after: '' }, () => {});
    m.onClose = () => {}; m.open();
    await new Promise(r => setTimeout(r, 80));
    assert.equal(m.answer, undefined);
    assert.equal(answered, 1);
  } finally { onModal = () => {}; }
});

test('2.25.0: Opus by default, and the strong tier of Codex', () => {
  const a = ai.aiAction('ai-improve');
  assert.deepEqual([a.model, a.codex], ['opus', 'strong:high']);
});

test('2.26.2: Embed a link from words: the AI can choose a note of the vault or a site', () => {
  const a = ai.aiAction('ai-link-card');
  const c = ai.imChoices(a);
  assert.equal(c[0], 'vault');
  assert.ok(c.includes('official') && c.includes('wikipedia'));
  assert.equal(ai.imChoiceOk(a, 'vault'), 'vault');
  assert.equal(ai.imChoiceOk(a, 'official'), 'official');
});

test('2.26.3: Embed a link from words in the improve flow: a website unless the AI chose the vault', () => {
  const a = ai.aiAction('ai-link-card');
  assert.equal(ai.imChoiceOk(a, 'web'), '');
  assert.equal(ai.imChoiceOk(a, 'nonsense'), '');
  assert.equal(ai.imChoiceOk(a, 'vault'), 'vault');
});

test('2.26.6: the cursor left by Let AI improve the note is moved out of a callout or a table', () => {
  const doc = '# T\n\nBody.\n\n> [!warning] Check\n> - one\n\n| a | b |\n| - | - |\n';
  assert.equal(ai.ndCursorOutside(doc, doc.indexOf('[!warning]')).offset, doc.indexOf('Body.') + 5 + 1);
  assert.equal(ai.ndCursorOutside(doc, doc.indexOf('| a')).offset, doc.indexOf('- one') + 5 + 1);
  assert.equal(ai.ndCursorOutside(doc, 3).offset, 3);
});
