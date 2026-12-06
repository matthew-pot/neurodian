'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('./load')('ludo');
const { randomGame } = require('./load');

const ALL = [true, true, true, true];
const names = s => G.moves(s).map(m => m.n);
const roll = (s, d) => G.play(s, { ...G.moves(s)[0], dice: [d] });
const by = (s, n) => { const m = G.moves(s).find(x => x.n === n); assert.ok(m, 'no move ' + n + ' in ' + names(s)); return G.play(s, m); };
// A position with given token progress per seat and the given die to move.
function pos(tok, die, opts = {}, seats = ALL, turn = 0) {
  const s = G.init(opts, seats);
  for (let i = 0; i < 4; i++) if (tok[i]) s.tok[i] = tok[i].slice();
  s.turn = turn; s.die = die; s.phase = 'move';
  if (die === 6) s.sixes = 1;
  return s;
}

test('start: roll, six to enter', () => {
  let s = G.init({}, ALL);
  assert.equal(G.turn(s), 0);
  assert.deepEqual(G.moves(s), [{ n: 'roll', special: 'roll', dice: null, diceCount: 1, steps: [] }]);
  const a = roll(s, 4);
  assert.deepEqual(G.moves(a), [{ n: 'no move', special: 'pass', steps: [] }]);
  assert.equal(G.turn(G.play(a, G.moves(a)[0])), 1);
  const b = roll(s, 6);
  assert.deepEqual(names(b), ['R1 out']); // all yard tokens are the same move
  assert.deepEqual(G.moves(b)[0].steps, [['y0-1', 't0']]);
  const c = by(b, 'R1 out');
  assert.equal(G.turn(c), 0); // six rolls again
  assert.equal(c.phase, 'roll');
  const d = roll(c, 3);
  assert.deepEqual(names(d), ['R1:3']);
  const e = by(d, 'R1:3');
  assert.equal(G.turn(e), 1);
  assert.deepEqual(e.tok[0], [3, -1, -1, -1]);
  // sixToEnter off: any roll brings a token out
  const f = roll(G.init({ sixToEnter: 'off' }, ALL), 2);
  assert.deepEqual(names(f), ['R1 out']);
  assert.deepEqual(by(f, 'R1 out').tok[0], [0, -1, -1, -1]);
});

test('sixAgain off: a six does not roll again', () => {
  const s = roll(G.init({ sixAgain: 'off' }, ALL), 6);
  assert.equal(G.turn(by(s, 'R1 out')), 1);
});

test('three sixes end the turn', () => {
  let s = G.init({}, [true, false, true, false]);
  s = by(roll(s, 6), 'R1 out');
  s = by(roll(s, 6), 'R1:6');
  assert.equal(s.sixes, 2);
  assert.match(G.facts(s, { ...G.moves(s)[0], dice: [6] }, 'all'), /third six/);
  const t = roll(s, 6);
  assert.equal(G.turn(t), 2);
  assert.equal(t.phase, 'roll');
  assert.deepEqual(t.tok[0], [6, -1, -1, -1]);
  // option off: the third six is played
  let u = G.init({ threeSixes: 'off' }, [true, false, true, false]);
  u = by(roll(u, 6), 'R1 out'); u = by(roll(u, 6), 'R1:6'); u = roll(u, 6);
  assert.equal(G.turn(u), 0);
  assert.equal(u.phase, 'move');
});

