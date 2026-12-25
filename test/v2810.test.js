// Tests for 2.81.0: Clean up for the files in no folder yet, and for files that are not notes.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('module');

const opened = [], notices = [];
class Stub { constructor() {} }
class Modal { constructor(app) { this.app = app; } open() { opened.push(this); } close() {} }
class Notice { constructor(message) { this.message = message; notices.push(this); } hide() {} }
class TFile {
  constructor(p) { this.setPath(p); }
  setPath(p) { this.path = p; this.name = p.split('/').pop(); this.basename = this.name.replace(/\.[^.]+$/, ''); this.extension = p.split('.').pop(); }
}
class TFolder {
  constructor(p, children = []) { this.path = p; this.name = p.split('/').pop(); this.children = children; for (const c of children) c.parent = this; }
  isRoot() { return this.path === '/'; }
}
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder, TFile, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const FAKE = path.join(__dirname, 'fake-claude.js');
fs.chmodSync(FAKE, 0o755);
const LANGS = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];

const node = () => ({ children: [], appendChild(c) { this.children.push(c); return c; }, addEventListener(k, fn) { this['on' + k] = fn; } });
globalThis.activeDocument = { createDocumentFragment: node, createElement: node };

// A vault in memory: notes at the top, notes in Work, and folders AI must not use.
function vault() {
  const hidden = [], byPath = new Map(), root = new TFolder('/');
  const add = (parent, x) => { x.parent = parent; parent.children.push(x); byPath.set(x.path, x); return x; };
  const parentOf = p => p.includes('/') ? byPath.get(p.slice(0, p.lastIndexOf('/'))) : root;
  const drop = x => { x.parent.children = x.parent.children.filter(c => c !== x); byPath.delete(x.path); };
  for (const d of ['Work', 'Private', 'Memory', '.hidden']) add(root, new TFolder(d));
  for (const f of ['Budget.md', 'Soup.md', 'Taken.md', 'photo.png', 'Work/Taken.md', 'Work/Filed.md', 'Private/x.md']) add(parentOf(f), new TFile(f));
  const app = {
    vault: {
      getRoot: () => root, getAbstractFileByPath: p => byPath.get(p) || null,
      getMarkdownFiles: () => [...byPath.values()].filter(f => f instanceof TFile && f.extension === 'md'),
      read: async f => 'About ' + f.basename, cachedRead: async f => 'About ' + f.basename,
      createFolder: async p => add(parentOf(p), new TFolder(p)), delete: async (f, force) => { if (f instanceof TFolder && !force) throw Error('EISDIR'); drop(f); },
      // As Obsidian on a computer: a folder is removed only recursively, and the list has the hidden files.
      adapter: { list: async p => ({ files: hidden.filter(h => h.startsWith(p + '/')), folders: [] }), rmdir: async (p, all) => { if (!all) throw Error('EISDIR'); drop(byPath.get(p)); } },
    },
    fileManager: { renameFile: async (f, to) => { drop(f); f.setPath(to); add(parentOf(to), f); } },
    metadataCache: { getFileCache: () => null },
  };
  return { app, root, byPath, hidden, get: p => byPath.get(p) };
}
const plugin = (v, extra = {}) => ({ app: v.app, s: { blocked: ['Private'], memory: {}, ai: {} }, lang: 'en', t: k => k, ...extra });
const menuTitles = fn => {
  const items = [];
  const menu = { addItem: f => { const it = { setTitle: t => (it.title = t, it), setIcon: () => it, onClick: r => (it.run = r, it), setDisabled: () => it, setSubmenu: () => menu }; items.push(it); f(it); return menu; }, addSeparator: () => menu };
  fn(menu); return items;
};
const NAME = '🧹 Clean up files';

test('2.81.0: in the menus of the top of the vault, and for files selected of every kind', () => {
  const v = vault(), p = plugin(v), titles = fn => menuTitles(fn).map(i => i.title);
  const item = menuTitles(m => ai.fnMenu(p, m, v.get('Budget.md'))).find(i => i.title === NAME);
  opened.length = 0; item.run();
  assert.equal(opened[0].kind, 'cleanup'); assert.equal(opened[0].folder, v.root);
  assert.ok(!titles(m => ai.fnMenu(p, m, v.get('Work/Filed.md'))).includes(NAME));
  assert.ok(titles(m => ai.fdMenu(p, m, v.root)).includes(NAME));
  assert.ok(titles(m => ai.fdMenu(p, m, v.get('Work'))).includes('🧹 Clean up the folder'));
  assert.ok(titles(m => ai.fsMenu(p, m, [v.get('photo.png')])).includes(NAME));
  // The files at the top, and those of the folders AI may read when asked.
  assert.deepEqual(ai.fdFiles(p, v.root).notes.map(f => f.path), ['Budget.md', 'photo.png', 'Soup.md', 'Taken.md']);
  assert.deepEqual(ai.fdFiles(p, v.root, null, true).notes.map(f => f.path), ['Budget.md', 'photo.png', 'Soup.md', 'Taken.md', 'Work/Filed.md', 'Work/Taken.md']);
});

