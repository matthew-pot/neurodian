// Tests for 2.83.0: moving an embedded file within its note. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
const cmPath = process.env.CODEMIRROR_PATH;
Module._load = function (request, parent, isMain) { if (cmPath && request.startsWith('@codemirror/')) request = path.join(cmPath, request); return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const { mvBlocks, mvEmbedAt, mvLift, mvMove, mvStep } = require('../main.js').aiInternals;

const X = '![[x.png|200]]';
// The changes, applied to the note as they are given to the editor (offsets in the note before them).
const apply = (doc, r) => [...r.changes].map((c, i) => ({ i, to: c.from, insert: '', ...c })).sort((a, b) => b.from - a.from || a.i - b.i)
  .reduce((d, c) => d.slice(0, c.from) + c.insert + d.slice(c.to), doc);
function step(doc, dir, last, text = X) {
  const e = mvEmbedAt(doc, doc.indexOf(text)), l = mvLift(doc, e, last), r = mvMove(doc, e, l, mvStep(l, dir));
  if (!r) return null;
  assert.equal(apply(doc, r), r.doc);
  assert.equal(r.doc.slice(r.from, r.to), e.text);
  return r;
}
const down = (doc, last) => step(doc, 1, last)?.doc ?? null, up = (doc, last) => step(doc, -1, last)?.doc ?? null;

test('2.83.0: up and down past a paragraph, with one blank line between, and back again', () => {
  const doc = `a\n\n${X}\n\nb\n\nc\n`;
  assert.equal(down(doc), `a\n\nb\n\n${X}\n\nc\n`);
  assert.equal(up(doc), `${X}\n\na\n\nb\n\nc\n`);
  assert.equal(down(down(doc)), `a\n\nb\n\nc\n\n${X}\n`);
  assert.equal(up(down(down(doc))), `a\n\nb\n\n${X}\n\nc\n`);
  assert.equal(down(up(doc)), doc);
});

test('2.83.0: nothing happens above the first block and below the last one', () => {
  assert.equal(up(`${X}\n\na`), null);
  assert.equal(down(`a\n\n${X}`), null);
  assert.equal(down(`a\n\n${X}\n`), null);
  assert.equal(up(X), null);
});

test('2.83.0: not above the properties', () => {
  const doc = `---\ntags: [a]\n---\na\n\n${X}\n`;
  assert.equal(up(doc), `---\ntags: [a]\n---\n${X}\n\na\n`);
  assert.equal(up(up(doc)), null);
});

test('2.83.0: lines written without blank lines stay so', () => {
  assert.equal(down(`# H\n${X}\na\nb`), `# H\na\n${X}\nb`);
  assert.equal(up(`# H\na\n${X}\nb`), `# H\n${X}\na\nb`);
});

test('2.83.0: never into a quote, a table or code; blank lines keep it out of the one before', () => {
  assert.equal(down(`${X}\n\n> [!note] t\n> c\n\nz`), `> [!note] t\n> c\n\n${X}\n\nz`);
  assert.equal(down(`${X}\n\n| a | b |\n| - | - |\n| 1 | 2 |\nz`), `| a | b |\n| - | - |\n| 1 | 2 |\nz\n\n${X}`);
  assert.equal(down(`${X}\n\n\`\`\`js\na\n\nb\n\`\`\`\n\nz`), `\`\`\`js\na\n\nb\n\`\`\`\n\n${X}\n\nz`);
  assert.equal(down(`${X}\n\n> q\n# H`), `> q\n\n${X}\n\n# H`);
  assert.equal(down(`${X}\n\n$$\na\n\nb\n$$\n\nz`), `$$\na\n\nb\n$$\n\n${X}\n\nz`);
  assert.equal(up(`a\nTitle\n---\n\n${X}`), `a\n\n${X}\n\nTitle\n---`);
});

test('2.83.0: between two items of a list it is indented, and the list stays one', () => {
  const doc = `${X}\n\n1. a\n   - under\n2. b\n\nz`;
  const one = down(doc); assert.equal(one, `1. a\n   - under\n   ${X}\n2. b\n\nz`);
  const two = down(one); assert.equal(two, `1. a\n   - under\n2. b\n\n${X}\n\nz`);
  assert.equal(up(two), one);
});

test('2.83.0: past several blocks one key at a time, the blocks passed are left as they were', () => {
  let doc = `${X}\n\n> q\n# H\n- a\n- b\ntext\n| a | b |\n| - | - |\n\n^id\nend`, last;
  const rest = doc.slice(X.length + 2);
  for (let n = 0; ; n++) {
    const r = step(doc, 1, last);
    if (!r) { assert.ok(n >= 6, String(n)); break; }
    doc = r.doc; last = r.last;
    assert.equal(doc.slice(0, last.from) + doc.slice(last.to), rest);
  }
  assert.equal(doc, rest + `\n\n${X}`);
});

test('2.83.0: among the words of a line it is taken out, before or after that line', () => {
  assert.equal(down(`a ${X} b\n\nc`), `a b\n\n${X}\n\nc`);
  assert.equal(up(`a ${X} b\n\nc`), `${X}\n\na b\n\nc`);
  assert.equal(down(`a ${X}\n\nc`), `a\n\n${X}\n\nc`);
});

test('2.83.0: an item of a list that is only the embed goes with it', () => {
  assert.equal(up(`a\n\n- b\n- ${X}\n- c`), `a\n\n${X}\n\n- b\n- c`);
  assert.equal(down(`- b\n- ${X}\n- c\n`), `- b\n- c\n\n${X}\n`);
});

test('2.83.0: its ^id goes with it, and the ^id under a block stays with the block', () => {
  assert.equal(step(`${X} ^pic\n\na`, 1).doc, `a\n\n${X} ^pic`);
  assert.equal(down(`${X}\n\n> q\n\n^id\n\nz`), `> q\n\n^id\n\n${X}\n\nz`);
});

test('2.83.0: which embeds can be moved', () => {
  const at = (doc, i = 0) => mvEmbedAt(doc, i);
  for (const t of ['![[a.pdf#page=3]]', '![[n#H|x]]', '![a](b.png)', '![a](<b c.png>)', '![a|300](https://e.com/a_(b).png "t")', '![](x%20y.mp4)']) assert.equal(at(t)?.text, t);
  assert.equal(at('![[a]]![[b]]', 6).text, '![[b]]');
  for (const t of ['[[a]]', '`![[a]]`', '> ![[a]]', '```\n![[a]]\n```', '| ![[a]] | b |\n| - | - |', '[![a](b)](c)', '']) assert.equal(at(t, t.indexOf('!')), null, t);
  assert.equal(mvEmbedAt('---\na: "![[x]]"\n---\n', 9), null);
});

test('2.83.0: any slot, in any note: the text around it is kept, and it stays an embed of its own', () => {
  const parts = ['# H', 'a', 'a\nb', '- a\n- b', '1. a\n\n   x\n2. b', '> q', '| a | b |\n| - | - |', '```\nc\n```', '---', 'T\n===', '<div>\nx\n</div>', '    code', '[^1]: f', '%%\nc\n%%'];
  let seed = 7; const rnd = n => (seed = seed * 16807 % 2147483647) % n;
  const words = d => d.split('\n').map(l => l.trim()).filter(Boolean);
  for (let k = 0; k < 3000; k++) {
    const list = Array.from({ length: 1 + rnd(6) }, () => parts[rnd(parts.length)]), i = rnd(list.length + 1);
    const doc = [...list.slice(0, i), X, ...list.slice(i)].reduce((d, t) => d + (d ? t === X || d.endsWith(X) || rnd(3) ? '\n\n' : '\n' : '') + t, '') + (rnd(2) ? '\n' : '');
    const e = mvEmbedAt(doc, doc.indexOf(X)); if (!e) continue;
    const l = mvLift(doc, e);
    for (let s = 0; s <= l.blocks.length; s++) {
      const r = mvMove(doc, e, l, s); if (!r) continue;
      assert.equal(apply(doc, r), r.doc);
      assert.deepEqual(words(r.doc.replace(X, '')), words(doc.replace(X, '')), JSON.stringify([doc, r.doc]));
      assert.ok(mvEmbedAt(r.doc, r.from)?.own, JSON.stringify([doc, r.doc]));
    }
  }
});

test('2.83.0: the editor makes the same change, and one undo takes it back', { skip: !cmPath && 'CODEMIRROR_PATH not set' }, () => {
  const { EditorState } = require(path.join(cmPath, '@codemirror/state'));
  for (const doc of [`a ${X}\n\nc`, `a\n\n${X}\n\nb\n`, `- a\n- b\n\n${X}\n`]) for (const dir of [-1, 1]) {
    const r = step(doc, dir); if (!r) continue;
    const st = EditorState.create({ doc }), tr = st.update({ changes: r.changes });
    assert.equal(tr.state.doc.toString(), r.doc);
    assert.equal(tr.state.update({ changes: tr.changes.invert(st.doc) }).state.doc.toString(), doc);
  }
});

test('2.83.0: the texts are in every language, and the feature can be turned off', () => {
  const texts = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/text/aiTextMove.json'), 'utf8'));
  assert.equal(Object.keys(texts).length, 15);
  for (const [lang, t] of Object.entries(texts)) for (const k of ['mvSet', 'mvSetDesc', 'mvGrip', 'mvHere', 'mvUp', 'mvDown']) assert.ok(t[k], lang + ' ' + k);
});
