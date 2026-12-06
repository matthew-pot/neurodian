'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('./load')('backgammon');
const { randomGame } = require('./load');

// Builds a position: w/b map absolute point (seat 0 numbering) → count.
function pos(w, b, extra = {}) {
  const s = G.init({ cube: extra.cube || 'off' });
  s.pts = Array(24).fill(0);
  for (const [a, k] of Object.entries(w)) s.pts[a - 1] += k;
  for (const [a, k] of Object.entries(b)) s.pts[a - 1] -= k;
  const onW = Object.values(w).reduce((x, y) => x + y, 0), onB = Object.values(b).reduce((x, y) => x + y, 0);
  s.bar = extra.bar || [0, 0];
  s.off = [15 - onW - s.bar[0], 15 - onB - s.bar[1]];
  s.phase = 'move'; s.turn = extra.turn || 0; s.dice = extra.dice || null;
  return s;
}
const names = s => G.moves(s).map(m => m.n);
const roll = (s, d) => G.play(s, { ...G.moves(s).find(m => m.special === 'roll'), dice: d });

test('opening roll: ties roll again, higher die moves first with both dice', () => {
  let s = G.init({});
  assert.deepEqual(names(s), ['roll']);
  assert.equal(G.moves(s)[0].diceCount, 2);
  s = roll(s, [4, 4]);
  assert.equal(s.phase, 'opening');
  assert.deepEqual(names(s), ['roll']);
  const w = roll(s, [3, 1]);
  assert.equal(G.turn(w), 0);
  assert.equal(G.moves(w).length, 16);
  assert.ok(names(w).includes('8/5 6/5'));
  const b = roll(s, [1, 3]);
  assert.equal(G.turn(b), 1);
  assert.ok(names(b).includes('8/5 6/5'));
  // Black's 8/5 6/5 is p17→p20, p19→p20
  const m = G.moves(b).find(x => x.n === '8/5 6/5');
  assert.deepEqual(m.steps.map(x => x.join('-')).sort(), ['p17-p20', 'p19-p20']);
});

test('must use both dice when possible', () => {
  // 13/7 is blocked, so the 3 must be played first to use both dice
  const s = pos({ 13: 1 }, { 7: 2 }, { dice: [6, 3] });
  assert.deepEqual(names(s), ['13/10 10/4']);
});

test('only one die playable: the larger one', () => {
  const s = pos({ 13: 1 }, { 2: 2 }, { dice: [6, 5] });
  assert.deepEqual(names(s), ['13/7']);
  // when only the smaller can be played, it is played
  const t = pos({ 13: 1 }, { 2: 2, 7: 2 }, { dice: [6, 5] });
  assert.deepEqual(names(t), ['13/8']);
});

test('enter from the bar first; closed board means no move', () => {
  const s = pos({ 13: 5 }, { 19: 2 }, { bar: [1, 0], dice: [6, 1] });
  const ms = G.moves(s);
  assert.ok(ms.length > 0);
  for (const m of ms) { assert.ok(m.n.startsWith('bar/24')); assert.deepEqual(m.steps[0], ['bar0', 'p24']); }
  const c = pos({ 13: 5 }, { 19: 2, 20: 2, 21: 2, 22: 2, 23: 2, 24: 2 }, { bar: [1, 0], dice: [6, 1] });
  assert.deepEqual(G.moves(c), [{ n: 'no move', special: 'pass', steps: [] }]);
  assert.equal(G.autoForced, true);
  const after = G.play(c, G.moves(c)[0]);
  assert.equal(G.turn(after), 1);
  assert.equal(after.phase, 'roll');
  // Black on the bar enters on White's 1-6 points (p1..p6)
  const bb = pos({ 13: 2 }, { 12: 5 }, { bar: [0, 1], dice: [2, 1], turn: 1 });
  for (const m of G.moves(bb)) assert.ok(m.steps[0][0] === 'bar1' && /^p[12]$/.test(m.steps[0][1]));
});

