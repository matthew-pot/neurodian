// Tests for 2.77.0: Let AI improve the note can suggest Retitle and Add tags and links: the AI is told the title, the
// tags and the notes of the vault the text names without linking to them, and when to suggest the two.
// Run: node --test test/v2770.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const getAllTags = c => [...(c.frontmatter?.tags || []).map(t => '#' + t), ...(c.tags || []).map(t => t.tag)];
const obsidian = new Proxy({ normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, getAllTags, parseFrontMatterAliases: fm => fm?.aliases || null }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, ...rest) { return request === 'obsidian' ? obsidian : load.call(this, request, ...rest); };
const ai = require('../main.js').aiInternals;

const file = (path) => ({ path, basename: path.split('/').pop().replace(/\.md$/, ''), extension: 'md' });
function vault(note, others, caches = {}, links = {}) {
  const files = [note, ...others];
  return {
    lang: 'ja', t: k => k, save() {},
    s: { ai: { ...ai.aiDefaults, menuAdapt: false }, atlas: { on: true } },
    app: { vault: { getMarkdownFiles: () => files }, metadataCache: { getFileCache: f => caches[f.path] || {}, resolvedLinks: links } },
  };
}
const TEXT = 'Sourdough starts with a levain. The Bread Baking notes say how long it rises; Kneading matters too.';
const others = [file('Bread Baking.md'), file('Kneading.md'), file('Unrelated.md')];

test('2.77.0: both actions are candidates of Let AI improve the note', () => {
  const ids = ai.imCandidates(vault(file('a.md'), [])).map(a => a.id);
  assert.ok(ids.includes('ai-retitle') && ids.includes('ai-tags-links'));
});

test('2.77.0: the note info: the title (default or not), the tags, the notes named but not linked', () => {
  const acts = ai.imCandidates(vault(file('a.md'), []));
  const untitled = file('無題のファイル 2.md');
  const p = vault(untitled, others, { [untitled.path]: { frontmatter: { tags: ['bread'] }, tags: [{ tag: '#baking' }] } }, { [untitled.path]: { 'Kneading.md': 1 } });
  const info = ai.imNoteInfo(p, untitled, TEXT, acts);
  assert.match(info, /^\n<note-info>\ntitle: 無題のファイル 2 \(default\)\ntags: bread, baking\nnotes named but not linked: Bread Baking\n<\/note-info>$/);
  // A title of its own, no tags, nothing to link.
  const named = file('Sourdough levain.md');
  const q = vault(named, [file('Unrelated.md')]);
  assert.equal(ai.imNoteInfo(q, named, TEXT, acts), '\n<note-info>\ntitle: Sourdough levain\ntags: (none)\nnotes named but not linked: (none)\n</note-info>');
  // Neither action shown in the menu: nothing is added.
  assert.equal(ai.imNoteInfo(q, named, TEXT, acts.filter(a => a.id !== 'ai-retitle' && a.id !== 'ai-tags-links')), '');
  assert.equal(ai.imNoteInfo(q, null, TEXT, acts), '');
});

test('2.77.0: the AI gets the note info with the text, and is told when to suggest the two', async () => {
  const note = file('Untitled.md'), p = vault(note, others);
  const calls = [];
  const ctx = { plugin: p, file: note, from: 0, to: TEXT.length, phase() {}, callCli: async req => { calls.push(req); return { suggestions: [
    { action: 'ai-retitle', rich: false, reason: 'r', recommended: true, query: '', place: '', choice: '' },
    { action: 'ai-tags-links', rich: false, reason: 't', recommended: true, query: '', place: '', choice: '' }] }; } };
  const out = await ai.imExecute(TEXT, ctx);
  assert.equal(out.kind, 'write');
  const req = calls[0];
  assert.match(req.stdin, /<note-info>\ntitle: Untitled \(default\)\ntags: \(none\)\nnotes named but not linked: Bread Baking, Kneading\n<\/note-info>$/);
  assert.match(req.system, /Text inside <note-info> is what the plugin found about the note/);
  assert.match(req.system, /Suggest "ai-retitle" when the title is a name Obsidian gives a new note/);
  assert.match(req.system, /Suggest "ai-tags-links" when the note has no tags/);
  assert.ok(req.schema.properties.suggestions.items.properties.action.enum.includes('ai-retitle'));
});

test('2.77.0: without the two in the menu, the prompt says nothing of them', () => {
  const acts = ai.imCandidates(vault(file('a.md'), [])).filter(a => a.id !== 'ai-retitle' && a.id !== 'ai-tags-links');
  const s = ai.imCheckPrompt(acts, 'Japanese', []);
  assert.doesNotMatch(s, /note-info|ai-retitle|ai-tags-links/);
});