test('2.81.0: which files that are not notes are empty', async () => {
  const empty = (name, text) => { const f = new TFile(name); f.stat = { size: text.length }; return ai.cuFileEmpty({ app: { vault: { cachedRead: async () => text } } }, f); };
  assert.equal(await empty('a.pdf', ''), true);
  assert.equal(await empty('a.canvas', '{"nodes":[],"edges":[]}'), true);
  assert.equal(await empty('a.canvas', '{}'), true);
  assert.equal(await empty('a.canvas', '{"nodes":[{"id":"1"}],"edges":[]}'), false);
  assert.equal(await empty('a.canvas', 'broken'), false);
  assert.equal(await empty('a.pdf', '{}'), false);
  assert.equal(await ai.cuFileEmpty({}, new TFile('a.pdf')), false, 'size unknown');
});

test('2.81.0: every text in every language', () => {
  for (const lang of LANGS) for (const k of ['fdCleanupTop', 'cuNoneFiles', 'cuEmptyFile', 'cuEmptyGroupFiles', 'cuJunkGroupFiles', 'cuWarnFiles', 'cuDoneFiles', 'cuDoneSystemFiles', 'cuEditedFiles']) {
    const s = ai.aiT({ lang }, k, { n: 7 });
    assert.ok(s && s !== k && !/…$/.test(s), lang + ' ' + k);
    if (/Done|Edited/.test(k)) assert.match(s, /7/, lang + ' ' + k);
  }
  assert.equal(ai.aiT({ lang: 'ja' }, 'fdCleanupTop'), 'ファイルをクリーンアップする');
});

test('2.81.0: a whole run: names alone sent, only empty files ticked, changed files kept', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-2810-')), log = path.join(dir, 'log.json');
  const v = vault(), p = plugin(v, { ai: { dir: path.join(dir, 'work'), procs: new Set(), jobs: new Map() } });
  Object.assign(p.s, { claude: FAKE, claudeAuth: 'auto' });
  const add = (name, size) => { const f = new TFile(name); f.stat = { size, mtime: 1 }; f.parent = v.root; v.root.children.push(f); v.byPath.set(name, f); return f; };
  const trashed = [];
  add('empty.pdf', 0); add('used.png', 0); add('asdf.png', 9); add('late.png', 9); v.get('photo.png').stat = { size: 9, mtime: 1 };
  p.app.metadataCache.resolvedLinks = { 'Budget.md': { 'used.png': 1 } };
  p.app.workspace = { iterateAllLeaves: fn => fn({ view: { file: v.get('asdf.png') } }) };
  p.app.vault.trash = async f => { trashed.push(f.path); };
  p.app.vault.getConfig = () => 'local';
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log;
  const list = ai.fdFiles(p, v.root).notes, rest = list.filter(f => f.stat?.size !== 0), idOf = n => String(rest.findIndex(f => f.name === n) + 1);
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ junk: [{ id: idOf('asdf.png'), reason: 'Random keys' }, { id: idOf('late.png'), reason: 'x' }] });
  try {
    opened.length = 0; notices.length = 0;
    const run = ai.cuRun(p, v.root, list);
    for (let i = 0; !opened.length && i < 400; i++) await new Promise(r => setTimeout(r, 20));
    const sent = JSON.parse(fs.readFileSync(log, 'utf8')).stdin;
    assert.ok(sent.includes('name="photo.png" file="true">'));
    assert.ok(!/About photo|empty\.pdf|Private/.test(sent));
    const { groups, resolve, warning } = opened[0];
    assert.match(warning, /only the name/);
    assert.deepEqual(groups.map(g => [g.heading, g.items.map(i => [i.label, i.checked, i.badge])]), [
      ['Empty files', [['empty.pdf', true, ''], ['used.png', false, 'linked from 1 notes']]],
      ['Files AI judged unneeded', [['asdf.png', false, 'open'], ['late.png', false, '']]]]);
    v.get('late.png').stat.mtime = 2;
    resolve(groups.flatMap(g => g.items));
    await run;
    assert.deepEqual(trashed, ['empty.pdf', 'used.png', 'asdf.png']);
    assert.match(notices.at(-1).message, /Moved 3 files[\s\S]*1 files were changed/);
  } finally { for (const k of ['MODE', 'LOG', 'OUTPUT']) delete process.env['FAKE_CLAUDE_' + k]; fs.rmSync(dir, { recursive: true, force: true }); }
});
