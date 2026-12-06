'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('gomoku');

const idx = n => (15 - Number(n.slice(1))) * 15 + n.charCodeAt(0) - 97;
// A position with the given black and white stones, turn = seat to move.
function pos(rule, black, white, turn = 0) {
  const s = G.init({ rule });
  for (const n of black) s.b[idx(n)] = 1;
  for (const n of white) s.b[idx(n)] = 2;
  s.count = black.length + white.length;
  s.turn = turn;
  return s;
}
const has = (s, n) => G.moves(s).some(m => m.n === n);
const play = (s, n) => G.play(s, G.moves(s).find(m => m.n === n) || assert.fail('no move ' + n));
const W = ['a1', 'c1', 'e1', 'g1', 'a15', 'c15', 'e15', 'g15']; // scattered white stones far away

test('start position', () => {
  for (const rule of ['free', 'standard', 'renju']) {
    const s = G.init({ rule });
    assert.equal(G.turn(s), 0);
    assert.equal(G.moves(s).length, 225);
    assert.ok(has(s, 'h8') && has(s, 'o15') && has(s, 'a1'));
  }
});

test('free: five or more wins', () => {
  const s = pos('free', ['d8', 'e8', 'f8', 'g8'], W.slice(0, 4));
  assert.equal(G.facts(s, { n: 'h8' }, 'some'), 'wins immediately (five in a row)');
  const t = play(s, 'h8');
  assert.deepEqual(G.result(t), { winner: 0, reason: 'five' });
  assert.equal(G.turn(t), -1);
  const o = pos('free', ['b8', 'c8', 'd8', 'f8', 'g8'], W.slice(0, 5));
  assert.equal(G.result(play(o, 'e8')).winner, 0, 'overline wins in free');
  // white five
  const w = pos('free', ['a2', 'c2', 'e2', 'g2', 'i2'], ['d8', 'e8', 'f8', 'g8'], 1);
  assert.equal(G.result(play(w, 'c8')).winner, 1);
});

test('standard: exactly five, overline does not win', () => {
  const o = pos('standard', ['b8', 'c8', 'd8', 'f8', 'g8'], W.slice(0, 5));
  const t = play(o, 'e8');
  assert.equal(G.result(t), null, 'six in a row does not win');
  assert.equal(G.turn(t), 1);
  const w = pos('standard', ['a2', 'c2', 'e2', 'g2', 'i2', 'k2'], ['b8', 'c8', 'd8', 'f8', 'g8'], 1);
  assert.equal(G.result(play(w, 'e8')), null, 'white overline does not win either');
  const f = pos('standard', ['d8', 'e8', 'f8', 'g8'], W.slice(0, 4));
  assert.equal(G.result(play(f, 'h8')).winner, 0);
});

test('renju: double-three forbidden for black, allowed for white', () => {
  const s = pos('renju', ['h9', 'h10', 'i8', 'j8'], W.slice(0, 4));
  assert.ok(!has(s, 'h8'));
  assert.match(G.describe(s), /Forbidden points for Black now: [^\n]*h8 \(double-three\)/);
  const w = pos('renju', W.slice(0, 5), ['h9', 'h10', 'i8', 'j8'], 1);
  assert.ok(has(w, 'h8'));
  // A blocked three does not count: one open three only, so h8 is allowed.
  const b = pos('renju', ['h9', 'h10', 'i8', 'j8'], ['h11', ...W.slice(0, 4)]);
  assert.ok(has(b, 'h8'));
  // In free and standard there are no forbidden points.
  assert.ok(has(pos('free', ['h9', 'h10', 'i8', 'j8'], W.slice(0, 4)), 'h8'));
  assert.ok(has(pos('standard', ['h9', 'h10', 'i8', 'j8'], W.slice(0, 4)), 'h8'));
});

test('renju: double-four and overline forbidden for black', () => {
  const s = pos('renju', ['h9', 'h10', 'h11', 'i8', 'j8', 'k8'], W.slice(0, 6));
  assert.ok(!has(s, 'h8'));
  assert.match(G.describe(s), /h8 \(double-four\)/);
  // Double four on one line: e8 g8 . i8 k8 with h8 in between.
  const line = pos('renju', ['e8', 'g8', 'i8', 'k8'], W.slice(0, 4));
  assert.ok(!has(line, 'h8'));
  const o = pos('renju', ['b8', 'c8', 'd8', 'f8', 'g8'], W.slice(0, 5));
  assert.ok(!has(o, 'e8'));
  assert.match(G.describe(o), /e8 \(overline\)/);
  // White may play the same shapes and wins with an overline.
  const w = pos('renju', ['a2', 'c2', 'e2', 'g2', 'i2', 'k2'], ['b8', 'c8', 'd8', 'f8', 'g8'], 1);
  assert.equal(G.result(play(w, 'e8')).winner, 1);
  const w2 = pos('renju', W.slice(0, 7), ['h9', 'h10', 'h11', 'i8', 'j8', 'k8'], 1);
  assert.ok(has(w2, 'h8'));
});

