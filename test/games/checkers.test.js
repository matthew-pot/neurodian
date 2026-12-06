'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('checkers');

// A position from {square: piece}; t = side to move.
function pos(map, t = 0, q = 0) {
  const b = Array(32).fill('');
  for (const [k, v] of Object.entries(map)) b[k - 1] = v;
  return { b, t, q, rep: [b.map(p => p || '.').join('') + t] };
}
const ns = s => G.moves(s).map(m => m.n).sort();
function rng(seed) { return () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296); }
function perft(s, d) {
  const ms = G.moves(s);
  if (d === 1) return ms.length;
  let n = 0;
  for (const m of ms) n += perft(G.play(s, m), d - 1);
  return n;
}
const by = (s, n) => { const m = G.moves(s).find(x => x.n === n); assert.ok(m, n + ' not in ' + ns(s).join(' ')); return G.play(s, m); };

test('start position: 7 moves, Black first', () => {
  const s = G.init({}, [true, true]);
  assert.equal(G.turn(s), 0);
  assert.deepEqual(ns(s), ['10-14', '10-15', '11-15', '11-16', '12-16', '9-13', '9-14']);
});

test('perft from the start', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(d => perft(G.init({}), d)), [7, 49, 302, 1469, 7361, 36768]);
});

test('captures are compulsory', () => {
  const s = pos({ 14: 'b', 1: 'b', 18: 'w', 30: 'w' });
  assert.deepEqual(ns(s), ['14x23']);
  const s2 = G.play(s, G.moves(s)[0]);
  assert.equal(s2.b[17], ''); assert.equal(s2.b[22], 'b');
});

test('multi-jump is one move; any sequence may be chosen', () => {
  assert.deepEqual(ns(pos({ 6: 'b', 10: 'w', 19: 'w' })), ['6x15x24']);
  const s = pos({ 6: 'b', 14: 'b', 10: 'w', 19: 'w', 18: 'w' });
  assert.deepEqual(ns(s), ['14x23', '6x15x22', '6x15x24']);
  const m = G.moves(s).find(x => x.n === '6x15x24');
  assert.deepEqual(m.steps, [['6', '15'], ['15', '24']]);
  const s2 = G.play(s, m);
  assert.equal(s2.b[9], ''); assert.equal(s2.b[18], ''); assert.equal(s2.b[23], 'b'); assert.equal(s2.b[17], 'w');
  assert.equal(G.facts(s, m, 'some'), 'Captures 2 pieces.');
});

test('crowning ends the move; kings move backward', () => {
  const s = pos({ 22: 'b', 26: 'w', 27: 'w', 1: 'w' });
  assert.deepEqual(ns(s), ['22x31']);
  const m = G.moves(s)[0];
  assert.match(G.facts(s, m, 'all'), /Crowns a king/);
  assert.equal(G.speak(s, m).special, 'crown');
  const s2 = G.play(s, m);
  assert.equal(s2.b[30], 'B');
  assert.deepEqual(ns(pos({ 15: 'B', 30: 'w' })), ['15-10', '15-11', '15-18', '15-19']);
  // a king may jump backward
  assert.deepEqual(ns(pos({ 15: 'B', 10: 'W', 30: 'w' })), ['15x6']);
  assert.equal(G.facts(pos({ 15: 'B', 10: 'W', 30: 'w' }), G.moves(pos({ 15: 'B', 10: 'W', 30: 'w' }))[0], 'some'), 'Captures 1 piece (1 king).');
});

test('loss: no pieces, blocked', () => {
  assert.deepEqual(G.result(pos({ 5: 'b' }, 1)), { winner: 0, reason: 'nopieces' });
  const s = pos({ 32: 'w', 23: 'b', 27: 'b', 28: 'b' }, 1);
  assert.deepEqual(G.result(s), { winner: 0, reason: 'blocked' });
  assert.equal(G.turn(s), -1);
  assert.deepEqual(G.moves(s), []);
  // facts: leaving the opponent without a move
  const s2 = pos({ 32: 'w', 23: 'b', 27: 'b', 24: 'b' }, 0);
  assert.equal(G.facts(s2, G.moves(s2).find(x => x.n === '24-28'), 'all'), 'Leaves the opponent with no legal move.');
});

