// Tests for 2.78.0: AI actions on a block right-clicked in reading view, on the whole note from a command there, and in
// Obsidian's Web viewer. Run: node --test test/v2780.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class MarkdownView {}
class ItemView {}
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView, Menu: Stub, MarkdownView,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, sanitizeHTMLToDom: h => h, htmlToMarkdown: h => String(h).replace(/<[^>]+>/g, ''),
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const main = require('../main.js'), ai = main.aiInternals, { AI_ACTIONS } = main.revjInternals;
globalThis.window ||= globalThis;
const act = id => AI_ACTIONS.find(a => a.id === id);
const plugin = (over = {}) => ({ lang: 'en', t: k => k, s: { ai: { ...ai.aiDefaults, savedPrompts: ['Three points'] } }, save() {}, ...over });

// ---- Reading view ----
const DOC = '---\ntags: [x]\n---\n# Title\n\nFirst **bold** here.\n\n- same\n    - same\n- other\n';
function readView(doc = DOC) {
  const box = { contains: () => true };
  const sel = [];
  const editor = {
    getValue: () => doc, offsetToPos: o => o, posToOffset: o => o, getLine: n => doc.split('\n')[n], sel,
    setSelection(a, b) { sel.push([a, b]); }, setCursor(a) { sel.push([a, a]); }, listSelections: () => [{ anchor: 0, head: 0 }],
  };
  return Object.assign(new MarkdownView(), { file: {}, editor, getMode: () => 'preview', containerEl: { ownerDocument: { getSelection: () => null } },
    previewMode: { containerEl: box, renderer: { getSectionInfo: e => e.info } } });
}
// A node of a section; li: the text of the list item it is in and the line Obsidian notes on it.
const node = (lineStart, lineEnd, li) => {
  const n = { nodeType: 1, info: { lineStart, lineEnd }, closest: () => null };
  if (li) n.closest = s => s === 'li' ? { getAttribute: () => li.line, cloneNode: () => ({ querySelectorAll: () => [], textContent: li.text }) } : null;
  return n;
};

test('a right-click in reading view works on the block under it', () => {
  const v = readView(), t = ai.ndReadBlock(v, node(5, 5));
  assert.equal(t.text, 'First **bold** here.');
  assert.ok(t.ok && t.read && t.sel && t.block);
  assert.equal(DOC.slice(t.from, t.to), t.text);
  assert.equal(ai.ndReadBlock(v, { nodeType: 1, info: null, closest: () => null }), null, 'not in a block');
  assert.equal(ai.ndReadBlock(v, node(0, 2)), null, 'not in the properties');
});

test('the item of a list right-clicked, also when another has the same text, or its line is not known', () => {
  const v = readView();
  assert.equal(ai.ndReadBlock(v, node(7, 9, { line: '0', text: 'same' })).text, '- same');
  assert.equal(ai.ndReadBlock(v, node(7, 9, { line: '1', text: 'same' })).text, '    - same');
  assert.equal(ai.ndReadBlock(v, node(7, 9, { line: null, text: 'other' })).text, '- other');
  assert.equal(ai.ndReadBlock(v, node(7, 9, { line: '0', text: 'other' })).text, '- other', 'the text decides when the line is wrong');
  assert.equal(ai.ndReadBlock(v, node(7, 9, { line: '0', text: 'not there' })).text, '- same\n    - same\n- other', 'else the list');
});

test('tools opened from that menu get the cursor in the block, not the block selected', () => {
  const v = readView(), tg = ai.ndReadBlock(v, node(5, 5));
  const last = ai.ndReadLast({ ndReadRange: { view: v, tg, at: Date.now() } }, v);
  assert.deepEqual([last.from, last.to], [tg.to, tg.to]);
  for (const id of ['ai-latest', 'ai-debug', 'ai-define', 'ai-embed']) assert.equal(ai.ndReadAtCursor(act(id)), true, id);
  for (const id of ['ai-translate', 'ai-prompt', 'ai-summarize']) assert.equal(ai.ndReadAtCursor(act(id)), false, id);
});

