'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('connect4');

function rng(seed) { return () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296); }
function seq(digits, opts = {}) {
  let s = G.init(opts);
  for (const d of digits) {
    assert.equal(G.result(s), null, 'game over before ' + d);
    const m = G.moves(s).find(x => x.n === d);
    assert.ok(m, 'column ' + d + ' not playable');
    s = G.play(s, m);
  }
  return s;
}

test('start position and sizes', () => {
  const s = G.init({ size: '7x6' }, [true, true]);
  assert.equal(G.turn(s), 0);
  assert.deepEqual(G.moves(s).map(m => m.n), ['1', '2', '3', '4', '5', '6', '7']);
  assert.deepEqual(G.moves(s)[3].steps, [[null, 'c3']]);
  assert.equal(G.moves(G.init({})).length, 7);
  assert.equal(G.moves(G.init({ size: '8x7' })).length, 8);
  const s9 = G.init({ size: '9x7' });
  assert.equal(G.moves(s9).length, 9);
  assert.equal(s9.H, 7);
  assert.match(G.aiRules({ size: '9x7' }), /9 columns and 7 rows/);
  assert.deepEqual(G.options[0], { key: 'size', values: ['7x6', '8x7', '9x7'], def: '7x6' });
});

test('gravity and full columns', () => {
  const s = seq('444444');
  assert.deepEqual(s.g[3], [0, 1, 0, 1, 0, 1]);
  assert.ok(!G.moves(s).some(m => m.n === '4'));
  assert.equal(G.moves(s).length, 6);
  const s7 = seq('4444444', { size: '8x7' });
  assert.ok(!G.moves(s7).some(m => m.n === '4'));
});

test('wins: vertical, horizontal, both diagonals', () => {
  for (const [d, w] of [['1212121', 0], ['1122334', 0], ['12233434464', 0], ['76655454424', 0], ['71122334', 1]]) {
    const s = seq(d);
    assert.deepEqual(G.result(s), { winner: w, reason: 'four' }, d);
    assert.equal(G.turn(s), -1);
    assert.deepEqual(G.moves(s), []);
  }
  // four in a row on a wider board, columns 6-9
  assert.deepEqual(G.result(seq('6677889', { size: '9x7' })), { winner: 0, reason: 'four' });
});

test('draw on a full board', () => {
  const r = rng(4);
  let found = null;
  for (let g = 0; g < 50000 && !found; g++) {
    let s = G.init({});
    while (!G.result(s)) { const ms = G.moves(s); s = G.play(s, ms[Math.floor(r() * ms.length)]); }
    if (G.result(s).reason === 'full') found = s;
  }
  assert.ok(found, 'no drawn random game found');
  assert.deepEqual(G.result(found), { winner: -1, reason: 'full' });
  assert.equal(found.n, 42);
});

test('facts', () => {
  const s = seq('121212');
  const win = G.moves(s).find(m => m.n === '1');
  assert.equal(G.facts(s, win, 'some'), 'Wins with four in a row.');
  assert.equal(G.facts(s, win, 'all'), 'Wins with four in a row. Lands on row 4 from the bottom.');
  const s2 = seq('1515');
  assert.equal(G.facts(s2, G.moves(s2).find(m => m.n === '1'), 'all'), 'Lands on row 3 from the bottom. Makes three in a row with an open end.');
  assert.equal(G.facts(s2, G.moves(s2).find(m => m.n === '1'), 'some'), '');
  // a two-disc line is not reported
  const s3 = seq('1243');
  assert.equal(G.facts(s3, G.moves(s3).find(m => m.n === '5'), 'all'), 'Lands on row 1 from the bottom.');
});

test('describe and speak', () => {
  const s = seq('44');
  const d = G.describe(s);
  assert.match(d, /\| \. \. \. Y \. \. \. \|\n\| \. \. \. R \. \. \. \|/);
  assert.match(d, /Red to move/);
  assert.deepEqual(G.speak(s, G.moves(s)[3]), { seat: 0, piece: 'disc', to: 'column 4, row 3' });
});

test('record round trip', () => {
  const r = rng(6);
  for (let g = 0; g < 50; g++) {
    let s = G.init({ size: '9x7' });
    const entries = [];
    while (!G.result(s)) {
      const ms = G.moves(s), m = ms[Math.floor(r() * ms.length)];
      entries.push({ move: m, before: s, comment: entries.length % 6 === 1 ? 'x' + entries.length : undefined });
      s = G.play(s, m);
    }
    const back = G.record.read(G.record.write(entries, { size: '9x7' }), { size: '9x7' });
    assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
    entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
  }
  assert.equal(G.record.write(['4', '4', '5', '3'].map(n => ({ move: { n } }))), '4453');
  assert.deepEqual(G.record.read('44 53 {good}').map(x => x.n), ['4', '4', '5', '3']);
  assert.throws(() => G.record.read('44a'), /Cannot read/);
});

test('draw: one tall cell per column', () => {
  for (const size of ['7x6', '8x7', '9x7']) {
    const s = seq('445', { size });
    const d = G.draw(s, { flip: true });
    assert.equal(d.cells.length, s.W);
    assert.equal(d.cells[3].id, 'c3');
    assert.equal(d.cells[3].row, 0);
    assert.equal(d.cells[3].label, 'column 4, ' + (s.H - 2) + ' empty');
    const ids = new Set(d.cells.map(c => c.id));
    for (const m of G.moves(s)) assert.ok(ids.has(m.steps[0][1]));
    assert.ok(!/fill=/.test(d.svg));
  }
});

test('300 random games per size end, n unique', () => {
  const r = rng(2);
  for (const size of ['7x6', '8x7', '9x7']) {
    const seen = new Set();
    for (let g = 0; g < 300; g++) {
      let s = G.init({ size });
      let ply = 0;
      for (; ply < 100 && !G.result(s); ply++) {
        const ms = G.moves(s);
        assert.ok(ms.length);
        assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
        s = G.play(s, ms[Math.floor(r() * ms.length)]);
      }
      assert.ok(G.result(s));
      seen.add(G.result(s).winner);
    }
    assert.ok(seen.has(0) && seen.has(1));
    load.randomGame(G, { size }, [true, true]);
  }
});

test('strings', () => {
  for (const l of ['en', 'ja']) for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'opt.size', 'opt.size.7x6', 'opt.size.8x7', 'opt.size.9x7', 'reason.four', 'reason.full'])
    assert.ok(G.strings[l][k], l + ' ' + k);
  assert.equal(G.strings.en.name, 'Four in a Row');
  assert.equal(G.strings.ja.name, '四目並べ');
  assert.ok(!/connect/i.test(JSON.stringify(G.strings) + G.aiRules({})));
});
