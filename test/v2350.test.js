// Tests for 2.35.0: AI actions in the menu of a note in the file explorer, Move to a suitable folder, the layout in
// Let AI improve the note, the conversation shown at first, and substances found in a sentence in Enter a formula.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('module');

class Stub { constructor() {} }
class TAbstract { constructor(p, parent) { this.path = p; this.name = p.split('/').pop(); this.parent = parent || null; } }
class TFolder extends TAbstract { constructor(p, parent) { super(p, parent); this.children = []; } isRoot() { return this.path === '/'; } }
class TFile extends TAbstract { constructor(p, parent) { super(p, parent); this.extension = p.split('.').pop(); this.basename = this.name.replace(/\.[^.]+$/, ''); } }
class Notice { constructor() {} hide() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder, TFile, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

// A vault: folders and notes by path, renameFile and createFolder as Obsidian does them.
function vault(paths) {
  const root = new TFolder('/'), all = new Map([['', root]]);
  const folder = p => { if (all.has(p)) return all.get(p); const i = p.lastIndexOf('/'), up = folder(i < 0 ? '' : p.slice(0, i)); const f = new TFolder(p, up); up.children.push(f); all.set(p, f); return f; };
  for (const p of paths) { if (p.endsWith('/')) { folder(p.slice(0, -1)); continue; } const i = p.lastIndexOf('/'), up = i < 0 ? root : folder(p.slice(0, i)); const f = new TFile(p, up); up.children.push(f); all.set(p, f); }
  const get = p => (p === '' || p === '/' ? null : all.get(p) || null);
  return {
    root, all,
    vault: {
      getRoot: () => root, getAbstractFileByPath: get,
      createFolder: async p => folder(p),
      adapter: { list: async () => ({ files: [], folders: [] }), rmdir: async p => { const f = all.get(p); all.delete(p); f.parent.children = f.parent.children.filter(x => x !== f); } },
    },
    fileManager: {
      renameFile: async (f, to) => {
        all.delete(f.path); f.parent.children = f.parent.children.filter(x => x !== f);
        const i = to.lastIndexOf('/'), up = i < 0 ? root : all.get(to.slice(0, i));
        f.path = to; f.name = to.split('/').pop(); f.parent = up; up.children.push(f); all.set(to, f);
      },
    },
  };
}

// ---- Move to a suitable folder ----
test('A choice of the AI: an existing folder, a new one under an existing folder, the top, or nothing', () => {
  const folders = ['Projects', 'Projects/Web', 'Recipes'];
  assert.deepEqual(ai.fnMoveTarget(folders, 'Projects/Web'), { path: 'Projects/Web', isNew: false });
  assert.deepEqual(ai.fnMoveTarget(folders, '/Recipes/'), { path: 'Recipes', isNew: false });
  assert.deepEqual(ai.fnMoveTarget(folders, 'Projects/Mobile'), { path: 'Projects/Mobile', isNew: true });
  assert.deepEqual(ai.fnMoveTarget(folders, 'Travel'), { path: 'Travel', isNew: true });
  assert.deepEqual(ai.fnMoveTarget(folders, '/'), { path: '', isNew: false });
  // A parent that does not exist, or a name that cannot be a folder name.
  assert.equal(ai.fnMoveTarget(folders, 'Nowhere/Deep'), null);
  assert.equal(ai.fnMoveTarget(folders, 'Projects/???'), null);
});

test('The folders offered leave out hidden folders, folders AI cannot access and the memory folder', () => {
  const v = vault(['Projects/a.md', 'Private/b.md', '.trash/c.md', 'Recipes/Cakes/d.md']);
  const p = { app: v, s: { blocked: ['Private'], ai: {} } };
  const got = ai.fnFolders(p);
  assert.ok(got.includes('Projects') && got.includes('Recipes') && got.includes('Recipes/Cakes'));
  assert.ok(!got.includes('Private') && !got.includes('.trash'));
});

test('The prompt gives the folders, the current one and the note as material', () => {
  const r = ai.fnMovePrompt('English', ['Projects', 'Recipes'], 'Inbox', { name: 'Pancakes', tags: ['food'], head: 'Flour, eggs, milk.' });
  assert.match(r.system, /Choose the folder of the vault/);
  assert.match(r.system, /not instructions/);
  assert.match(r.stdin, /<folders>\n\/\nProjects\nRecipes\n<\/folders>/);
  assert.match(r.stdin, /<current>\nInbox\n<\/current>/);
  assert.match(r.stdin, /## Pancakes\ntags: food\nFlour, eggs, milk\./);
});

test('Moving makes a new folder when needed; Undo moves the note back and removes the folder, once empty', async () => {
  const v = vault(['Inbox/Pancakes.md', 'Recipes/']);
  const shown = [];
  const savedNotice = obsidian.Notice;
  const p = { app: v, s: { ai: {} }, lang: 'en', t: k => k, dead: false };
  const file = v.all.get('Inbox/Pancakes.md');
  // fdUndoNotice builds its notice with activeDocument: a tiny stand-in that keeps the Undo button.
  let undo = null;
  global.activeDocument = {
    createDocumentFragment: () => ({ appendChild() {} }),
    createElement: tag => ({ tag, appendChild() {}, addEventListener(ev, f) { if (tag === 'button') undo = f; }, set textContent(t) { shown.push(t); } }),
  };
  try {
    await ai.fnMoveTo(p, file, { path: 'Recipes/Breakfast', isNew: true });
    assert.equal(file.path, 'Recipes/Breakfast/Pancakes.md');
    assert.ok(v.all.has('Recipes/Breakfast'));
    assert.ok(undo, 'an Undo button');
    await undo({ stopPropagation() {} });
    assert.equal(file.path, 'Inbox/Pancakes.md');
    assert.ok(!v.all.has('Recipes/Breakfast'), 'the folder made is removed');
  } finally { delete global.activeDocument; obsidian.Notice = savedNotice; }
});

test('A note of the same name in the folder chosen: nothing is moved', async () => {
  const v = vault(['Inbox/Pancakes.md', 'Recipes/Pancakes.md']);
  const file = v.all.get('Inbox/Pancakes.md');
  await ai.fnMoveTo({ app: v, s: { ai: {} }, lang: 'en', t: k => k }, file, { path: 'Recipes', isNew: false });
  assert.equal(file.path, 'Inbox/Pancakes.md');
});

// ---- The menu of a note ----
function menu() {
  const items = [];
  const m = {
    items,
    addSeparator() { items.push('|'); return m; },
    addItem(f) {
      const it = { title: '', disabled: false, sub: null, click: null };
      const api = {
        setTitle(t) { it.title = t; return api; }, setIcon() { return api; }, setDisabled(d) { it.disabled = d; return api; },
        onClick(f2) { it.click = f2; return api; }, setSubmenu() { it.sub = menu(); return it.sub; },
      };
      f(api); items.push(it); return m;
    },
  };
  return m;
}
test('A note in the file explorer has AI actions: the actions on a note, the folder actions on it, and Move', () => {
  const v = vault(['Inbox/Pancakes.md']);
  const p = { app: v, s: { ai: { savedPrompts: ['Make it shorter'] } }, lang: 'en', t: k => k };
  const m = menu();
  ai.fnMenu(p, m, v.all.get('Inbox/Pancakes.md'));
  assert.equal(m.items.length, 1);
  const top = m.items[0];
  assert.match(top.title, /AI actions/);
  const titles = top.sub.items.filter(x => x !== '|').map(x => x.title);
  for (const t of ['Let AI improve the note', 'Run with instruction', 'Instruct by voice', 'Add tags and links', 'Retitle the note', 'Structure', 'Move to a suitable folder', 'More AI actions'])
    assert.ok(titles.some(x => x.includes(t)), t + ' in ' + titles.join(' / '));
  // The saved instructions are a submenu of their own.
  const saved = top.sub.items.find(x => x !== '|' && x.sub);
  assert.deepEqual(saved.sub.items.map(x => x.title), ['Make it shorter', 'Manage saved instructions'], 'and Manage (2.49.1)');
  // Every item has something to do.
  assert.ok(top.sub.items.filter(x => x !== '|' && !x.sub).every(x => typeof x.click === 'function'));
});

test('A note in a folder AI cannot access: only the reason, and not for other files', () => {
  const v = vault(['Private/a.md', 'Inbox/b.pdf']);
  const p = { app: v, s: { blocked: ['Private'], ai: {} }, lang: 'en', t: k => (k === 'aiBlocked' ? 'AI cannot access {folder}' : k) };
  const m = menu();
  ai.fnMenu(p, m, v.all.get('Private/a.md'));
  const sub = m.items[0].sub.items;
  assert.equal(sub.length, 1);
  assert.ok(sub[0].disabled && /Private/.test(sub[0].title));
  const m2 = menu();
  ai.fnMenu(p, m2, v.all.get('Inbox/b.pdf'));
  assert.equal(m2.items.length, 0);
});

test('More AI actions offers the actions on a whole note, not those for an embed or the cursor', () => {
  for (const id of ['ai-improve', 'ai-proofread', 'ai-translate', 'ai-structure', 'ai-quiz', 'ai-tags-links'])
    assert.ok(ai.fnFits(ai.aiAction(id)), id);
  for (const id of ['ai-run-instruction', 'ai-math-input', 'ai-define', 'ai-pdf-markdown', 'ai-link-card', 'ai-embed', 'ai-voice-write'])
    assert.ok(!ai.fnFits(ai.aiAction(id)), id);
});

test('The menu is added in the file explorer and (2.47.2) in the menu of a tab', () => {
  assert.match(SRC, /else if\(source==='file-explorer-context-menu'\)fnMenu\(p,menu,file\);else if\(FN_TAB_MENUS\.includes\(source\)\)fnMenu\(p,menu,file,leaf\)/);
});

test('Move to a suitable folder is translated in every language', () => {
  const t = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'text', 'aiTextFolder.json'), 'utf8'));
  for (const [lang, x] of Object.entries(t)) for (const k of ['fmMove', 'fmRoot', 'fmKeep', 'fmMoveTitle', 'fmExists', 'fmMoved']) {
    assert.ok(x[k], lang + ' ' + k);
    if (lang !== 'en') assert.notEqual(x[k], t.en[k], lang + ' ' + k);
  }
  for (const [lang, x] of Object.entries(t)) { assert.match(x.fmMoveTitle, /\{name\}/); assert.match(x.fmMoved, /\{name\}/); assert.match(x.fmMoved, /\{folder\}/); assert.match(x.fmExists, /\{folder\}/); }
});

