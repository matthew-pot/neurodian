// Tests for 2.49.0: the actions on a whole note from the menu of a note, a folder and several notes selected.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
const DOC = '---\ntags: x\n---\nFirst line.\nSecond line.\n';

test('2.49.0: an editor over a note that is not open, its text after the properties selected', () => {
  const e = ai.ndFileEditor(DOC);
  assert.equal(e.getValue(), DOC);
  assert.deepEqual(e.offsetToPos(16), { line: 3, ch: 0 });
  assert.equal(e.posToOffset({ line: 4, ch: 3 }), 31);
  assert.equal(e.getLine(3), 'First line.');
  const s = e.listSelections()[0];
  assert.deepEqual([e.posToOffset(s.anchor), e.posToOffset(s.head)], [16, DOC.length]);
  assert.equal(e.getSelection(), '', 'nothing quoted into a spoken instruction');
  const tg = ai.nbTarget(ai.aiAction('ai-elaborate'), e);
  assert.ok(tg.ok);
  assert.equal(tg.text, 'First line.\nSecond line.\n');
  assert.ok(!ai.nbTarget({}, ai.ndFileEditor('---\na: 1\n---\n')).ok, 'a note with no text');
});

test('2.49.0: what a menu item would do, done at once; nothing when it is off', () => {
  let ran = 0;
  assert.equal(ai.ndOneShot(m => m.addItem(i => i.setTitle('x').setDisabled(false).onClick(() => ran++))), true);
  assert.equal(ran, 1);
  assert.equal(ai.ndOneShot(m => m.addItem(i => i.setTitle('x').setDisabled(true).onClick(() => ran++))), false);
  assert.equal(ran, 1);
});

test('2.49.0: the choices of an action are made on the first note and handed over, not run', async () => {
  const file = { path: 'Notes/a.md', basename: 'a', extension: 'md' };
  const p = { lang: 'en', s: { ai: {}, blocked: [] }, ai: {}, app: { vault: { read: async () => DOC } } };
  const begin = ai.nbBegin(p, ai.aiAction('ai-elaborate'), false);
  const got = await ai.nbChoose(p, file, begin);
  assert.equal(got.a.id, 'ai-elaborate');
  // A saved instruction: Run with instruction with its text, without asking.
  const saved = await ai.nbChoose(p, file, ai.nbBegin(p, ai.aiAction('ai-prompt'), false, 'Make it shorter'));
  assert.equal(saved.a.id, 'ai-prompt');
  assert.equal(saved.option, 'Make it shorter');
});

test('2.49.0: a run of several notes keeps what each would write, and its confirmations come one at a time', async () => {
  const b = ai.nbBatch(), file = { path: 'a.md' };
  const p = { app: { vault: { read: async () => DOC } } };
  const job = { file, text: 'First line.\nSecond line.\n', from: 16, to: DOC.length, mode: 'replace' };
  assert.equal(await b.take(p, job, 'Longer first line.\nSecond line.\n'), 'ok');
  assert.equal(b.items.length, 1);
  assert.equal(b.items[0].after, '---\ntags: x\n---\nLonger first line.\nSecond line.\n');
  assert.equal(await b.take(p, { ...job, text: 'not there' }, 'x'), 'ambiguous');
  const order = [];
  const slow = n => b.one(() => new Promise(r => setTimeout(() => { order.push(n); r(n); }, 20 - n * 5)));
  assert.deepEqual(await Promise.all([slow(1), slow(2), slow(3)]), [1, 2, 3]);
  assert.deepEqual(order, [1, 2, 3]);
});

