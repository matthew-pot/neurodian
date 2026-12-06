'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('mancala');

const play = (s, ...ns) => ns.reduce((st, n) => G.play(st, G.moves(st).find(m => m.n === n) || assert.fail('no move ' + n)), s);
const total = s => s.p.reduce((a, b) => a + b, 0);

test('start position and seeds option', () => {
  for (const k of ['3', '4', '5', '6']) {
    const s = G.init({ seeds: k });
    assert.equal(total(s), 12 * Number(k));
    assert.equal(G.moves(s).length, 6);
    assert.equal(G.turn(s), 0);
  }
  assert.deepEqual(G.moves(G.init({})).map(m => m.n), ['1', '2', '3', '4', '5', '6']);
  assert.deepEqual(G.moves(G.init({}))[0].steps, [['s1', null]]);
});

test('sowing and extra turn', () => {
  const s = G.init({});
  // Pit 3 with 4 seeds: s4 s5 s6 store -> moves again.
  assert.match(G.facts(s, { n: '3' }, 'some'), /own store: moves again/);
  const t = play(s, '3');
  assert.equal(G.turn(t), 0);
  assert.deepEqual(t.p.slice(0, 7), [4, 4, 0, 5, 5, 5, 1]);
  // Pit 4 (now 5 seeds): s5 s6 store n1 n2 -> North's turn.
  const u = play(t, '4');
  assert.equal(G.turn(u), 1);
  assert.equal(u.p[7], 5);
  assert.match(G.facts(t, { n: '4' }, 'all'), /2 seeds reach the opponent's side/);
  // North sows n1.. and skips South's store.
  const v = G.init({});
  v.turn = 1;
  v.p = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 13, 0];
  const w = play(v, '6');
  assert.equal(w.p[6], 0, 'South store skipped');
  assert.equal(total(w), 14);
});

test('capture on and off', () => {
  const mk = capture => {
    const s = G.init({ capture });
    s.p = [1, 0, 3, 3, 3, 3, 0, 2, 2, 2, 2, 7, 2, 0]; // s1 -> s2 (empty); opposite of s2 is n5 (index 11) = 7
    return s;
  };
  const on = mk('on');
  assert.match(G.facts(on, { n: '1' }, 'some'), /captures 8 seeds/);
  const a = play(on, '1');
  assert.equal(a.p[6], 8);
  assert.equal(a.p[1], 0);
  assert.equal(a.p[11], 0);
  assert.equal(G.speak(on, { n: '1' }).capture, 'seeds');
  const off = mk('off');
  const b = play(off, '1');
  assert.equal(b.p[6], 0);
  assert.equal(b.p[1], 1);
  assert.equal(G.facts(off, { n: '1' }, 'some'), '');
  // Empty opposite pit: no capture.
  const e = mk('on');
  e.p[11] = 0; e.p[12] = 9;
  const c = play(e, '1');
  assert.equal(c.p[6], 0);
  assert.equal(c.p[1], 1);
});

test('end of game sweep and result', () => {
  const s = G.init({});
  s.p = [0, 0, 0, 0, 0, 1, 20, 3, 0, 0, 0, 0, 2, 22];
  assert.match(G.facts(s, { n: '6' }, 'all'), /game ends/);
  const t = play(s, '6');
  assert.equal(G.turn(t), -1);
  assert.deepEqual(G.moves(t), []);
  assert.deepEqual(t.p, [0, 0, 0, 0, 0, 0, 21, 0, 0, 0, 0, 0, 0, 27]);
  assert.deepEqual(G.result(t), { winner: 1, reason: 'score', scores: [21, 27] });
  const d = G.init({});
  d.p = [0, 0, 0, 0, 0, 1, 23, 1, 0, 0, 0, 0, 0, 23];
  assert.deepEqual(G.result(play(d, '6')), { winner: -1, reason: 'score', scores: [24, 24] });
  const w = G.init({});
  w.p = [0, 0, 0, 0, 0, 1, 30, 1, 0, 0, 0, 0, 0, 16];
  assert.equal(G.result(play(w, '6')).winner, 0);
});

test('strings, describe', () => {
  for (const l of ['en', 'ja']) {
    for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'reason.score', 'opt.seeds', 'opt.capture', 'piece.seeds']) assert.ok(G.strings[l][k], l + k);
    for (const o of G.options) for (const v of o.values) assert.ok(G.strings[l]['opt.' + o.key + '.' + v], l + o.key + v);
  }
  assert.match(G.describe(G.init({})), /North pits/);
  assert.match(G.aiRules({ capture: 'off' }), /no captures/);
});

test('record round trip', () => {
  assert.deepEqual(G.record.read('3 {again} 1\n4'), [{ n: '3', comment: 'again' }, { n: '1' }, { n: '4' }]);
  assert.throws(() => G.record.read('3 7'));
  for (let g = 0; g < 30; g++) {
    const opts = { seeds: ['3', '4', '5', '6'][g % 4], capture: g % 2 ? 'on' : 'off' };
    let s = G.init(opts);
    const entries = [];
    while (!G.result(s)) {
      const ms = G.moves(s), m = ms[Math.floor(Math.random() * ms.length)];
      entries.push({ move: m, before: s, comment: entries.length % 4 === 2 ? 'x' + entries.length : undefined });
      s = G.play(s, m);
    }
    const back = G.record.read(G.record.write(entries, opts));
    assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
    entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
    // Replaying the notation gives the same final position.
    let r = G.init(opts);
    for (const x of back) r = play(r, x.n);
    assert.deepEqual(r, s);
  }
});

test('draw: cells cover the steps', () => {
  for (let g = 0; g < 20; g++) {
    const { state } = load.randomGame(G, {}, [true, true], g * 3);
    for (const flip of [false, true]) {
      const d = G.draw(state, { flip });
      assert.equal(d.cells.length, 14);
      const ids = new Set(d.cells.map(c => c.id));
      for (const m of G.moves(state)) for (const [a, b] of m.steps) for (const id of [a, b]) if (id) assert.ok(ids.has(id), id);
      assert.equal(new Set(d.cells.map(c => c.row + ',' + c.col)).size, 14);
    }
  }
});

test('300 random games', () => {
  for (let g = 0; g < 300; g++) {
    const opts = { seeds: ['3', '4', '5', '6'][g % 4], capture: g % 3 ? 'on' : 'off' };
    let s = G.init(opts);
    const sum = total(s);
    let ply = 0;
    for (; ply < 1000 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      const m = ms[Math.floor(Math.random() * ms.length)];
      if (ply % 10 === 0) { G.facts(s, m, 'all'); G.describe(s); G.speak(s, m); }
      s = G.play(s, m);
      assert.equal(total(s), sum);
    }
    const r = G.result(s);
    assert.ok(r);
    assert.equal(r.scores[0] + r.scores[1], sum);
  }
});
