'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('reversi');

const idx = c => (8 - +c[1]) * 8 + (c.charCodeAt(0) - 97);
function pos(map, t = 0) {
  const b = Array(64).fill('');
  for (const [k, v] of Object.entries(map)) b[idx(k)] = v;
  return { b, t };
}
const ns = s => G.moves(s).map(m => m.n).sort();
function rng(seed) { return () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296); }
function perft(s, d) {
  if (G.result(s)) return 0;
  const ms = G.moves(s);
  if (d === 1) return ms.length;
  let n = 0;
  for (const m of ms) n += perft(G.play(s, m), d - 1);
  return n;
}
const by = (s, n) => G.play(s, G.moves(s).find(m => m.n === n));

test('start position', () => {
  const s = G.init({}, [true, true]);
  assert.equal(s.b[idx('d4')], 'w'); assert.equal(s.b[idx('e5')], 'w');
  assert.equal(s.b[idx('d5')], 'b'); assert.equal(s.b[idx('e4')], 'b');
  assert.equal(G.turn(s), 0);
  assert.deepEqual(ns(s), ['c4', 'd3', 'e6', 'f5']);
  assert.deepEqual(G.moves(s).find(m => m.n === 'f5').steps, [[null, 'f5']]);
});

test('perft', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(d => perft(G.init({}), d)), [4, 12, 56, 244, 1396, 8200]);
});

test('flipping and facts', () => {
  const s = G.init({});
  const m = G.moves(s).find(x => x.n === 'f5');
  assert.equal(G.facts(s, m, 'some'), 'Flips 1 disc.');
  const s2 = G.play(s, m);
  assert.equal(s2.b[idx('e5')], 'b'); assert.equal(s2.b[idx('f5')], 'b');
  assert.equal(G.turn(s2), 1);
  assert.equal(s.b[idx('e5')], 'w'); // not modified
  // several lines at once, corner
  const c2 = pos({ b2: 'w', c3: 'b', b1: 'w', c1: 'b', a2: 'w', a3: 'b', h8: 'w' }, 0);
  assert.equal(G.facts(c2, G.moves(c2).find(x => x.n === 'a1'), 'all'), 'Flips 3 discs. Takes a corner. Ends the game.');
});

test('pass is forced and automatic; game end', () => {
  assert.equal(G.autoForced, true);
  const s = pos({ a1: 'w', b1: 'b', c1: 'b' }, 0);
  assert.deepEqual(G.moves(s), [{ n: 'pass', special: 'pass', steps: [] }]);
  assert.equal(G.result(s), null);
  assert.equal(G.facts(s, G.moves(s)[0], 'all'), '');
  const s2 = G.play(s, G.moves(s)[0]);
  assert.equal(G.turn(s2), 1);
  const s3 = by(s2, 'd1');
  assert.deepEqual(G.result(s3), { winner: 1, reason: 'discs', scores: [0, 4] });
  assert.equal(G.turn(s3), -1);
  assert.deepEqual(G.moves(s3), []);
  // 'opponent will have to pass'
  const p = pos({ a1: 'w', b1: 'b', a8: 'w', b8: 'b', c8: 'b' }, 1);
  assert.match(G.facts(p, G.moves(p).find(m => m.n === 'd8'), 'all'), /opponent will have to pass/);
});

test('draw and full board', () => {
  assert.deepEqual(G.result(pos({ a1: 'b', h8: 'w' })), { winner: -1, reason: 'discs', scores: [1, 1] });
  const full = { b: Array(64).fill('b').map((p, i) => (i < 40 ? 'b' : 'w')), t: 0 };
  assert.deepEqual(G.result(full), { winner: 0, reason: 'discs', scores: [40, 24] });
});

test('describe and speak', () => {
  const d = G.describe(G.init({}));
  assert.match(d, /4 \. \. \. W B \. \. \. 4/);
  assert.match(d, /Black to move/);
  assert.deepEqual(G.speak(G.init({}), { n: 'f5', steps: [[null, 'f5']] }), { seat: 0, piece: 'disc', to: 'f5' });
});

test('record round trip', () => {
  const r = rng(3);
  let sawPass = false;
  for (let g = 0; g < 40; g++) {
    let s = G.init({});
    const entries = [];
    while (!G.result(s)) {
      const ms = G.moves(s), m = ms[Math.floor(r() * ms.length)];
      if (m.special) sawPass = true;
      entries.push({ move: m, before: s, comment: entries.length % 9 === 4 ? 'hm ' + entries.length : undefined });
      s = G.play(s, m);
    }
    const body = G.record.write(entries, {});
    const back = G.record.read(body, {});
    assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
    entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
  }
  assert.ok(sawPass);
  assert.equal(G.record.write([{ move: { n: 'f5' } }, { move: { n: 'pass', special: 'pass' } }, { move: { n: 'd6' } }]), 'f5--d6');
  assert.deepEqual(G.record.read('f5 d6\nC3 -- {x}').map(x => x.n), ['f5', 'd6', 'c3', 'pass']);
  assert.throws(() => G.record.read('f5z9'), /Cannot read/);
});

test('draw: cells cover moves, flip', () => {
  const s = G.init({});
  const d = G.draw(s, {});
  assert.equal(d.cells.length, 64);
  assert.equal(d.cells[0].id, 'a8');
  assert.equal(G.draw(s, { flip: true }).cells[0].id, 'h1');
  assert.equal(d.cells.find(c => c.id === 'd4').label, 'd4, white');
  const ids = new Set(d.cells.map(c => c.id));
  const r = rng(8);
  for (let g = 0; g < 10; g++) {
    let t = G.init({});
    while (!G.result(t)) {
      const ms = G.moves(t);
      for (const m of ms) for (const [a, b] of m.steps) { assert.equal(a, null); assert.ok(ids.has(b)); }
      t = G.play(t, ms[Math.floor(r() * ms.length)]);
    }
  }
});

test('300 random games end, n unique', () => {
  const r = rng(21);
  const winners = new Set();
  for (let g = 0; g < 300; g++) {
    let s = G.init({});
    let ply = 0;
    for (; ply < 200 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      s = G.play(s, ms[Math.floor(r() * ms.length)]);
    }
    const res = G.result(s);
    assert.ok(res);
    assert.equal(res.scores[0] + res.scores[1], s.b.filter(Boolean).length);
    winners.add(res.winner);
  }
  assert.ok(winners.has(0) && winners.has(1));
  load.randomGame(G, {}, [true, true]);
});

test('strings', () => {
  for (const l of ['en', 'ja']) for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'reason.discs', 'special.pass'])
    assert.ok(G.strings[l][k], l + ' ' + k);
  assert.equal(G.strings.en.name, 'Reversi');
  assert.equal(G.strings.ja.name, 'リバーシ');
  assert.ok(!new RegExp('oth' + 'ello', 'i').test(JSON.stringify(G.strings) + G.aiRules));
});