test('2.49.0: the runs of several notes write nothing themselves', () => {
  const run = SRC.slice(SRC.indexOf('async function aiRun('), SRC.indexOf('async function aiRun(') + 9000);
  assert.match(run, /if\(editor\?\.ndCollect\)\{editor\.ndCollect\(\{a,option,voice:tg\?\.voice\}\);return;\}/);
  assert.match(run, /if\(editor\?\.ndBatch\)\{job\.batch=editor\.ndBatch;job\.batch\.jobs\.add\(job\);\}/);
  assert.match(run, /job\.batch\?await job\.batch\.one\(/);
  assert.match(SRC, /async function aiWrite\(p,job,md\)\{\n  if\(job\.batch\)return job\.batch\.take\(p,job,md\);/);
  assert.match(SRC, /if\(job\.batch\)\{const pl=aiEditPlan\(first,edits,job\.from\);if\(pl\.changes\.length\)job\.batch\.put\(/);
  // Let AI improve the note: under way until its runs are over.
  assert.equal((SRC.match(/P\.imBusy=\(P\.imBusy\|\|0\)\+1;/g) || []).length, 2);
  assert.equal((SRC.match(/\.finally\(\(\)=>\{P\.imBusy--;\}\)/g) || []).length, 2);
  // What is written: only the notes ticked, unchanged since, with one undo.
  const nb = SRC.slice(SRC.indexOf('async function nbRun('), SRC.indexOf('async function nbImprove('));
  assert.match(nb, /await aiChoose\(p,/);
  assert.match(nb, /await fdWrite\(p,c\.r\.file,c\.r\.before,c\.r\.after\)/);
  assert.match(nb, /fdUndoNotice\(/);
});

test('2.49.0: the menus: a note, a folder, several notes', () => {
  assert.deepEqual(ai.NB_MORE, ['ai-translate', 'ai-ruby', 'ai-proofread', 'ai-summarize', 'ai-elaborate', 'ai-cite']);
  const p = { lang: 'ja', s: { ai: {} } };
  const list = ai.nbItems(p, () => {});
  const names = list.map(x => x[0]);
  assert.deepEqual(names, ['💬 指示を入力して実行', '🔖 保存した指示', '📢 音声で指示する', '🪄 AIにノートの改善をまかせる', '🌐 翻訳する', '🔤 ふりがなを振る', '✏️ 校正する', '📝 文章・PDFを要約する', '🌱 詳しくする', '📚 出典を付ける・表示する']);
  assert.deepEqual(list.at(-1)[3].map(x => x[0]), ['出典を付ける', '関連する出典を表示する']);
  assert.ok(names.every(t => !/…$/.test(t)), 'no ellipsis');
  // The saved instructions, in a submenu after Run with instruction.
  const withSaved = ai.nbItems({ lang: 'ja', s: { ai: { savedPrompts: ['Make it shorter', 'Add a title'] } } }, () => {});
  assert.equal(withSaved[1][0], '🔖 保存した指示');
  assert.deepEqual(withSaved[1][3].map(x => x[0]), ['Make it shorter', 'Add a title', '保存した指示を管理']);
  // 2.49.1: none saved: still there, as in the editor menu, with None saved (dimmed) and Manage saved instructions.
  const none = list[1][3];
  assert.deepEqual(none.map(x => x[0]), ['保存した指示はありません', '保存した指示を管理']);
  assert.equal(none[0][2], null);
  const dim = [];
  ai.nbAdd({ addItem: f => { const i = { setTitle: () => i, setIcon: () => i, onClick: () => i, setDisabled: v => (dim.push(v), i) }; f(i); } }, none);
  assert.deepEqual(dim, [true]);
  assert.match(SRC, /if\(ids\.has\('ai-run-instruction'\)\)list\.push\(nbSaved\(p,t=>fnRun\(/);
  assert.deepEqual(ai.nbItems(p, () => {}, ai.NB_MORE).map(x => x[0].split(' ')[0]), ['🌐', '🔤', '✏️', '📝', '🌱', '📚']);
  assert.match(SRC, /list\.push\(\.\.\.nbItems\(p,\(a,inGroup\)=>fnRun\(p,file,\(e,v,tg\)=>nbClick\(p,a,e,v,tg,inGroup\),tab\),NB_MORE\)\);/);
  assert.match(SRC, /function fdMenu\(p,menu,folder\)\{\n  if\(!\(folder instanceof TFolder\)\)return;\n  fdMenuOf\(p,menu,folder,null,FD_ACTIONS\);/);
  assert.match(SRC, /fdMenuOf\(p,menu,folder,files,acts\);/);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of ['nbSend', 'nbSendImprove', 'nbEmpty', 'nbLines']) assert.notEqual(ai.aiT({ lang }, k), k, lang + ' ' + k);
});