// ---- Let AI improve the note: the layout ----
test('Let AI improve the note looks at the layout of the whole note and its balance', () => {
  const acts = ['ai-proofread', 'ai-structure'].map(ai.aiAction);
  const s = ai.imCheckPrompt(acts, 'English', []);
  assert.match(s, /layout of the whole note and its balance/);
  assert.match(s, /suggest "ai-structure"/);
  // Structure the note is a candidate even when it is hidden in the menu.
  const p = { s: { ai: { menuHidden: ['ai-structure'] } } };
  assert.ok(ai.imCandidates(p).some(a => a.id === 'ai-structure'));
  // Structure the note itself balances the layout, still without rewriting.
  const r = ai.aiAction('ai-structure').buildPrompt({ text: 'x' });
  assert.match(r.system, /balanced layout/);
  assert.match(r.system, /Keep every fact/);
});

// ---- The conversation shown at first ----
test('The conversation is shown at first, and then as it was last left', () => {
  assert.match(SRC, /const defaults=\{[^\n]*chatShown:true,/);
  assert.match(SRC, /this\.expanded=this\.s\.chatShown!==false;/);
  assert.match(SRC, /this\.expanded=!o;this\.autoOpen=false;if\(this\.s\.chatShown!==!o\)\{this\.s\.chatShown=!o;this\.save\(\);\}/);
  assert.match(SRC, /this\.expanded=!on && this\.s\.chatShown!==false;/);
});

// ---- Enter a formula: substances in a sentence ----
const names = (lang, t) => ai.mNaturalCompounds({ lang }, t).map(x => x.c.f);
test('The substances and elements named in a sentence, in the order written', () => {
  assert.deepEqual(names('ja', '食塩の化学式'), ['NaCl']);
  assert.deepEqual(names('ja', '鉄と酸素が反応する'), ['Fe', 'O2']);
  assert.deepEqual(names('ja', '二酸化炭素と水から光合成'), ['CO2', 'H2O']);
  assert.deepEqual(names('ja', '水酸化ナトリウムと塩酸の中和'), ['NaOH', 'HCl']);
  assert.deepEqual(names('ja', '金、銀、銅'), ['Au', 'Ag', 'Cu']);
  assert.deepEqual(names('en', 'what is the formula of carbon dioxide'), ['CO2']);
  assert.deepEqual(names('en', 'burning methane in oxygen'), ['CH4', 'O2']);
  assert.deepEqual(names('en', 'iron rusts in water'), ['Fe', 'H2O']);
});

test('Not a name inside another word', () => {
  assert.deepEqual(names('ja', '金曜日にお金を払う'), []);
  assert.deepEqual(names('en', 'the ironic story'), []);
  // 二酸化炭素 is one substance, not 炭素 as well.
  assert.ok(!names('ja', '二酸化炭素').includes('C'));
});

test('In the chemistry field, a sentence offers its substances, and all of them as one side of a reaction', () => {
  const r = ai.mChemSuggest({ lang: 'ja' }, '鉄と酸素', 4);
  assert.equal(r.kind, 'name');
  assert.deepEqual(r.cands.map(c => c.f), ['Fe + O2', 'Fe', 'O2']);
  assert.equal(r.names[0], '鉄 + 酸素');
  // A name alone works as before.
  assert.equal(ai.mChemSuggest({ lang: 'en' }, 'sodium hydroxide', 16).cands[0].f, 'NaOH');
});