test('commands in reading view with nothing selected: on the whole note, but not what needs a place in it', () => {
  for (const id of ['ai-prompt', 'ai-translate', 'ai-summarize', 'ai-explain', 'ai-latest', 'ai-papers', 'ai-highlight']) assert.equal(ai.ndReadNoteOk(act(id)), true, id);
  for (const id of ['ai-run-instruction', 'ai-run-instruction-replace', 'ai-code', 'ai-map', 'ai-link-card', 'ai-math-input', 'ai-score', 'ai-embed']) assert.equal(ai.ndReadNoteOk(act(id)), false, id);
  const v = readView(), p = { app: { workspace: { getActiveViewOfType: () => v } } }, runs = [];
  const c = ai.ndAnyModeCmd(p, { id: 'x', name: 'x', editorCheckCallback: checking => { runs.push(checking); return true; } }, act('ai-translate'));
  assert.equal(c.checkCallback(true), true);
  assert.ok(v.editor.sel.every(([a, b]) => a === b), 'asking whether it can run selects nothing in the hidden editor');
  c.checkCallback(false);
  assert.deepEqual(runs, [false]);
  const [a, b] = v.editor.sel.at(-1);
  assert.equal(DOC.slice(a, b), DOC.slice(DOC.indexOf('# Title')));
  assert.equal(ai.ndAnyModeCmd(p, { id: 'y', name: 'y', editorCallback() {}, ndCan: () => false }, act('ai-prompt')).checkCallback(true), false, 'a saved instruction that is not there');
  const empty = readView('---\na: 1\n---\n'), q = { app: { workspace: { getActiveViewOfType: () => empty } } };
  assert.equal(ai.ndAnyModeCmd(q, { id: 'z', name: 'z', editorCallback() {} }, act('ai-translate')).checkCallback(true), false, 'an empty note');
});

// ---- Web viewer ----
function webView(over = {}) {
  const asked = [];
  const v = Object.assign(new ItemView(), { getViewType: () => 'webviewer', title: 'Tea & Water', mode: 'webview', leaf: {}, asked,
    webview: { getURL: () => 'https://example.com/tea', executeJavaScript: async c => { asked.push(c); return over.answer?.(c) ?? ''; } } });
  return Object.assign(v, over.view);
}
const labels = i => i.submenu.map(x => x.label || '|');

test('the page menu: the text selected and the page, with the emoji of each action', () => {
  const p = plugin(), items = ai.ndWebMenuItems(p, webView(), 'some words');
  assert.deepEqual(items.map(i => i.label), ['✨ AI action', '✨ AI action on this page']);
  assert.equal(ai.ndWebMenuItems(p, webView(), '').length, 1);
  assert.ok(labels(items[0]).some(l => l.startsWith('🌐 ')));
  assert.ok(labels(items[0]).some(l => l.startsWith('📖 ')) && !labels(items[1]).some(l => l.startsWith('📖 ')), 'a page is not looked up');
  assert.deepEqual(labels(items[1]).slice(-2), ['|', '🔖 Three points']);
});

test('text of a web page is never run as an instruction', () => {
  assert.ok(!ai.ND_WEB_ACTIONS().includes('ai-run-instruction'));
  assert.equal(ai.ndWebCmd(plugin(), {}, act('ai-run-instruction'), webView(), true), false);
  assert.equal(ai.ndWebCmd(plugin(), {}, act('ai-translate'), webView(), true), true);
  assert.equal(ai.ndWebCmd(plugin(), {}, undefined, webView(), true), false);
});

test('only on a page of the web', () => {
  const p = v => ({ app: { workspace: { getActiveViewOfType: () => v } } }), v = webView();
  assert.equal(ai.ndWebActive(p(v)), v);
  assert.equal(ai.ndWebActive(p(webView({ view: { webview: { getURL: () => 'about:blank', executeJavaScript() {} } } }))), null);
  assert.equal(ai.ndWebActive(p(Object.assign(new ItemView(), { getViewType: () => 'webviewer' }))), null, 'Obsidian changed it');
  assert.equal(ai.ndWebActive(p(null)), null);
});