test('capture, and safe squares', () => {
  // Green token on t5 (green progress 44); red token at t2 rolls 3
  const s = pos([[2, -1, -1, -1], [44, -1, -1, -1]], 3);
  const m = G.moves(s).find(x => x.n === 'R1:3');
  assert.deepEqual(m.steps, [['t2', 't5']]);
  const a = G.play(s, m);
  assert.deepEqual(a.tok[1], [-1, -1, -1, -1]);
  assert.match(G.facts(s, m, 'some'), /R1 captures G1/);
  assert.equal(G.speak(s, m).capture, 'token');
  // two tokens on the square: no block, both captured
  const s2 = pos([[2, -1, -1, -1], [44, 44, -1, -1]], 3);
  assert.deepEqual(G.play(s2, G.moves(s2)[0]).tok[1], [-1, -1, -1, -1]);
  // star square t8 is safe
  const st = pos([[5, -1, -1, -1], [47, -1, -1, -1]], 3);
  const b = by(st, 'R1:3');
  assert.deepEqual(b.tok[1], [47, -1, -1, -1]);
  assert.match(G.facts(st, G.moves(st)[0], 'all'), /safe square/);
  // start square of another colour (green start t13) is safe
  const gs = pos([[10, -1, -1, -1], [0, -1, -1, -1]], 3);
  assert.deepEqual(by(gs, 'R1:3').tok[1], [0, -1, -1, -1]);
  // safe squares off: capture there
  const off = pos([[5, -1, -1, -1], [47, -1, -1, -1]], 3, { safeSquares: 'off' });
  assert.deepEqual(by(off, 'R1:3').tok[1], [-1, -1, -1, -1]);
  // coming out onto own start square with an opponent there
  const out = pos([[-1, -1, -1, -1], [], [], [13, -1, -1, -1]], 6);
  assert.deepEqual(by(out, 'R1 out').tok[3], [13, -1, -1, -1]);
  const out2 = pos([[-1, -1, -1, -1], [], [], [13, -1, -1, -1]], 6, { safeSquares: 'off' });
  assert.deepEqual(by(out2, 'R1 out').tok[3], [-1, -1, -1, -1]);
  // home column tokens are never captured: green at progress 52 is not on the track
  const hc = pos([[2, -1, -1, -1], [52, -1, -1, -1]], 3);
  assert.deepEqual(by(hc, 'R1:3').tok[1], [52, -1, -1, -1]);
});

test('home column and exact home', () => {
  const s = pos([[50, 53, -1, -1]], 4);
  const ns = names(s);
  assert.deepEqual(ns, ['R1:4']); // 53+4 overshoots
  assert.deepEqual(G.moves(s)[0].steps, [['t50', 'h0-4']]);
  assert.match(G.facts(s, G.moves(s)[0], 'all'), /Enters the home column/);
  const t = pos([[50, 53, -1, -1]], 3);
  assert.deepEqual(G.moves(t).find(m => m.n === 'R2:3').steps, [['h0-3', 'f0']]);
  assert.match(G.facts(t, G.moves(t).find(m => m.n === 'R2:3'), 'all'), /Reaches home/);
  const u = pos([[50, 53, -1, -1]], 5, { exactHome: 'off' });
  assert.deepEqual(names(u), ['R1:5', 'R2:5']);
  assert.equal(by(u, 'R2:5').tok[0][1], 56);
  // finished tokens cannot move; all stuck → no move
  const v = pos([[56, 55, 56, 56]], 3);
  assert.deepEqual(names(v), ['no move']);
  // same place tokens give one move
  const w = pos([[10, 10, 4, -1]], 2);
  assert.deepEqual(names(w), ['R1:2', 'R3:2']);
});

function finish(s, seat) {
  // puts all tokens of seat home except one at 55 and plays a 1 for it
  const n = JSON.parse(JSON.stringify(s));
  n.tok[seat] = [56, 56, 56, 55]; n.turn = seat; n.phase = 'move'; n.die = 1; n.sixes = 0;
  return G.play(n, G.moves(n).find(m => m.n.endsWith(':1')));
}

test('ranking with 2, 3 and 4 seats; empty seats skipped', () => {
  const two = G.init({}, [true, false, true, false]);
  assert.equal(G.turn(G.play(roll(two, 2), { n: 'no move', special: 'pass', steps: [] })), 2);
  let r = G.result(finish(two, 2));
  assert.deepEqual(r, { winner: 2, reason: 'allHome', ranks: [2, 0, 1, 0] });

  const three = G.init({}, [false, true, true, true]);
  assert.equal(G.turn(three), 1);
  let s = finish(three, 3);
  assert.equal(G.result(s), null);
  assert.deepEqual(s.done, [3]);
  assert.equal(G.turn(s), 1); // finished seat is skipped: 3 → 1
  s = finish(s, 1);
  assert.deepEqual(G.result(s), { winner: 3, reason: 'allHome', ranks: [0, 2, 3, 1] });

  let f = G.init({}, ALL);
  f = finish(f, 1); f = finish(f, 0);
  assert.equal(G.result(f), null);
  assert.equal(G.turn(f), 2);
  f = finish(f, 3);
  assert.deepEqual(G.result(f).ranks, [2, 1, 4, 3]);
  assert.equal(G.turn(f), -1);
  // finishing with a six: the finished seat does not roll again
  const g = G.init({}, ALL);
  g.tok[0] = [56, 56, 56, 50]; g.phase = 'move'; g.die = 6; g.sixes = 1;
  const g2 = G.play(g, G.moves(g)[0]);
  assert.equal(G.turn(g2), 1);
  assert.throws(() => G.init({}, [true, false, false, false]));
});

