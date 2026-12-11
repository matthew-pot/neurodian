// Tests for 2.42.0: a right-click where the note has nothing works on the whole note.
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

// A small DOM: elements with classes and a parent.
function el(cls, parent, extra = {}) {
  const e = { nodeType: 1, parent, classes: new Set(cls.split(' ').filter(Boolean)), ...extra };
  e.classList = { contains: c => e.classes.has(c) };
  e.matches = sel => sel.split(',').some(s => e.classes.has(s.trim().replace(/^\./, '')));
  e.closest = sel => { for (let x = e; x; x = x.parent) if (x.matches(sel)) return x; return null; };
  return e;
}
function editorView(lines) {
  const dom = el('cm-editor'), scroll = el('cm-scroller', dom), sizer = el('cm-sizer', scroll), cc = el('cm-contentContainer', sizer);
  const content = el('cm-content', cc), title = el('inline-title', sizer), gutter = el('cm-gutters', scroll);
  const lineEls = lines.map((t, i) => el('cm-line' + (t.startsWith('code:') ? ' HyperMD-codeblock' : ''), content, { n: i + 1 }));
  const text = lines.map(t => t.replace(/^code:/, ''));
  const all = [dom, scroll, sizer, cc, content, title, gutter, ...lineEls];
  dom.contains = x => all.includes(x);
  const doc = { lines: text.length, line: n => ({ text: text[n - 1] }), lineAt: pos => ({ number: pos }) };
  const cm = { dom, scrollDOM: scroll, contentDOM: content, documentTop: 100, state: { doc },
    posAtDOM: x => x.n, lineBlockAtHeight: y => { const n = Math.min(text.length, Math.floor(y / 20) + 1); return { from: n, bottom: n * 20 }; } };
  return { cm, scroll, sizer, cc, content, title, gutter, lineEls };
}

test('A place with nothing: a blank line, below the last line, the margins; not text, the title, a code block', () => {
  const v = editorView(['# Title', 'Some text', '', 'code:', 'More']);
  const at = (target, clientY = 0) => ai.ndEmptySpot(v.cm, { target, clientY });
  assert.equal(at(v.lineEls[0]), false);
  assert.equal(at(v.lineEls[1]), false);
  assert.equal(at(v.lineEls[2]), true);
  assert.equal(at(v.lineEls[3]), false, 'a blank line of a code block');
  assert.equal(at(v.scroll), true, 'the margins');
  assert.equal(at(v.sizer), true, 'below the text');
  assert.equal(at(v.cc), true);
  assert.equal(at(v.title), false);
  assert.equal(at(v.gutter), false);
  assert.equal(at(v.content, 100 + 30), false, 'between lines of text: the line there');
  assert.equal(at(v.content, 100 + 50), true, 'the blank line there');
  assert.equal(at(v.content, 100 + 500), true, 'below the last line');
  assert.equal(ai.ndEmptySpot(v.cm, { target: el('other', null), clientY: 0 }), false, 'outside the editor');
});

test('The whole note is selected, after the properties; not over a selection or in an empty note', () => {
  const editor = (doc, a = 0, b = a) => {
    const ed = { sel: null, getValue: () => doc, posToOffset: x => x, offsetToPos: x => x,
      listSelections: () => [{ anchor: a, head: b }], setSelection: (x, y) => { ed.sel = [x, y]; } };
    return ed;
  };
  const doc = '---\ntags: a\n---\nHello\n\nWorld\n';
  let ed = editor(doc, 18);
  assert.equal(ai.ndEmptySelect(ed), true);
  assert.deepEqual(ed.sel, [16, doc.length]);
  ed = editor(doc, 16, 21);
  assert.equal(ai.ndEmptySelect(ed), false, 'text is selected');
  assert.equal(ed.sel, null);
  ed = editor(doc, 21, 22);
  assert.equal(ai.ndEmptySelect(ed), true, 'only a line break selected');
  ed = editor('---\na: 1\n---\n\n');
  assert.equal(ai.ndEmptySelect(ed), false, 'nothing after the properties');
});

test('Wired: noted before the other handlers, used by the editor menu and when Obsidian shows none', () => {
  assert.match(SRC, /ndEmptyNote\(p,e\);[^\n]*\{capture:true\}\);/);
  assert.match(SRC, /if\(ndEmptyFor\(p,editor\)\)\{p\.ndEmptyAt=null;ndEmptySelect\(editor\);\}\n\s*aiMenu\(p,menu,editor,info\);/);
  const p = { ndEmptyAt: { time: Date.now(), cm: 'A' } };
  assert.equal(ai.ndEmptyFor(p, { cm: 'A' }), true);
  assert.equal(ai.ndEmptyFor(p, { cm: 'B' }), false);
  p.ndEmptyAt.time -= 1000;
  assert.equal(ai.ndEmptyFor(p, { cm: 'A' }), false, 'an old right-click');
});

test('2.42.0: Claude Code saved for the AI actions becomes Same as the panel once; a later choice stays', () => {
  const run = ai0 => { const p = { s: { provider: 'local', ai: ai0 } }; const src = SRC.match(/if\(!ai\.panel242\)\{[^\n]*\}/)[0]; new Function('ai', src)(ai0); return ai0; };
  assert.equal(run({ provider: 'claude', models: {} }).provider, 'panel');
  assert.equal(run({}).provider, 'panel');
  assert.equal(run({ provider: 'codex' }).provider, 'codex');
  assert.equal(run({ provider: 'claude', panel242: true }).provider, 'claude', 'chosen after the change');
});
