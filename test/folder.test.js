// Tests for Retitle and the AI actions on a folder (2.16.0). Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class TFile {
  constructor(path) { this.setPath(path); this.extension = path.split('.').pop(); }
  setPath(path) { this.path = path; this.name = path.split('/').pop(); this.basename = this.name.replace(/\.[^.]+$/, ''); }
}
class TFolder {
  constructor(path, children = []) { this.path = path; this.name = path.split('/').pop(); this.children = children; for (const c of children) c.parent = this; }
  isRoot() { return this.path === '/'; }
}
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder, TFile, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const main = require('../main.js');
const ai = main.aiInternals;

// A vault in memory: files by path, with their text.
function vault(files) {
  const text = new Map(), byPath = new Map();
  for (const [path, body] of Object.entries(files)) { const f = new TFile(path); text.set(f, body); byPath.set(path, f); }
  const app = {
    vault: {
      getAbstractFileByPath: path => byPath.get(path) || null,
      read: async f => text.get(f), cachedRead: async f => text.get(f),
      modify: async (f, d) => { text.set(f, d); },
      process: async (f, fn) => { const d = fn(text.get(f)); text.set(f, d); return d; },
    },
    fileManager: {
      renameFile: async (f, to) => { byPath.delete(f.path); f.setPath(to); byPath.set(to, f); },
    },
    metadataCache: { getFileCache: () => null },
  };
  return { app, text, byPath, p: { app, s: { blocked: ['Private'], memory: {}, ai: {} }, lang: 'en' } };
}

test('Folder (2.16.0): each item of the folder menu has the emoji of the same action in the editor menu', () => {
  assert.deepEqual(ai.FD_ACTIONS, ['tags', 'retitle', 'structure', 'summary', 'highlight', 'moc', 'organize', 'cleanup']);
  const same = { tags: 'ai-tags-links', retitle: 'ai-retitle', structure: 'ai-structure', summary: 'ai-summarize', highlight: 'ai-highlight', moc: 'ai-moc' };
  for (const k of ai.FD_ACTIONS) assert.ok(ai.FD_EMOJI[k], k + ' has an emoji');
  for (const [k, id] of Object.entries(same)) assert.equal(ai.FD_EMOJI[k], ai.AI_MENU_EMOJI[id], k);
  // The menu: one ✨ item, its submenu with every action, each name after its emoji.
  const titles = [];
  const menu = { addItem: fn => { const item = { setTitle: t => (titles.push(t), item), setIcon: () => item, onClick: () => item, setDisabled: () => item, setSubmenu: () => menu }; fn(item); return menu; }, addSeparator: () => menu };
  ai.fdMenu({ app: {}, s: { ai: {} }, lang: 'ja' }, menu, new TFolder('Notes'));
  assert.match(titles[0], /^✨ /);
  // 2.49.0: the actions on each note come first; the actions of a folder are last.
  assert.deepEqual(titles.slice(-ai.FD_ACTIONS.length).map(t => t.split(' ')[0]), ai.FD_ACTIONS.map(k => ai.FD_EMOJI[k]));
  assert.ok(titles.includes('✒️ タイトルを付け直す') && titles.includes('📂 フォルダを構造化する'));
  assert.ok(titles.every(t => !/…$/.test(t)), 'no ellipsis');
});

test('Folder: the notes of a folder, with subfolders when asked, without those AI cannot access or memory', () => {
  const { p } = vault({});
  const sub = new TFolder('Notes/Sub', [new TFile('Notes/Sub/c.md')]);
  const root = new TFolder('Notes', [new TFile('Notes/b.md'), new TFile('Notes/a.md'), new TFile('Notes/pic.png'), sub]);
  assert.deepEqual(ai.fdNotes(p, root, false).notes.map(f => f.path), ['Notes/a.md', 'Notes/b.md']);
  assert.deepEqual(ai.fdNotes(p, root, true).notes.map(f => f.path), ['Notes/a.md', 'Notes/b.md', 'Notes/Sub/c.md']);
  const top = new TFolder('/', [new TFolder('Private', [new TFile('Private/x.md')]), new TFolder('Memory', [new TFile('Memory/m.md')]), new TFile('y.md')]);
  const r = ai.fdNotes(p, top, true);
  assert.deepEqual(r.notes.map(f => f.path), ['y.md']);
  assert.equal(r.skipped, 2);
  const many = new TFolder('Big', Array.from({ length: 130 }, (_, i) => new TFile('Big/n' + String(i).padStart(3, '0') + '.md')));
  const m = ai.fdNotes(p, many, false);
  // 2.49.2: more than 100 notes and half the vault or more (here, the whole vault): none, and why.
  assert.equal(m.notes.length, 0); assert.equal(m.over, 130); assert.equal(m.total, 130);
});

