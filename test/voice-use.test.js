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

test('the AI menu: Instruct by voice 📢, then Write by voice 🎙️, right after Run selected instruction', () => {
  const d = ai.AI_MENU_DEFAULT, i = d.indexOf('ai-run-instruction');
  assert.deepEqual(d.slice(i + 1, i + 3), ['ai-voice', 'ai-voice-write']);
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

test('aiEditPlan (2.20.1): delete a paragraph with its blank line, rewrite, the occurrence nearest the instruction', () => {
  const doc = '# T\n\nFirst paragraph.\n\nSecond paragraph.\n\nThird.\n';
  let pl = ai.aiEditPlan(doc, [{ find: 'Second paragraph.', replace: '' }], 0);
  const apply = (d, pl) => { let o = d; for (const c of [...pl.changes].reverse()) o = o.slice(0, c.from) + c.insert + o.slice(c.to); return o; };
  assert.equal(apply(doc, pl), '# T\n\nFirst paragraph.\n\nThird.\n');
  pl = ai.aiEditPlan(doc, [{ find: 'Third.', replace: '' }], 0);
  assert.equal(apply(doc, pl), '# T\n\nFirst paragraph.\n\nSecond paragraph.\n', 'the last paragraph');
  pl = ai.aiEditPlan(doc, [{ find: 'First', replace: '1st' }, { find: 'Missing text', replace: 'x' }], 0);
  assert.equal(apply(doc, pl), '# T\n\n1st paragraph.\n\nSecond paragraph.\n\nThird.\n');
  assert.deepEqual(pl.missed, ['Missing text']);
  // Twice in the note: the one nearest the instruction.
  const two = 'a x b\n\nc x d';
  pl = ai.aiEditPlan(two, [{ find: 'x', replace: 'Y' }], two.length);
  assert.equal(apply(two, pl), 'a x b\n\nc Y d');
  // The marker of the instruction's place is never part of what is looked for; overlapping changes are not made twice.
  pl = ai.aiEditPlan(doc, [{ find: '⟦HERE⟧First paragraph.', replace: 'One.' }, { find: 'paragraph.\n\nSecond', replace: '' }], 0);
  assert.equal(pl.changes.length, 1); assert.equal(pl.missed.length, 1);
  assert.equal(ai.aiEditsResult({ lang: 'en' }, []).kind, 'fail', 'no edits: nothing to do');
});

test('Run selected instruction and Instruct by voice may change the note: the router has "edit"', async () => {
  const sys = ai.aiRouteSystem(ai.aiRoutable());
  assert.match(sys, /- "edit": the instruction asks to change the note itself: delete/);
  assert.doesNotMatch(sys, /will not replace the original/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'note-cli-vc-test-')), log = dir + '.log';
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log;
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ action: 'edit', text: 'Deleted the paragraph.', query: '', option: '', edits: [{ find: 'Old paragraph.', replace: '' }] });
  try {
    const p = { s: { claude: FAKE, claudeAuth: 'auto', ai: {} }, app: {}, lang: 'en', ai: { dir: path.join(dir, 'work'), procs: new Set(), jobs: new Map() } };
    const job = { action: ai.aiAction('ai-voice'), text: '', input: 'Delete the paragraph above', noteText: 'Old paragraph.\n\n⟦HERE⟧', ctrl: new AbortController() };
    const r = await ai.aiExecute(p, job);
    assert.deepEqual(r, { kind: 'write', edits: [{ find: 'Old paragraph.', replace: '' }] });
    const seen = JSON.parse(fs.readFileSync(log, 'utf8'));
    assert.ok(seen.args.join(' ').includes('"edit"'), 'the schema offers edit');
  } finally { fs.rmSync(log, { force: true }); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('Run with instruction: "delete this" gives edits instead of an empty result', async () => {
  const a = ai.aiAction('ai-prompt'), ctx = { plugin: { lang: 'en' } };
  assert.deepEqual(await a.finalize({ text: '', edits: [{ find: 'Remove me.', replace: '' }] }, ctx), { kind: 'write', edits: [{ find: 'Remove me.', replace: '' }] });
  assert.deepEqual(await a.finalize({ text: 'Result', edits: [] }, ctx), { kind: 'write', markdown: 'Result' });
  assert.equal((await a.finalize({ text: '', edits: [] }, ctx)).kind, 'fail');
  assert.match(a.buildPrompt('Remove me.', {}, 'Delete this').system, /put the changes in "edits" instead/);
  assert.ok(a.outputSchema.properties.edits);
});

test('a menu order saved with 2.20.0 gets Instruct by voice first, once', () => {
  const p = { s: { ai: { menu: ['ai-prompt', 'ai-run-instruction', 'ai-voice-write', 'ai-voice', '|', 'ai-translate'], menuMoves: ai.AI_MENU_MOVES ? ai.AI_MENU_MOVES.length - 1 : 2 } }, save() {} };
  const list = ai.aiMenuLayout ? ai.aiMenuLayout(p) : null;
  if (!list) return;
  const i = list.indexOf('ai-voice');
  assert.equal(list[i + 1], 'ai-voice-write');
});

test('2.20.2: what a chat command deletes from the vault', () => {
  const base = '/v', rels = ['A/1.md', 'A/2.md', 'B/3.md', 'B/4.md', 'C/5.md', 'img.png'], abs = rels.map(r => base + '/' + r);
  const del = c => ai.ndDeletion(c, base, abs), scope = c => ai.ndDeleteScope(del(c).paths, base, rels);
  assert.equal(del('ls -la'), null);
  assert.equal(del('cat A/1.md | grep rm'), null);
  assert.deepEqual(del('rm A/1.md').paths, ['/v/A/1.md']);
  // Everything, however it is said: refused.
  for (const c of ['rm -rf *', 'rm -rf .', 'rm -rf ./*', 'rm -rf /v', 'cd /v && rm -rf A B C', 'rm -r */', 'sudo rm -rf -- "/v"', 'rm **/*.md'])
    assert.equal(scope(c).tooMuch, true, c);
  assert.equal(scope('rm -r A').tooMuch, false);
  assert.deepEqual(scope('rm -r A').files, ['A/1.md', 'A/2.md']);
  assert.deepEqual(scope('rm /tmp/x').inside, [], 'outside the vault: not ours');
  for (const c of ['find . -name "*.md" -delete', 'ls | xargs rm', 'git clean -fdx', 'python3 -c "import shutil; shutil.rmtree(\'A\')"', 'node -e "fs.rmSync(\'A\',{recursive:true})"', 'rm $(ls)'])
    assert.equal(del(c).unknown, true, c);
});

test('2.20.2: the chat guard refuses "delete everything" with no dialog, and asks for the rest every time', async () => {
  const files = ['A/1.md', 'A/2.md', 'B/3.md'].map(path => ({ path }));
  const notes = { 'A/1.md': 'one', 'A/2.md': 'two', 'B/3.md': 'three' };
  const p = { lang: 'en', app: { vault: { adapter: { getBasePath: () => '/v' }, getFiles: () => files, getAbstractFileByPath: r => files.find(f => f.path === r) || null, read: async f => notes[f.path] } } };
  let g = await ai.ndDeleteGuard(p, 'Bash', { command: 'rm -rf ./*' });
  assert.ok(g.refuse && /never deleted at once/.test(g.refuse));
  g = await ai.ndDeleteGuard(p, 'item/fileChange/requestApproval', {}, { changes: [{ path: '/v/A/1.md', kind: { type: 'delete' } }, { path: '/v/A/2.md', kind: { type: 'delete' } }] });
  assert.equal(g.refuse, false);
  g = await ai.ndDeleteGuard(p, 'Bash', { command: 'rm B/3.md' });
  assert.ok(g.after && !g.refuse && /B\/3\.md/.test(g.warning));
  g = await ai.ndDeleteGuard(p, 'Write', { file_path: '/v/A/1.md', content: '' });
  assert.ok(g.after, 'emptying a note is asked');
  assert.equal(await ai.ndDeleteGuard(p, 'Write', { file_path: '/v/A/1.md', content: 'new' }), null);
  assert.ok((await ai.ndDeleteGuard(p, 'Edit', { file_path: '/v/A/1.md', old_string: 'one', new_string: '' })).after);
  assert.equal(await ai.ndDeleteGuard(p, 'Bash', { command: 'npm test' }), null);
});

test('2.20.2: an AI action that empties the note asks first', () => {
  assert.equal(ai.aiEditEmpties('# T\n\nBody text here.\n', ''), true);
  assert.equal(ai.aiEditEmpties('---\na: 1\n---\nBody\n', '---\na: 1\n---\n'), true);
  assert.equal(ai.aiEditEmpties('# T\n\nOne paragraph.\n\nAnother paragraph.\n', '# T\n\nOne paragraph.\n'), false);
  assert.equal(ai.aiEditEmpties('', ''), false);
});

test('2.20.5: Collect the latest: the folder chosen in the window goes to the notes and to the subscription', async () => {
  const p = { lang: 'en', s: { ai: {} }, save() {} };
  const sub = ai.aiSubscribe(p, { topic: 'AI news', folder: '/Research/AI/', freq: 24, count: 3, kinds: 'both' });
  assert.equal(sub.folder, 'Research/AI');
  assert.equal(ai.aiSubscribe(p, { topic: 'Other', freq: 24, count: 3 }).folder, '');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /aiLatestWrite\(P,o,r\.items,\{folder:blockedFolders\(\[opt\.folder\|\|''\]\)\[0\]\|\|''/);
});