test('record round trip including dice', () => {
  for (let g = 0; g < 30; g++) {
    const seats = [ALL, [true, false, true, false], [false, true, true, true]][g % 3];
    const opts = g % 2 ? { exactHome: 'off', sixToEnter: 'off' } : {};
    let s = G.init(opts, seats); const entries = [];
    for (let ply = 0; ply < 3000 && !G.result(s); ply++) {
      const ms = G.moves(s);
      const m = { ...ms[Math.floor(Math.random() * ms.length)] };
      if (m.dice === null) m.dice = [1 + Math.floor(Math.random() * 6)];
      entries.push({ move: m, before: s, comment: ply % 41 === 7 ? 'nice move' : undefined });
      s = G.play(s, m);
    }
    const body = G.record.write(entries, opts);
    const back = G.record.read(body, opts);
    assert.equal(back.length, entries.length);
    let t = G.init(opts, seats);
    back.forEach((e, i) => {
      assert.equal(e.n, entries[i].move.n);
      if (e.dice) assert.deepEqual(e.dice, entries[i].move.dice);
      if (entries[i].comment) assert.equal(e.comment, entries[i].comment);
      const m = G.moves(t).find(x => x.n === e.n);
      assert.ok(m);
      t = G.play(t, e.dice ? { ...m, dice: e.dice } : m);
    });
    assert.deepEqual(t, s);
  }
  assert.deepEqual(G.record.read('R roll:6 R1:out roll:4 R1:4\nG  roll:2 pass'),
    [{ n: 'roll', dice: [6] }, { n: 'R1 out' }, { n: 'roll', dice: [4] }, { n: 'R1:4' }, { n: 'roll', dice: [2] }, { n: 'no move' }]);
  assert.throws(() => G.record.read('R roll:7'));
});

test('draw cells cover every step cell', () => {
  for (let g = 0; g < 10; g++) {
    const seats = g % 2 ? ALL : [true, false, true, false];
    let s = G.init({}, seats);
    for (let ply = 0; ply < 600 && !G.result(s); ply++) {
      if (ply % 3 === 0) {
        const d = G.draw(s, { flip: g % 3 === 0 });
        const ids = new Set(d.cells.map(c => c.id));
        assert.equal(ids.size, 92);
        for (const m of G.moves(s)) for (const [a, b] of m.steps) { assert.ok(ids.has(a), a); assert.ok(ids.has(b), b); }
      }
      const ms = G.moves(s);
      const m = { ...ms[Math.floor(Math.random() * ms.length)] };
      if (m.dice === null) m.dice = [1 + Math.floor(Math.random() * 6)];
      s = G.play(s, m);
    }
  }
});

test('300 random games end; n unique in every position', () => {
  const variants = [{}, { sixToEnter: 'off' }, { exactHome: 'off', safeSquares: 'off' }, { sixAgain: 'off' }, { threeSixes: 'off' }];
  const seatSets = [ALL, [true, false, true, false], [true, true, false, false], [false, true, true, true], [true, true, true, false]];
  let unfinished = 0;
  for (let g = 0; g < 300; g++) {
    const opts = variants[g % variants.length], seats = seatSets[Math.floor(g / 5) % seatSets.length];
    let s = G.init(opts, seats), ply = 0;
    for (; ply < 3000 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      assert.ok(seats[G.turn(s)]);
      const m = { ...ms[Math.floor(Math.random() * ms.length)] };
      if (m.dice === null) m.dice = [1 + Math.floor(Math.random() * 6)];
      s = G.play(s, m);
    }
    const r = G.result(s);
    if (!r) { unfinished++; continue; }
    const act = seats.filter(Boolean).length;
    assert.deepEqual(r.ranks.filter(x => x).sort(), Array.from({ length: act }, (_, i) => i + 1));
    seats.forEach((a, i) => { if (!a) assert.equal(r.ranks[i], 0); });
  }
  assert.ok(unfinished < 5);
  assert.ok(randomGame(G, {}, ALL).ply > 0);
  assert.ok(G.describe(G.init({}, ALL)).length > 0);
});