test('Retitle: names usable as file names, not the current one, none when it is kept', () => {
  assert.equal(ai.fdSafeName(' a/b: c? [x] #y '), 'a b c x y');
  assert.equal(ai.fdSafeName('...hidden.'), 'hidden');
  assert.deepEqual(ai.rtTitles({ titles: ['Meeting notes', 'Q3 plan: budget', 'q3 plan  budget', ''] }, 'Meeting notes'), ['Q3 plan budget']);
  assert.deepEqual(ai.rtTitles({ keep: true, titles: ['Other'] }, 'x'), []);
  const r = ai.rtPrompt('Untitled', 'Body', 3);
  assert.match(r.system, /Propose 3 names/); assert.match(r.stdin, /<name>\nUntitled\n<\/name>/);
});

test('Retitle: the file is renamed, a first heading with its name follows, and undo puts both back', async () => {
  const { p, text, byPath } = vault({ 'Notes/Untitled.md': '---\ntags: [a]\n---\n# Untitled\n\nAbout the budget.\n', 'Notes/Taken.md': 'x' });
  const f = byPath.get('Notes/Untitled.md');
  new TFolder('Notes', [f, byPath.get('Notes/Taken.md')]);
  assert.equal(ai.rtPath(p, f, 'Taken'), null, 'a name another note has');
  await assert.rejects(ai.rtRename(p, f, 'Taken'));
  const undo = await ai.rtRename(p, f, 'Budget 2026');
  assert.equal(f.path, 'Notes/Budget 2026.md');
  assert.equal(text.get(f), '---\ntags: [a]\n---\n# Budget 2026\n\nAbout the budget.\n');
  assert.equal(await undo(), true);
  assert.equal(f.path, 'Notes/Untitled.md');
  assert.equal(text.get(f), '---\ntags: [a]\n---\n# Untitled\n\nAbout the budget.\n');
});

test('Folder: a note is written only when unchanged since it was read; undo only when unchanged since', async () => {
  const { p, text, byPath } = vault({ 'a.md': 'old' });
  const f = byPath.get('a.md');
  assert.equal(await ai.fdWrite(p, f, 'other', 'new'), null);
  assert.equal(text.get(f), 'old');
  const undo = await ai.fdWrite(p, f, 'old', 'new');
  assert.equal(text.get(f), 'new');
  text.set(f, 'new, edited');
  assert.equal(await undo(), false);
  assert.equal(text.get(f), 'new, edited');
  text.set(f, 'new');
  assert.equal(await undo(), true);
  assert.equal(text.get(f), 'old');
});

test('Organize the folder: the names, tags and beginnings of the notes, and the subfolders that exist', () => {
  const { p } = vault({});
  const folder = new TFolder('Notes', [new TFolder('Notes/Work'), new TFile('Notes/a.md')]);
  const r = ai.fdOrganizePrompt(ai.fdSubfolders(p, folder), [{ name: 'a', tags: ['x'], head: 'Hello' }]);
  assert.match(r.stdin, /<existing>\nWork\n<\/existing>/);
  assert.match(r.stdin, /## a\ntags: x\nHello/);
  assert.match(r.system, /at most one/);
});

test('Tags and links: the filtering is shared by the note and the folder', () => {
  assert.equal(typeof ai.aiTagsLinksPick, 'function');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /async function aiTagsLinksFinalize\(out,ctx\)\{\n  const P=ctx\.plugin,app=P\.app,file=ctx\.file,\{tags,links\}=aiTagsLinksPick\(out,ctx\);/);
});
