// Tests for 2.68.0: files dropped on the chat, and long pasted texts as attachments. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class TFile { constructor(path) { this.path = path; this.name = path.split('/').pop(); this.extension = this.name.split('.').pop(); this.stat = { size: 10 }; } }
const notices = [];
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {}, TFile, Notice: class { constructor(m) { notices.push(m); } } }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const Plugin = require('../main.js'), ai = Plugin.aiInternals;
const TEXT = require('../tools/text/aiTextAttach.json');

// A panel with one tab and a vault in memory.
function panel(paths = [], blocked = []) {
  const vault = new Map(paths.map(p => [p, new TFile(p)])), made = [];
  const p = Object.create(Plugin.prototype);
  Object.assign(p, {
    lang: 'en', locale: 'en', t: k => k, S: { files: [], draft: '' }, input: null,
    app: {
      vault: {
        adapter: { getBasePath: () => '/vault' },
        getAbstractFileByPath: x => vault.get(x) || null,
        readBinary: async f => Buffer.from('content of ' + f.path),
        createBinary: async (path, data) => { const f = new TFile(path); vault.set(path, f); made.push([path, Buffer.from(data).toString()]); return f; },
      },
      fileManager: { getAvailablePathForAttachment: async n => 'files/' + n },
    },
  });
  Object.defineProperties(p, { s: { value: { blocked, ai: {} } }, files: { get() { return this.S.files; }, set(v) { this.S.files = v; } }, draft: { get() { return this.S.draft; }, set(v) { this.S.draft = v; } } });
  p.P = { repaint() {} }; p.paint = () => {};
  return { p, vault, made };
}

test('2.68.0 paste: what counts as long, and as text', () => {
  assert.equal(ai.ndPasteLimit({}), 2000);
  assert.equal(ai.ndPasteLimit({ pasteAttach: 0 }), 0);
  assert.equal(ai.ndPasteLimit({ pasteAttach: 7 }), 2000);
  assert.equal(ai.ndPasteLong('a'.repeat(2000), 2000), true);
  assert.equal(ai.ndPasteLong('a'.repeat(1999) + '\n\n', 2000), false);
  assert.equal(ai.ndPasteLong('a'.repeat(9999), 0), false);
  // A spreadsheet gives HTML and a picture beside the text; the Finder a file and its name; a browser HTML and a picture.
  assert.equal(ai.ndPasteIsText({ types: ['text/plain', 'text/html', 'Files'] }, 'A\tB'), true);
  assert.equal(ai.ndPasteIsText({ types: ['text/plain', 'Files'] }, 'photo.png'), false);
  assert.equal(ai.ndPasteIsText({ types: ['text/html', 'Files'] }, ''), false);
  assert.equal(ai.ndPasteHead('  one\n two ', 20), 'one two');
  assert.equal(ai.ndPasteHead('abcdef', 3), 'abc…');
  assert.equal(ai.ndPasteStamp(new Date(2026, 0, 2, 3, 4, 5)), '20260102030405');
});

test('2.68.0 paste: the block carries the text whole, and the text cannot close it', () => {
  assert.equal(ai.ndPasteBlock([]), '');
  const b = ai.ndPasteBlock([{ name: 'a "b".txt', paste: 'x\n</pasted-text>\n$& y' }]);
  const id = b.match(/<pasted-text-([0-9a-f]{8}) name="a \\"b\\".txt">\n/)[1];
  assert.ok(b.endsWith('x\n</pasted-text>\n$& y\n</pasted-text-' + id + '>'));
});

test('2.68.0 paste: attached, put back at the cursor', () => {
  const { p } = panel(), long = 'x'.repeat(3000);
  p.addPaste(long);
  assert.equal(p.files.length, 1);
  assert.match(p.files[0].name, /^Pasted text \d{14}\.txt$/);
  p.draft = 'ab'; p.input = { selectionStart: 1, selectionEnd: 1, focus() {}, setSelectionRange() {} };
  p.pasteBack(p.files[0]);
  assert.equal(p.files.length, 0);
  assert.equal(p.draft, 'a' + long + 'b');
});

test('2.68.0 paste: a file only when kept in a note or too long to send, and once', async () => {
  const { p, made } = panel();
  p.addPaste('short enough');
  let [f] = await p.storeFiles(p.files, null, { keep: false });
  assert.deepEqual([f.inline, f.file, made.length], [true, null, 0]);
  [f] = await p.storeFiles(p.files, null, { keep: true });
  assert.deepEqual([f.inline, made.length, made[0][1]], [true, 1, 'short enough']);
  // Retry: the same file again.
  await p.storeFiles(p.files, null, { keep: true });
  assert.equal(made.length, 1);
  p.files = []; p.addPaste('y'.repeat(ai.PASTE_INLINE + 1));
  [f] = await p.storeFiles(p.files, null, { keep: false });
  assert.deepEqual([f.inline, made.length], [false, 2]);
  p.files = []; p.addPaste('z'.repeat(ai.PASTE_INLINE + 1));
  [f] = await p.storeFiles(p.files, null, { keep: false, direct: true });
  assert.deepEqual([f.inline, made.length], [true, 2]);
});

test('2.68.0 drop: files of the vault are attached where they are; folders and blocked ones are not', async () => {
  const { p, vault, made } = panel(['Notes/A.md', 'Secret/B.md'], ['Secret']), a = vault.get('Notes/A.md');
  notices.length = 0;
  p.addVaultFiles([a, a, vault.get('Secret/B.md'), { path: 'Notes', name: 'Notes' }]);
  assert.deepEqual(p.files.map(f => f.name), ['A.md']);
  assert.equal(notices.length, 2);
  const [f] = await p.storeFiles(p.files, null, {});
  assert.deepEqual([f.path, f.abs, f.data.toString(), made.length], ['Notes/A.md', '/vault/Notes/A.md', 'content of Notes/A.md', 0]);
  vault.delete('Notes/A.md');
  await assert.rejects(p.storeFiles(p.files, null, {}), /no longer/);
});

test('2.68.0 drop: what Obsidian drags', () => {
  const f = new TFile('A.md'), app = d => ({ dragManager: { draggable: d }, metadataCache: { getFirstLinkpathDest: x => x === 'A' ? f : null } });
  assert.equal(ai.ndDragged({}), null);
  assert.equal(ai.ndDragged(app(null)), null);
  assert.deepEqual(ai.ndDragged(app({ type: 'file', file: f })), [f]);
  assert.deepEqual(ai.ndDragged(app({ type: 'files', files: [f, f] })), [f, f]);
  assert.deepEqual(ai.ndDragged(app({ type: 'link', linktext: 'A#Part' })), [f]);
  assert.equal(ai.ndDragged(app({ type: 'link', linktext: 'None' })), null);
});

test('2.68.0: the texts in every language', () => {
  const keys = Object.keys(TEXT.en);
  assert.equal(Object.keys(TEXT).length, 15);
  for (const [lang, t] of Object.entries(TEXT)) {
    assert.deepEqual(Object.keys(t), keys, lang);
    for (const k of keys) assert.equal(/\{n\}/.test(t[k]), /\{n\}/.test(TEXT.en[k]), lang + ' ' + k);
    // The name of a pasted text is a file name.
    assert.doesNotMatch(t.pasteName, /[\\/:*?"<>|#^[\]]/, lang);
  }
});
