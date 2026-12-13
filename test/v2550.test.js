// Tests for 2.55.0: a right-click beside a line after its text, or in reading view on a place with nothing, works on the
// whole note. Run: node --test test/*.test.js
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

test('Beside a line, after the end of its text: a place with nothing; on the text: not', () => {
  const dom = el('cm-editor'), content = el('cm-content', dom), line = el('cm-line', content, { n: 1 }), span = el('cm-strong', line);
  dom.contains = x => [dom, content, line, span].includes(x);
  // The text of the row ends at x = 200, from y = 100 to 120.
  const cm = { dom, contentDOM: content, state: { doc: { line: () => ({ text: 'Some text' }), lineAt: pos => ({ number: 1 }) } },
    posAtDOM: () => 0, posAtCoords: ({ x }) => (x >= 200 ? 9 : Math.floor(x / 22)), coordsAtPos: pos => ({ left: pos * 22, right: pos === 9 ? 200 : pos * 22 + 22, top: 100, bottom: 120 }) };
  const at = (target, clientX, clientY = 110) => ai.ndEmptySpot(cm, { target, clientX, clientY });
  assert.equal(at(line, 400), true, 'far right of the text');
  assert.equal(at(line, 204), false, 'just after the last letter');
  assert.equal(at(line, 50), false, 'on the text');
  assert.equal(at(span, 400), false, 'on a mark of the text');
  assert.equal(at(line, 400, 140), false, 'not at the height of the row');
});

test('Reading view: the view’s own boxes are a place with nothing; blocks, the title, properties and backlinks are not', () => {
  const box = el('markdown-preview-view markdown-rendered'), sizer = el('markdown-preview-sizer markdown-preview-section', box);
  const pusher = el('markdown-preview-pusher', sizer), block = el('', sizer), p = el('', block);
  const title = el('inline-title', sizer), props = el('metadata-container', sizer), prop = el('metadata-property', props), back = el('embedded-backlinks', box), backIn = el('search-result', back);
  const all = [box, sizer, pusher, block, p, title, props, prop, back, backIn];
  box.contains = x => all.includes(x);
  const view = { previewMode: { containerEl: box } };
  assert.equal(ai.ndReadEmpty(view, box), true);
  assert.equal(ai.ndReadEmpty(view, sizer), true);
  assert.equal(ai.ndReadEmpty(view, pusher), true);
  assert.equal(ai.ndReadEmpty(view, p), false, 'a block');
  assert.equal(ai.ndReadEmpty(view, title), false);
  assert.equal(ai.ndReadEmpty(view, prop), false);
  assert.equal(ai.ndReadEmpty(view, backIn), false);
  assert.equal(ai.ndReadEmpty(view, el('x', null)), false, 'outside the note');
});

test('Reading view: the whole note after its properties is the target; nothing in an empty note', () => {
  const v = doc => ({ editor: { getValue: () => doc } });
  const doc = '---\ntags: [a]\n---\n# Bread\n\nFlour and water.\n';
  const tg = ai.ndReadWhole(v(doc));
  assert.equal(tg.ok, true);
  assert.equal(tg.sel, true);
  assert.equal(tg.read, true);
  assert.equal(tg.text.trim(), '# Bread\n\nFlour and water.');
  assert.equal(ai.ndReadWhole(v('---\ntags: [a]\n---\n\n')), null);
  // The menu takes it for a right-click on such a place.
  assert.match(SRC, /else if\(rv && ndReadEmpty\(rv,e\.target\)\)pending=\{read:\{view:rv,whole:true\}/);
  assert.match(SRC, /const tg=rd\.whole\?ndReadWhole\(view\):/);
});

test('2.55.1: Page Strider’s continuous view: the margins and the space between blocks are a place with nothing', () => {
  const { TFile } = require('obsidian');
  const file = Object.assign(new TFile(), { extension: 'md', path: 'Bread.md' });
  const scroller = el('view-content ps-view', null), framesEl = el('ps-frames', scroller), frame = el('ps-frame', framesEl);
  const header = el('ps-frame-header', frame), title = el('ps-frame-title inline-title', header), body = el('ps-frame-body markdown-rendered', frame);
  const wrap = el('', body), para = el('', wrap, { tagName: 'P' });
  para.matches = sel => sel.split(',').includes('p');
  const all = [scroller, framesEl, frame, header, title, body, wrap, para];
  const f = { file, el: Object.assign(frame, { contains: x => [frame, header, title, body, wrap, para].includes(x), getBoundingClientRect: () => ({ top: 100, bottom: 600, height: 500 }) }), state: 'rendered' };
  const view = { getViewType: () => 'page-strider', containerEl: { contains: x => all.includes(x) }, frames: [f], scroller, framesEl };
  const p = { app: { workspace: { iterateAllLeaves: cb => cb({ view }) } } };
  assert.equal(ai.ndStriderEmptyAt(p, scroller, 300)?.frame, f, 'the margins beside the note');
  assert.equal(ai.ndStriderEmptyAt(p, scroller, 900), null, 'beside no note');
  assert.equal(ai.ndStriderEmptyAt(p, wrap, 300)?.frame, f, 'between the blocks');
  assert.equal(ai.ndStriderEmptyAt(p, body, 300)?.frame, f);
  assert.equal(ai.ndStriderEmptyAt(p, para, 300), null, 'a paragraph');
  assert.equal(ai.ndStriderEmptyAt(p, title, 300), null, 'the title: its own file menu');
  f.state = 'editing';
  assert.equal(ai.ndStriderEmptyAt(p, wrap, 300), null, 'a note edited in place');
  // The note goes to the normal editor as the view's own “Open in editor” does, and the menu follows.
  assert.match(SRC, /if\(typeof pl\?\.openNormal===\x27function\x27\)return pl\.openNormal\(view\.leaf,note,/);
  assert.match(SRC, /if\(sw && !ndSelClean\(doc\.getSelection\?\.\(\)\?\.toString\(\)\)\)\{e\.preventDefault\(\);e\.stopPropagation\(\);ndStriderWholeMenu\(/);
  // A right-click is button 2: only the middle button is left out.
  assert.match(SRC, /p\.ndEmptyAt=null;\n  \/\/ A right-click \(button 2\) or a Control-click \(0\); not the middle button\.\n  if\(e\.button===1\)return;/);
});
