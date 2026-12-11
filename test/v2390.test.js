// Tests for 2.39.0: a table of contents in Structure the note for a long note, and Make a contents page (a map of
// content) from a folder or a note. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class TFile {}
class TFolder {}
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

const long = 'Tea is made from the leaves of one plant. '.repeat(80);
const note = ['# Tea', 'An introduction.', '', '## Kinds: green and black', long, '### Green', 'a', '### **Black**', 'b',
  '## Brewing', long, '### Green', 'c', '## History', long, '## Summary', 'd', '```', '## not a heading', '```'].join('\n');

test('A long note gets a table of contents before its first section, with links Obsidian resolves', () => {
  const out = ai.tocAdd(note, 'Contents');
  const lines = out.split('\n');
  assert.deepEqual(lines.slice(0, 11), [
    '# Tea', 'An introduction.', '',
    '> [!toc] Contents',
    '> - [[#Kinds green and black|Kinds: green and black]]',
    // The same heading twice: linked with its section.
    '>   - [[#Kinds green and black#Green]]',
    '>   - [[#**Black**|Black]]',
    '> - [[#Brewing]]',
    '>   - [[#Brewing#Green]]',
    '> - [[#History]]',
    '> - [[#Summary]]',
  ]);
  assert.equal(lines[11], '');
  assert.equal(lines[12], '## Kinds: green and black');
  // A heading inside code is no section, and the title is not in the table.
  assert.ok(!out.includes('[[#not a heading') && !out.includes('[[#Tea'));
});

test('The table of contents is made again, never twice, and goes when the note is short', () => {
  const once = ai.tocAdd(note, 'Contents');
  assert.equal(ai.tocAdd(once, 'Contents'), once);
  assert.equal((ai.tocAdd(once, 'Contents').match(/\[!toc\]/g) || []).length, 1);
  assert.equal(ai.tocStrip(once), note);
  const short = '## A\ntext\n## B\ntext';
  assert.equal(ai.tocAdd(short, 'Contents'), short);
  assert.equal(ai.tocAdd('> [!toc] Contents\n> - [[#A]]\n\n' + short, 'Contents'), short);
  // Many sections are enough even when short.
  const many = Array.from({ length: 10 }, (_, i) => '## Part ' + (i + 1) + '\nx').join('\n');
  assert.match(ai.tocAdd(many, 'Contents'), /^> \[!toc\] Contents\n> - \[\[#Part 1\]\]/);
  // Another callout stays.
  assert.equal(ai.tocStrip('> [!note] Keep\n> me\n\ntext'), '> [!note] Keep\n> me\n\ntext');
});

test('Structure the note: the AI does not read the old table, and is told one is added', () => {
  const a = ai.aiAction('ai-structure');
  const r = a.buildPrompt(ai.tocAdd(note, 'Contents'));
  assert.ok(!r.stdin.includes('[!toc]'));
  assert.match(r.system, /Do not write a table of contents/);
});

// A small vault for the contents page.
const file = (path, links = {}, tags = []) => Object.assign(new TFile(), { path, name: path.split('/').pop(), basename: path.split('/').pop().replace(/\.md$/, ''), extension: 'md', links, tags });
const vault = files => {
  const by = new Map(files.map(f => [f.path, f]));
  return {
    s: { ai: {} }, t: k => k,
    app: {
      vault: { getAbstractFileByPath: x => by.get(x) || null, getMarkdownFiles: () => files },
      metadataCache: {
        resolvedLinks: Object.fromEntries(files.map(f => [f.path, f.links])),
        getFileCache: f => ({ frontmatter: { tags: f.tags } }),
      },
      fileManager: { generateMarkdownLink: f => '[[' + f.basename + ']]' },
    },
  };
};

test('The notes related to a note: links both ways and shared tags first, the note itself at the top', () => {
  const hub = file('Tea.md', { 'Green.md': 1 }, ['tea']);
  const files = [hub, file('Green.md', { 'Kettle.md': 1 }), file('Black.md', { 'Tea.md': 1 }), file('Oolong.md', {}, ['tea']), file('Kettle.md'), file('Cars.md')];
  const p = vault(files);
  const got = ai.mocRelated(p, hub).map(f => f.basename);
  assert.equal(got[0], 'Tea');
  assert.deepEqual(new Set(got.slice(1, 4)), new Set(['Green', 'Black', 'Oolong']));
  // A note the linked notes link to comes after them; an unrelated one not at all.
  assert.ok(got.indexOf('Kettle') > 3);
  assert.ok(!got.includes('Cars'));
});

test('The page: sections of links with what is in each note; a note left out goes under Other notes', () => {
  const files = [file('A.md'), file('B.md'), file('C.md')];
  const p = vault(files);
  const items = files.map(f => ({ file: f, name: f.basename }));
  const { md, placed } = ai.mocMarkdown(p, {
    intro: 'Notes on tea.',
    sections: [{ heading: '## Basics', notes: [{ name: 'a.md', about: 'What tea is' }, { name: 'B', about: '' }, { name: 'Nope', about: 'x' }] }, { heading: 'Empty', notes: [] }],
  }, items, 'Tea MOC.md');
  assert.equal(placed, 2);
  assert.equal(md, 'Notes on tea.\n\n## Basics\n\n- [[A]] — What tea is\n- [[B]]\n\n## Other notes\n\n- [[C]]\n');
});

test('A free name for the page, and the prompt with the note it starts from', () => {
  const p = vault([file('Tea/Tea MOC.md'), file('Tea/Tea MOC 2.md')]);
  assert.equal(ai.mocFreePath(p, 'Tea', 'Tea MOC'), 'Tea/Tea MOC 3.md');
  assert.equal(ai.mocFreePath(p, '', 'Tea MOC'), 'Tea MOC.md');
  const r = ai.mocPrompt([{ name: 'Green', tags: ['tea'], head: 'About green tea' }], 'Tea');
  assert.match(r.stdin, /^<hub>\nTea\n<\/hub>\n<notes>\n## Green\ntags: tea\nAbout green tea\n<\/notes>$/);
  assert.match(r.system, /map of content/);
  assert.doesNotMatch(ai.mocPrompt([], null).system, /<hub>/);
});

test('In the folder menu, the note menu, the editor menu and the commands, with its emoji', () => {
  assert.ok(ai.FD_ACTIONS.includes('moc'));
  assert.equal(ai.FD_EMOJI.moc, '🗺️');
  assert.equal(ai.AI_MENU_EMOJI['ai-moc'], '🗺️');
  assert.ok(ai.AI_MENU_DEFAULT.indexOf('ai-moc') === ai.AI_MENU_DEFAULT.indexOf('ai-retitle') + 1);
  assert.ok(ai.aiAction('ai-moc').mocMenu);
});

test('The new strings are in every language, and no label ends with an ellipsis', () => {
  const langs = Object.keys(ai.aiText);
  for (const lang of langs) {
    const t = ai.aiText[lang];
    for (const k of ['moc', 'mocFrom', 'mocRelated', 'mocFolder', 'mocOther', 'mocDone', 'mocFew', 'mocName', 'tocTitle']) assert.ok(t[k], lang + ' ' + k);
    assert.match(t.mocRelated, /\{name\}/, lang);
    assert.match(t.mocFolder, /\{folder\}/, lang);
    assert.doesNotMatch(t.moc, /…|\.\.\.$/, lang);
  }
});