test('renju: exactly five beats forbidden', () => {
  const s = pos('renju', ['d8', 'e8', 'f8', 'g8', 'h9', 'h10', 'h11', 'i9', 'j10'], W.slice(0, 8).concat(['o8']));
  assert.ok(has(s, 'h8'));
  const t = play(s, 'h8');
  assert.deepEqual(G.result(t), { winner: 0, reason: 'five' });
});

test('facts', () => {
  const s = pos('free', ['g8', 'h8'], ['a1', 'c1'], 0);
  const f = G.facts(s, { n: 'i8' }, 'all');
  assert.match(f, /open three/);
  const s2 = pos('free', ['f8', 'g8', 'h8'], ['a1', 'c1', 'e1'], 0);
  assert.match(G.facts(s2, { n: 'i8' }, 'all'), /open four/);
  const s3 = pos('free', ['a1', 'c1', 'e1', 'k1'], ['d8', 'e8', 'f8', 'g8'], 0);
  assert.match(G.facts(s3, { n: 'h8' }, 'all'), /blocks the opponent's four/);
  assert.equal(G.facts(s3, { n: 'h8' }, 'some'), '');
  const s4 = pos('free', ['f8', 'g8', 'h8'], ['e8', 'a1', 'c1'], 0);
  assert.match(G.facts(s4, { n: 'i8' }, 'all'), /makes a four/);
});

test('board full is a draw', () => {
  const f = (r, c) => (((c + 2 * (r % 2) + (r >> 1)) >> 1) % 2) + 1;
  const s = G.init({ rule: 'free' });
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) s.b[r * 15 + c] = f(r, c);
  s.b[7 * 15 + 7] = 0;
  s.count = 224;
  s.turn = f(7, 7) - 1;
  assert.deepEqual(G.moves(s).map(m => m.n), ['h8']);
  const t = play(s, 'h8');
  assert.deepEqual(G.result(t), { winner: -1, reason: 'full' });
});

test('strings and options', () => {
  for (const l of ['en', 'ja']) {
    for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'opt.rule', 'reason.five', 'reason.full']) assert.ok(G.strings[l][k], l + k);
    for (const v of G.options[0].values) assert.ok(G.strings[l]['opt.rule.' + v]);
  }
  for (const rule of ['free', 'standard', 'renju']) assert.match(G.aiRules({ rule }), /15x15/);
});

test('record round trip', () => {
  assert.deepEqual(G.record.read('1. h8 i9 {nice} 2. G7\n'), [{ n: 'h8' }, { n: 'i9', comment: 'nice' }, { n: 'g7' }]);
  assert.throws(() => G.record.read('h8 z9'));
  for (let g = 0; g < 20; g++) {
    const opts = { rule: ['free', 'standard', 'renju'][g % 3] };
    let s = G.init(opts);
    const entries = [];
    while (!G.result(s)) {
      const ms = G.moves(s), m = ms[Math.floor(Math.random() * ms.length)];
      entries.push({ move: m, before: s, comment: entries.length % 5 === 1 ? 'c ' + entries.length : undefined });
      s = G.play(s, m);
    }
    const back = G.record.read(G.record.write(entries, opts));
    assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
    entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
  }
});

test('draw: cells cover the steps', () => {
  for (let g = 0; g < 6; g++) {
    const { state } = load.randomGame(G, { rule: 'renju' }, [true, true], 20 + g * 10);
    for (const flip of [false, true]) {
      const d = G.draw(state, { flip });
      assert.equal(d.cells.length, 225);
      const ids = new Set(d.cells.map(c => c.id));
      for (const m of G.moves(state)) for (const [a, b] of m.steps) for (const id of [a, b]) if (id) assert.ok(ids.has(id), id);
    }
  }
});

test('100 random games', () => {
  const reasons = new Set();
  for (let g = 0; g < 100; g++) {
    const opts = { rule: ['free', 'standard', 'renju'][g % 3] };
    let s = G.init(opts);
    for (let ply = 0; ply < 300 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      const m = ms[Math.floor(Math.random() * ms.length)];
      if (ply % 40 === 0) { G.facts(s, m, 'all'); G.describe(s); G.speak(s, m); }
      s = G.play(s, m);
    }
    assert.ok(G.result(s));
    reasons.add(G.result(s).reason);
  }
  assert.ok(reasons.has('five'));
});
