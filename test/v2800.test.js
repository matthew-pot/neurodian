// Tests for 2.80.0: Organize for the files in no folder yet, those at the top of the vault.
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
const NAME = '📂 Sort files into folders';

test('2.80.0: in the menu of a note at the top of the vault, not of a note in a folder', () => {
  const v = vault(), p = plugin(v);
  const item = menuTitles(m => ai.fnMenu(p, m, v.get('Budget.md'))).find(i => i.title === NAME);
  assert.ok(item);
  assert.ok(!menuTitles(m => ai.fnMenu(p, m, v.get('Work/Filed.md'))).some(i => i.title === NAME));
  // It opens the start window on every unfiled file, not only the one right-clicked.
  opened.length = 0; item.run();
  assert.equal(opened[0].kind, 'organize'); assert.equal(opened[0].folder, v.root); assert.equal(opened[0].chosen, undefined);
  assert.deepEqual(ai.fdFiles(p, v.root).notes.map(f => f.path), ['Budget.md', 'photo.png', 'Soup.md', 'Taken.md']);
});

test('2.80.0: the menu of the top of the vault names it so; that of a folder is as before', () => {
  const v = vault(), p = plugin(v);
  const top = menuTitles(m => ai.fdMenu(p, m, v.root)).map(i => i.title), work = menuTitles(m => ai.fdMenu(p, m, v.get('Work'))).map(i => i.title);
  assert.ok(top.includes(NAME) && !top.includes('📂 Organize the folder'));
  assert.ok(work.includes('📂 Organize the folder') && !work.includes(NAME));
});

test('2.80.0: every language has the name, without an ellipsis', () => {
  const seen = new Set();
  for (const lang of LANGS) { const s = ai.aiT({ lang }, 'fdOrganizeTop'); assert.ok(s && s !== 'fdOrganizeTop' && !/…$/.test(s), lang); seen.add(s); }
  assert.equal(seen.size, LANGS.length);
  assert.equal(ai.aiT({ lang: 'ja' }, 'fdOrganizeTop'), 'ファイルをフォルダに分ける');
});

test('2.80.0: a whole run: what is sent, only allowed folders proposed, notes moved, all undone', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-2800-')), log = path.join(dir, 'log.json');
  const v = vault(), p = plugin(v, { ai: { dir: path.join(dir, 'work'), procs: new Set(), jobs: new Map() } });
  Object.assign(p.s, { claude: FAKE, claudeAuth: 'auto' });
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log;
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ folders: [
    { name: 'Private', notes: ['Budget'] }, { name: 'Memory', notes: ['Soup'] },
    { name: 'Work', notes: ['Budget', 'Taken', 'Filed'] }, { name: 'Recipes', notes: ['Soup.md', 'photo.png'] }] });
  try {
    opened.length = 0; notices.length = 0;
    const run = ai.fdOrganize(p, v.root, ai.fdFiles(p, v.root).notes);
    while (!opened.length) { const early = await Promise.race([run.then(() => true), new Promise(r => setTimeout(r, 20))]); assert.ok(!early || opened.length, 'ended early: ' + notices.map(n => n.message).join(' | ')); }
    const sent = JSON.parse(fs.readFileSync(log, 'utf8')).stdin;
    assert.match(sent, /<existing>\nWork\n<\/existing>/);
    assert.match(sent, /## photo\.png/, 'a file that is not a note: its name alone');
    assert.ok(!/Filed|Private|Memory|About photo/.test(sent), 'neither filed notes nor closed folders are sent');
    const { groups, resolve } = opened[0];
    assert.deepEqual(groups.map(g => [g.heading, g.items.map(i => i.label)]), [['📁 Work', ['Budget', 'Taken']], ['📁 Recipes — new', ['Soup', 'photo.png']]]);
    resolve(groups.flatMap(g => g.items));
    await run;
    // Work already has a note called Taken: that one stays where it was.
    assert.ok(v.get('Work/Budget.md') && v.get('Recipes/Soup.md') && v.get('Recipes/photo.png') && v.get('Taken.md') && !v.get('Budget.md'));
    const box = notices.at(-1).message.children[0];
    assert.match(box.children[0].textContent, /Moved 3 files[\s\S]*1 files were not moved/);
    await box.children[1].onclick({ stopPropagation() {} });
    assert.ok(v.get('Budget.md') && v.get('Soup.md') && v.get('photo.png') && !v.get('Recipes'), 'the files are back and the new folder is gone');
    assert.equal(notices.at(-1).message, 'Undone: 3', 'the folder is not counted, and nothing is said to be edited');
  } finally { for (const k of ['MODE', 'LOG', 'OUTPUT']) delete process.env['FAKE_CLAUDE_' + k]; fs.rmSync(dir, { recursive: true, force: true }); }
});

test('2.80.0: several files selected: Organize for every kind, the other actions for notes', () => {
  const v = vault(), p = plugin(v), titles = files => menuTitles(m => ai.fsMenu(p, m, files)).map(i => i.title);
  // No note among them: only Organize (2.81.0: and Clean up). Before, no menu at all.
  assert.deepEqual(titles([v.get('photo.png'), v.get('Work')]), ['✨ AI actions', NAME, '🧹 Clean up files']);
  const mixed = titles([v.get('photo.png'), v.get('Budget.md')]);
  assert.ok(mixed.includes(NAME) && mixed.includes('✒️ Retitle the note'));
  // Files of two folders: not Organize; folders alone: nothing.
  assert.ok(!titles([v.get('photo.png'), v.get('Work/Filed.md')]).some(t => t.startsWith('📂')));
  assert.deepEqual(titles([v.get('Work')]), []);
  const r = ai.fdFiles(p, v.root, [v.get('photo.png'), v.get('Budget.md'), v.get('Work'), v.get('Private/x.md')]);
  assert.deepEqual([r.notes.map(f => f.path), r.others, r.folders, r.skipped], [['Budget.md', 'photo.png'], 1, 1, 1]);
});

test('2.80.0: the texts for files in every language', () => {
  for (const lang of LANGS) for (const k of ['fdCountFiles', 'fsFolders', 'fdSendNames', 'fdMovedFiles', 'fdClashFiles']) assert.match(ai.aiT({ lang }, k, { n: 7 }), /7/, lang + ' ' + k);
  for (const lang of LANGS) assert.notEqual(ai.aiT({ lang }, 'fsChosenFiles'), 'fsChosenFiles', lang);
});

test('2.80.0: undoing a move removes the folder made, unless a hidden file is in it', async () => {
  for (const keep of [false, true]) {
    const v = vault(), p = plugin(v);
    notices.length = 0;
    await ai.fnMoveTo(p, v.get('Soup.md'), { path: 'Recipes', isNew: true });
    if (keep) v.hidden.push('Recipes/.secret');
    await notices.at(-1).message.children[0].children[1].onclick({ stopPropagation() {} });
    assert.ok(v.get('Soup.md'));
    assert.equal(!!v.get('Recipes'), keep);
    assert.equal(notices.at(-1).message, 'Undone: 1');
  }
});
