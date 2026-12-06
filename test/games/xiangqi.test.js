'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('xiangqi');

const idx = id => (+id[1]) * 9 + id.charCodeAt(0) - 97;
// A custom position: map of point → piece letter (upper case Red, lower case Black).
function pos(map, turn = 0) {
  const s = G.init({});
  s.b = Array(90).fill(null);
  for (const [id, p] of Object.entries(map)) s.b[idx(id)] = p;
  s.turn = turn;
  s.keys = [s.b.map(x => x || '.').join('') + turn];
  s.chk = [false];
  return s;
}
const names = s => G.moves(s).map(m => m.n);
function playAll(s, list) {
  for (const n of list) {
    const m = G.moves(s).find(x => x.n === n);
    assert.ok(m, 'illegal ' + n + ' in\n' + G.describe(s));
    s = G.play(s, m);
  }
  return s;
}

const perft = (s, d) => d === 0 ? 1 : G.moves(s).reduce((a, m) => a + perft(G.play(s, m), d - 1), 0);
test('start position: 44 moves for Red; perft 1920 / 79666', () => {
  const s = G.init({});
  assert.equal(G.turn(s), 0);
  assert.equal(G.moves(s).length, 44);
  assert.equal(perft(s, 2), 1920);
  assert.equal(perft(s, 3), 79666);
});

test('cannon captures only over exactly one screen', () => {
  const s = G.init({});
  const ms = names(s);
  assert.ok(ms.includes('b2b9') && ms.includes('h2h9'));
  assert.ok(!ms.includes('b2b7'));   // no screen: cannot capture
  const t = pos({ d0: 'K', f9: 'k', a0: 'C', a3: 'P', a6: 'p', a8: 'p', a9: 'r' });
  const m = names(t).filter(n => n.startsWith('a0'));
  assert.deepEqual(m.sort(), ['a0a1', 'a0a2', 'a0a6', 'a0b0', 'a0c0'].sort());
});

test('horse leg and elephant eye block; elephant cannot cross the river', () => {
  const s = pos({ d0: 'K', f9: 'k', b0: 'H', b1: 'P', c4: 'E', d3: 'p' });
  const ms = names(s);
  assert.ok(!ms.includes('b0a2') && !ms.includes('b0c2'));
  assert.ok(ms.includes('b0d1'));
  assert.ok(!ms.includes('c4e6') && !ms.includes('c4a6'));   // river
  assert.ok(ms.includes('c4a2') && !ms.includes('c4e2'));    // e2 path blocked at d3
});

test('flying general: a move leaving the generals face to face is illegal', () => {
  const s = pos({ e0: 'K', e9: 'k', e5: 'R' });
  const ms = names(s);
  assert.ok(!ms.includes('e5a5'));
  assert.ok(ms.includes('e5e6') && ms.includes('e5e8'));
  const t = pos({ d0: 'K', e9: 'k', a5: 'R' });
  assert.ok(!names(t).includes('d0e0'));
  assert.ok(names(t).includes('d0d1'));
});

test('soldier moves sideways only after crossing the river', () => {
  const s = pos({ d0: 'K', f9: 'k', a3: 'P', c5: 'P' });
  const ms = names(s);
  assert.ok(ms.includes('a3a4') && !ms.includes('a3b3'));
  assert.ok(ms.includes('c5b5') && ms.includes('c5d5') && ms.includes('c5c6') && !ms.includes('c5c4'));
});

test('checkmate wins', () => {
  let s = pos({ d0: 'K', e9: 'k', b8: 'R', a1: 'R' });
  assert.match(G.facts(s, G.moves(s).find(m => m.n === 'a1a9'), 'all'), /checkmate/);
  s = playAll(s, ['a1a9']);
  assert.deepEqual(G.result(s), { winner: 0, reason: 'checkmate' });
  assert.equal(G.turn(s), -1);
  assert.equal(G.moves(s).length, 0);
});

test('stalemate (no legal move) is a win', () => {
  let s = pos({ d0: 'K', e9: 'k', a8: 'R', g1: 'R' });
  s = playAll(s, ['g1f1']);
  assert.deepEqual(G.result(s), { winner: 0, reason: 'stalemate' });
});