test('hitting a blot sends it to the bar', () => {
  const s = pos({ 13: 2 }, { 10: 1, 1: 1 }, { dice: [3, 2] });
  const m = G.moves(s).find(x => x.n === '13/11 13/10*');
  assert.ok(m);
  const a = G.play(s, m);
  assert.equal(a.bar[1], 1);
  assert.match(G.facts(s, m, 'some'), /Hits 1 blot/);
});

test('bearing off, including with a higher die from the highest point', () => {
  const s = pos({ 3: 2, 2: 1 }, { 20: 2 }, { dice: [6, 5] });
  assert.deepEqual(names(s), ['3/off(2)']);
  // not allowed while a checker is outside the home board
  const t = pos({ 7: 1, 3: 1 }, { 20: 2 }, { dice: [6, 5] });
  assert.deepEqual(names(t).sort(), ['7/1 3/off', '7/2 3/off']);
  // exact die bears off; higher die from a lower point is not allowed when a higher point is occupied
  const u = pos({ 5: 1, 2: 1 }, { 20: 2 }, { dice: [6, 3] });
  assert.deepEqual(names(u).sort(), ['5/2 2/off', '5/off 2/off']);
  // a 6 cannot bear off from the 2-point while the 5-point is occupied
  const v = pos({ 5: 1, 2: 1 }, { 20: 2 }, { dice: [6, 6] });
  assert.deepEqual(names(v), ['5/off 2/off']);
  assert.deepEqual(G.moves(v)[0].steps, [['p5', 'off0'], ['p2', 'off0']]);
});

test('single, gammon and backgammon scoring', () => {
  const fin = (b, off1) => {
    const s = pos({ 1: 1 }, b, { dice: [2, 1] });
    if (off1 !== undefined) s.off[1] = off1;
    return G.result(G.play(s, G.moves(s)[0]));
  };
  assert.deepEqual(fin({ 20: 13 }, 2), { winner: 0, reason: 'bearoff', points: 1, scores: [1, 0] });
  assert.equal(fin({ 12: 15 }).points, 2);
  assert.equal(fin({ 12: 14, 3: 1 }).points, 3);
  const bar = pos({ 1: 1 }, { 12: 14 }, { dice: [2, 1], bar: [0, 1] });
  assert.equal(G.result(G.play(bar, G.moves(bar)[0])).points, 3);
  // multiplied by the cube
  const c = pos({ 1: 1 }, { 12: 15 }, { dice: [2, 1], cube: 'on' });
  c.cube = { value: 4, owner: 0 };
  const r = G.result(G.play(c, G.moves(c)[0]));
  assert.equal(r.points, 8);
  assert.deepEqual(r.scores, [8, 0]);
  assert.equal(G.turn(G.play(c, G.moves(c)[0])), -1);
});

test('doubling cube: double, take, drop', () => {
  let s = G.init({ cube: 'on' });
  s = roll(s, [5, 2]);
  s = G.play(s, G.moves(s)[0]);
  assert.equal(G.turn(s), 1);
  assert.deepEqual(names(s), ['roll', 'double']);
  const d = G.play(s, G.moves(s).find(m => m.n === 'double'));
  assert.equal(G.turn(d), 0);
  assert.deepEqual(names(d), ['take', 'drop']);
  const dr = G.play(d, G.moves(d).find(m => m.n === 'drop'));
  assert.deepEqual(G.result(dr), { winner: 1, reason: 'drop', points: 1, scores: [0, 1] });
  const tk = G.play(d, G.moves(d).find(m => m.n === 'take'));
  assert.deepEqual(tk.cube, { value: 2, owner: 0 });
  assert.equal(G.turn(tk), 1);
  assert.deepEqual(names(tk), ['roll']); // Black no longer owns the cube
  let t = roll(tk, [3, 1]); t = G.play(t, G.moves(t)[0]);
  assert.deepEqual(names(t), ['roll', 'double']); // White owns it
  const d2 = G.play(t, G.moves(t)[1]);
  const dr2 = G.play(d2, G.moves(d2).find(m => m.n === 'drop'));
  assert.deepEqual(G.result(dr2), { winner: 0, reason: 'drop', points: 2, scores: [2, 0] });
  // cube off: no double
  let o = roll(G.init({}), [5, 2]); o = G.play(o, G.moves(o)[0]);
  assert.deepEqual(names(o), ['roll']);
});