test('the items join the next system menu only, also when another plugin does the same', async () => {
  const built = [], remote = { Menu: { buildFromTemplate: t => { built.push(t.map(x => x.label || '|')); return { popup() {} }; } } }, host = { remote };
  assert.equal(ai.ndWebAddItem(host, [{ label: 'A' }]), true);
  // Another plugin, called after: it takes what it finds, and puts that back.
  const found = host.remote;
  host.remote = Object.create(found, { Menu: { value: { buildFromTemplate: t => found.Menu.buildFromTemplate([...t, { label: 'B' }]) } } });
  host.remote.Menu.buildFromTemplate([{ label: 'Copy' }]);
  host.remote = found;
  host.remote.Menu.buildFromTemplate([{ label: 'Other' }]);
  assert.deepEqual(built, [['Copy', 'B', '|', 'A'], ['Other']]);
  await new Promise(r => setTimeout(r, 5));
  assert.equal(host.remote, remote, 'put back');
  assert.equal(ai.ndWebAddItem(undefined, [{}]), false);
  assert.equal(ai.ndWebAddItem({ remote: {} }, [{}]), false);
});

test('nothing in a text field', () => {
  const v = webView(), remote = { Menu: { buildFromTemplate() {} } }, before = globalThis.electron;
  globalThis.electron = { remote };
  try {
    const p = plugin({ app: { workspace: { iterateAllLeaves: f => f({ view: v }) } } });
    ai.ndWebContextMenu(p, { type: 'context-menu', target: v.webview, params: { selectionText: 'secret', isEditable: true } });
    assert.equal(globalThis.electron.remote, remote);
    ai.ndWebContextMenu(p, { type: 'context-menu', target: v.webview, params: { selectionText: 'words' } });
    assert.notEqual(globalThis.electron.remote, remote);
  } finally { globalThis.electron = before; }
});

test('the text of a page: its article, else all its text; never more than the limit', async () => {
  const before = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, text: async () => 'LIB' });
  try {
    const article = '<p>' + 'word '.repeat(100) + '</p>';
    assert.match(await ai.ndWebPageText(webView({ answer: c => c.startsWith('LIB') ? article : 'menu' })), /^word word/);
    assert.equal(await ai.ndWebPageText(webView({ answer: c => c.startsWith('LIB') ? '' : 'All of the page' })), 'All of the page');
    assert.equal(await ai.ndWebPageText(webView({ answer: c => c.startsWith('LIB') ? { evil: 1 } : 42 })), '');
    assert.equal((await ai.ndWebPageText(webView({ answer: () => 'a'.repeat(300000) }))).length, 200000);
  } finally { globalThis.fetch = before; }
  assert.equal(ai.ndWebExcerpt('# Head\n\n![x](y) A [link](https://x) here'), 'Head A link here');
  assert.equal(Array.from(ai.ndWebExcerpt('あ'.repeat(500))).length, 201);
});

test('the memo note of a page is found by its address, and made where Obsidian puts new notes', async () => {
  const notes = [], made = [];
  const app = { vault: { getMarkdownFiles: () => notes, getAbstractFileByPath: () => ({}), create: async (path, text) => { made.push([path, text]); return { path }; } },
    metadataCache: { getFileCache: f => ({ frontmatter: f.fm }) }, fileManager: { getNewFileParent: () => ({ path: '/' }) } };
  app.vault.getAbstractFileByPath = () => null;
  const p = plugin({ app }), file = ai.ndWebSel(webView(), '').file;
  await ai.ndMemoNote(p, file);
  assert.equal(made[0][0], 'Tea & Water memo.md');
  assert.match(made[0][1], /source: neurodian-memo\nof: "https:\/\/example\.com\/tea"/);
  const mine = { fm: { source: 'neurodian-memo', of: 'https://example.com/tea' } };
  notes.push({ fm: { source: 'neurodian-memo', of: 'https://example.com/other' } }, mine);
  assert.equal(await ai.ndMemoNote(p, file), mine);
});