test('draw by repetition', () => {
  let s = pos({ 1: 'B', 32: 'W' });
  for (let i = 0; i < 2; i++) s = by(by(by(by(s, '1-6'), '32-27'), '6-1'), '27-32');
  assert.deepEqual(G.result(s), { winner: -1, reason: 'repetition' });
});

test('draw after 80 plies without capture or man move', () => {
  let s = pos({ 1: 'B', 32: 'W', 13: 'b' }, 0, 78);
  s = by(s, '1-6');
  assert.equal(G.result(s), null);
  s = by(s, '32-27');
  assert.equal(s.q, 80);
  assert.deepEqual(G.result(s), { winner: -1, reason: 'fortymoves' });
  // a man move resets the counter
  assert.equal(by(pos({ 1: 'B', 32: 'W', 13: 'b' }, 0, 78), '13-17').q, 0);
});

test('describe', () => {
  const d = G.describe(G.init({}));
  assert.match(d, /Black men: 1,2,3,4,5,6,7,8,9,10,11,12\./);
  assert.match(d, /Black to move/);
});

test('record: PDN round trip and lenient reading', () => {
  const r = rng(5);
  for (let g = 0; g < 20; g++) {
    let s = G.init({});
    const entries = [];
    for (let i = 0; i < 150 && !G.result(s); i++) {
      const ms = G.moves(s), m = ms[Math.floor(r() * ms.length)];
      entries.push({ move: m, before: s, comment: i % 5 === 2 ? 'c' + i : undefined });
      s = G.play(s, m);
    }
    const body = G.record.write(entries, {});
    const back = G.record.read(body, {});
    assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
    entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
  }
  assert.match(G.record.write([{ move: G.moves(G.init({})).find(m => m.n === '11-15'), before: G.init({}) }]), /^1\. 11-15$/);
  assert.deepEqual(G.record.read('1. 11-15 23-19 2. 8-11 {hm} 22-17 1-0').map(x => x.n), ['11-15', '23-19', '8-11', '22-17']);
  assert.equal(G.record.read('1. 11-15 23-19 2. 8-11 {hm} 22-17')[2].comment, 'hm');
  // short form of a jump, and a jump written with '-'
  assert.deepEqual(G.record.read('11-15 24-20 15-19 23-16 12x19').map(x => x.n), ['11-15', '24-20', '15-19', '23x16', '12x19']);
  assert.throws(() => G.record.read('1. 11-14'), /Cannot read/);
});

test('draw: 32 cells, steps are cells, flip', () => {
  const s = G.init({});
  const d = G.draw(s, {});
  assert.equal(d.cells.length, 32);
  assert.equal(d.cells.find(c => c.id === '1').row, 7); // Black at the bottom when not flipped
  assert.equal(G.draw(s, { flip: true }).cells.find(c => c.id === '1').row, 0);
  assert.equal(d.cells.find(c => c.id === '11').label, '11, black man');
  const ids = new Set(d.cells.map(c => c.id));
  const r = rng(9);
  for (let g = 0; g < 10; g++) {
    let t = G.init({});
    for (let i = 0; i < 200 && !G.result(t); i++) {
      const ms = G.moves(t);
      for (const m of ms) for (const [a, b] of m.steps) { assert.ok(ids.has(a)); assert.ok(ids.has(b)); }
      t = G.play(t, ms[Math.floor(r() * ms.length)]);
    }
  }
});

test('200+ random games end, n unique', () => {
  const r = rng(1);
  const seen = {};
  for (let g = 0; g < 250; g++) {
    let s = G.init({});
    let ply = 0;
    for (; ply < 3000; ply++) {
      const res = G.result(s);
      if (res) { seen[res.reason] = 1; break; }
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      s = G.play(s, ms[Math.floor(r() * ms.length)]);
    }
    assert.ok(ply < 3000);
  }
  assert.ok(Object.keys(seen).length >= 2, JSON.stringify(seen));
  for (let g = 0; g < 20; g++) load.randomGame(G, {}, [true, true]);
});

test('strings', () => {
  for (const l of ['en', 'ja']) for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'reason.nopieces', 'reason.blocked', 'reason.repetition', 'reason.fortymoves', 'piece.man', 'piece.king'])
    assert.ok(G.strings[l][k], l + ' ' + k);
  assert.equal(G.strings.en.name, 'Checkers');
  assert.equal(G.strings.ja['seat.0'], '黒');
});