test('facts and describe', () => {
  let s = roll(G.init({}), [3, 1]);
  const m = G.moves(s).find(x => x.n === '8/5 6/5');
  const f = G.facts(s, m, 'all');
  assert.match(f, /Makes point 5/);
  assert.match(f, /Pips after: White 163, Black 167/);
  assert.match(G.describe(s), /White to move with dice 3-1/);
});

function playRecorded(opts, rand) {
  let s = G.init(opts); const entries = [];
  for (let ply = 0; ply < 3000 && !G.result(s); ply++) {
    const ms = G.moves(s);
    const m = { ...ms[Math.floor(rand() * ms.length)] };
    if (m.dice === null) m.dice = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
    entries.push({ move: m, before: s, comment: ply % 37 === 5 ? 'a note' : undefined });
    s = G.play(s, m);
  }
  return entries;
}

test('record round trip including dice and replay', () => {
  for (let g = 0; g < 30; g++) {
    const opts = { cube: g % 2 ? 'on' : 'off' };
    const entries = playRecorded(opts, Math.random);
    const body = G.record.write(entries, opts);
    const back = G.record.read(body, opts);
    assert.equal(back.length, entries.length);
    let s = G.init(opts);
    back.forEach((e, i) => {
      assert.equal(e.n, entries[i].move.n);
      if (entries[i].move.special === 'roll') assert.deepEqual(e.dice, entries[i].move.dice);
      if (entries[i].comment) assert.equal(e.comment, entries[i].comment);
      const m = G.moves(s).find(x => x.n === e.n);
      assert.ok(m, 'move ' + e.n);
      s = G.play(s, e.dice ? { ...m, dice: e.dice } : m);
    });
  }
  assert.throws(() => G.record.read('1. W roll:7-1'));
  assert.deepEqual(G.record.read('start roll:5-2\n 1.  W   8/3 6/5\n2. B roll:6-6 no move'),
    [{ n: 'roll', dice: [5, 2] }, { n: '8/3 6/5' }, { n: 'roll', dice: [6, 6] }, { n: 'no move' }]);
});

test('draw cells cover every step cell', () => {
  for (let g = 0; g < 20; g++) {
    let s = G.init({ cube: 'on' });
    for (let ply = 0; ply < 400 && !G.result(s); ply++) {
      for (const flip of [false, true]) {
        const d = G.draw(s, { flip });
        const ids = new Set(d.cells.map(c => c.id));
        assert.equal(ids.size, 28);
        for (const m of G.moves(s)) for (const [a, b] of m.steps) { assert.ok(ids.has(a), a); assert.ok(ids.has(b), b); }
      }
      const ms = G.moves(s);
      const m = { ...ms[Math.floor(Math.random() * ms.length)] };
      if (m.dice === null) m.dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
      s = G.play(s, m);
    }
  }
});

test('300 random games end; n unique in every position', () => {
  let unfinished = 0;
  for (let g = 0; g < 300; g++) {
    const opts = { cube: g % 3 ? 'off' : 'on' };
    let s = G.init(opts), ply = 0;
    for (; ply < 3000 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      const m = { ...ms[Math.floor(Math.random() * ms.length)] };
      if (m.dice === null) m.dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
      s = G.play(s, m);
    }
    const r = G.result(s);
    if (!r) unfinished++;
    else assert.equal(r.scores[r.winner], r.points);
  }
  assert.equal(unfinished, 0);
  assert.ok(randomGame(G, {}, undefined, 3000).ply > 0);
});
