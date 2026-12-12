// Tests for 2.47.2: the AI actions of a note in the menu of its tab.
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

// A tab with a note open in an editor.
function tab(file, name) {
  const doc = '---\ntags: x\n---\nBody of ' + name + '\n';
  const editor = { getValue: () => doc, offsetToPos: o => o, setSelection(a, b) { this.sel = [a, b]; }, focus() {}, getSelection: () => doc.slice(15), getCursor: () => 15, listSelections: () => [] };
  return { name, view: { file, editor, getViewType: () => 'markdown', getMode: () => 'source' } };
}

test('2.47.2: the menu of a tab, in the editor area and in a sidebar', () => {
  assert.deepEqual(ai.FN_TAB_MENUS, ['tab-header', 'sidebar-context-menu']);
  assert.match(SRC, /on\('file-menu',\(menu,file,source,leaf\)=>\{if\(file instanceof TFolder\)fdMenu\(p,menu,file\);else if\(source==='file-explorer-context-menu'\)fnMenu\(p,menu,file\);else if\(FN_TAB_MENUS\.includes\(source\)\)fnMenu\(p,menu,file,leaf\);\}\)\);/);
  // Every action of the menu goes to the tab right-clicked.
  const menu = SRC.slice(SRC.indexOf('function fnMenu(p,menu,file,tab){'), SRC.indexOf('function fnMenu(p,menu,file,tab){') + 3000);
  assert.equal((menu.match(/fnRun\(p,file,/g) || []).length, 6);
  assert.equal((menu.match(/fnRun\(p,file,[^\n]*?,tab\)/g) || []).length, 6, 'with 2.49.0’s actions');
});

test('2.47.2: the action runs in the tab right-clicked, even when the note is open in another tab too', async () => {
  const file = { path: 'a.md' }, first = tab(file, 'first'), second = tab(file, 'second');
  let active = null;
  const p = { app: { workspace: { getLeavesOfType: () => [first, second], setActiveLeaf: l => { active = l; }, getLeaf: () => { throw Error('no new tab'); } } } };
  let o = await ai.fnOpen(p, file, second);
  assert.equal(active, second);
  assert.equal(o.editor, second.view.editor);
  assert.deepEqual(second.view.editor.sel, [16, 31], 'the text without its properties');
  // From the file explorer, or a tab of another note: the first tab with the note.
  o = await ai.fnOpen(p, file, null);
  assert.equal(active, first);
  o = await ai.fnOpen(p, file, tab({ path: 'b.md' }, 'other'));
  assert.equal(active, first);
});