test('perpetual check loses on the third repetition', () => {
  let s = pos({ d0: 'K', e9: 'k', a7: 'R' });
  const seq = ['a7a9', 'e9e8', 'a9a8', 'e8e9', 'a8a9', 'e9e8', 'a9a8', 'e8e9'];
  s = playAll(s, seq);
  assert.equal(G.result(s), null);
  assert.match(G.facts(s, G.moves(s).find(m => m.n === 'a8a9'), 'all'), /check/);
  s = playAll(s, ['a8a9']);
  assert.deepEqual(G.result(s), { winner: 1, reason: 'perpetual' });
});

test('plain repetition is a draw', () => {
  let s = G.init({});
  s = playAll(s, ['h0g2', 'h9g7', 'g2h0', 'g7h9', 'h0g2', 'h9g7', 'g2h0']);
  assert.equal(G.result(s), null);
  s = playAll(s, ['g7h9']);
  assert.deepEqual(G.result(s), { winner: -1, reason: 'repetition' });
});

test('facts and speak report captures', () => {
  const s = G.init({});
  const m = G.moves(s).find(x => x.n === 'b2b9');
  assert.match(G.facts(s, m, 'some'), /captures the black horse/);
  assert.deepEqual(G.speak(s, m), { seat: 0, piece: 'cannon', from: 'b2', to: 'b9', capture: 'horse' });
  assert.equal(G.facts(s, G.moves(s).find(x => x.n === 'h2e2'), 'some'), '');
});

test('strings exist for every reason, seat and piece in en and ja', () => {
  for (const L of ['en', 'ja']) {
    const S = G.strings[L];
    for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'reason.checkmate', 'reason.stalemate', 'reason.perpetual', 'reason.repetition',
      'piece.general', 'piece.advisor', 'piece.elephant', 'piece.horse', 'piece.chariot', 'piece.cannon', 'piece.soldier']) assert.ok(S[k], L + ' ' + k);
  }
  assert.equal(G.strings.en.name, 'Xiangqi');
  assert.equal(G.strings.ja.name, 'シャンチー');
});

test('200 random games: unique notation, draw() cells cover steps, record round trip', () => {
  let seed = 12345;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const reasons = {};
  for (let g = 0; g < 200; g++) {
    let s = G.init({});
    const entries = [];
    for (let ply = 0; ply < 400 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length > 0);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      if (g < 10 && ply % 15 === 0) {
        const d = G.draw(s, { flip: ply % 2 === 1, opts: {} });
        const ids = new Set(d.cells.map(c => c.id));
        for (const m of ms) for (const [a, b] of m.steps) { assert.ok(ids.has(a)); assert.ok(ids.has(b)); }
        assert.ok(typeof G.describe(s) === 'string');
      }
      const m = ms[Math.floor(rand() * ms.length)];
      if (g < 20) { G.facts(s, m, 'all'); G.speak(s, m); }
      entries.push({ move: m, before: s, comment: ply % 37 === 0 ? 'note ' + ply : undefined });
      s = G.play(s, m);
    }
    const r = G.result(s);
    reasons[r ? r.reason : 'cap'] = (reasons[r ? r.reason : 'cap'] || 0) + 1;
    if (g < 30) {
      const back = G.record.read(G.record.write(entries, {}), {});
      assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
      entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
      let t = G.init({});
      for (const x of back) t = G.play(t, G.moves(t).find(m => m.n === x.n));
      assert.deepEqual(G.result(t), G.result(s));
    }
  }
  assert.ok(Object.keys(reasons).length >= 1);
});

test('record read is lenient and rejects garbage', () => {
  assert.deepEqual(G.record.read('1.h2e2 h9g7 {hi} 2. b0c2', {}), [{ n: 'h2e2' }, { n: 'h9g7', comment: 'hi' }, { n: 'b0c2' }]);
  assert.throws(() => G.record.read('1. h2e2 zz', {}));
});
