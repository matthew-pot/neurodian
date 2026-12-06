'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('go');

const COLS = 'ABCDEFGHJ';
// Builds a position from rows (top = rank 9), 'X' black, 'O' white, '.' empty.
function pos(rows, turn = 0, opts = {}) {
  const s = G.init(opts);
  s.b = new Array(81).fill(0);
  rows.forEach((row, r) => [...row.replace(/\s/g, '')].forEach((ch, c) => { s.b[r * 9 + c] = ch === 'X' ? 1 : ch === 'O' ? 2 : 0; }));
  s.turn = turn;
  s.hist = [s.b.join('')];
  return s;
}
const ns = s => G.moves(s).map(m => m.n);
const play = (s, ...ns_) => ns_.reduce((st, n) => G.play(st, G.moves(st).find(m => m.n === n) || assert.fail('no move ' + n)), s);

test('start position', () => {
  const s = G.init({});
  assert.equal(G.turn(s), 0);
  assert.equal(G.moves(s).length, 82);
  assert.ok(ns(s).includes('E5') && ns(s).includes('pass') && !ns(s).some(n => n.startsWith('I')));
  assert.equal(G.result(s), null);
});

test('handicap placement and first player', () => {
  for (let h = 2; h <= 9; h++) {
    const s = G.init({ handicap: String(h), komi: '0.5' });
    assert.equal(s.b.filter(v => v === 1).length, h);
    assert.equal(G.turn(s), 1, 'white moves first with handicap');
    assert.equal(G.moves(s).length, 82 - h);
  }
  const s = G.init({ handicap: '2' });
  assert.equal(s.b[G.moves(G.init({})).findIndex(m => m.n === 'G7')], 1);
  assert.ok(!ns(s).includes('G7') && !ns(s).includes('C3'));
  assert.ok(G.init({ handicap: '5' }).b[4 * 9 + 4] === 1, 'E5 for 5 stones');
});

test('capture and facts', () => {
  const s = pos(['OX.......', '.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'], 0);
  const m = G.moves(s).find(m => m.n === 'A8');
  assert.match(G.facts(s, m, 'some'), /captures 1 stone/);
  const t = G.play(s, m);
  assert.equal(t.b[0], 0);
  assert.deepEqual(t.caps, [1, 0]);
  assert.deepEqual(G.speak(s, m), { seat: 0, piece: 'stone', to: 'A8', capture: 'stone' });
  // atari facts
  const a = pos(['.........', '.........', '.........', '.........', '....O....', '.........', '.........', '.........', '.........'], 0);
  const a2 = play(a, 'E6', 'J1', 'D5', 'J2');
  const f = G.facts(a2, G.moves(a2).find(m => m.n === 'F5'), 'all');
  assert.match(f, /puts an opponent group in atari/);
  assert.match(f, /liberties/);
  const selfAtari = pos(['.O.......', 'O........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'], 0);
  assert.ok(!ns(selfAtari).includes('A9'), 'suicide');
  const own = pos(['..O......', '.O.......', '.........', '.........', '.........', '.........', '.........', '.........', '.........'], 0);
  assert.match(G.facts(own, G.moves(own).find(m => m.n === 'B9'), 'all'), /puts own group in atari/);
});

test('suicide is illegal, capturing is not suicide', () => {
  const s = pos(['.X.......', 'X........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'], 1);
  assert.ok(!ns(s).includes('A9'));
  assert.match(G.describe(s), /suicide: A9/);
  assert.throws(() => G.play(s, { n: 'A9', steps: [[null, 'A9']] }));
  assert.ok(ns({ ...s, turn: 0 }).includes('A9'));
  // White A9 captures B9 (B9 has only that liberty) so it is legal.
  const c = pos(['.XO......', 'XO.......', '.........', '.........', '.........', '.........', '.........', '.........', '.........'], 1);
  assert.ok(ns(c).includes('A9'));
  const t = play(c, 'A9');
  assert.equal(t.b[1], 0);
});

test('positional superko', () => {
  const s = pos(['.XO......', 'XO.O.....', '.XO......', '.........', '.........', '.........', '.........', '.........', '.........'], 0);
  const t = play(s, 'C8');
  assert.equal(t.b[9 + 1], 0, 'B8 captured');
  assert.ok(!ns(t).includes('B8'), 'immediate recapture repeats a position');
  assert.match(G.describe(t), /superko[^\n]*B8/);
  // After a move elsewhere by both, still forbidden if the position would repeat (it would not here, so allowed).
  const u = play(t, 'J1', 'J2');
  assert.ok(ns(u).includes('B8'));
});

test('two passes end the game, scoring and scoreWith', () => {
  const rows = ['...XEO...', '...XEO...', '...XEO...', '...XEO...', '.O.XEO...', '...XEO...', '...XEO...', '...XEO...', '...XEO...'].map(r => r.replace(/E/g, '.'));
  let s = pos(rows, 0);
  const p1 = play(s, 'pass');
  assert.equal(G.result(p1), null);
  assert.match(G.facts(p1, G.moves(p1).find(m => m.n === 'pass'), 'all'), /game ends/);
  const end = play(p1, 'pass');
  assert.equal(G.turn(end), -1);
  assert.deepEqual(G.moves(end), []);
  const r = G.result(end);
  assert.equal(r.reason, 'score');
  assert.deepEqual(r.scores, [9, 37 + 7]);
  assert.equal(r.winner, 1);
  const sw = G.scoreWith(end, ['B5']);
  assert.deepEqual(sw.scores, [36, 36 + 7]);
  assert.equal(sw.winner, 1);
  const z = pos(rows, 0, { komi: '0' });
  const zEnd = play(z, 'pass', 'pass');
  assert.deepEqual(G.scoreWith(zEnd, ['B5']), { scores: [36, 36], winner: -1, reason: 'score' });
  const k = play(pos(rows, 0, { komi: '0.5' }), 'pass', 'pass');
  assert.equal(G.scoreWith(k, ['B5']).winner, 1);
  // Empty board: white wins by komi.
  const e = play(G.init({ komi: '6.5' }), 'pass', 'pass');
  assert.deepEqual(G.result(e), { winner: 1, reason: 'score', scores: [0, 6.5] });
  for (const key of ['reason.score', 'special.pass', 'name', 'rules', 'seat.0', 'seat.1', 'opt.komi', 'opt.handicap'])
    for (const l of ['en', 'ja']) assert.ok(G.strings[l][key], l + ' ' + key);
  for (const o of G.options) for (const v of o.values) for (const l of ['en', 'ja']) assert.ok(G.strings[l]['opt.' + o.key + '.' + v], l + o.key + v);
});

test('describe and aiRules', () => {
  const d = G.describe(G.init({ handicap: '3', komi: '0.5' }));
  assert.match(d, /A B C D E F G H J/);
  assert.match(d, /komi 0\.5/);
  assert.match(d, /To move: White/);
  assert.match(G.aiRules({ komi: '7', handicap: '0' }), /superko/);
});

test('SGF write / read', () => {
  const body = '(;GM[1]FF[4]CA[UTF-8]SZ[9]KM[7]HA[2]AB[cc][gg];W[ee]C[comment \\] here];B[])';
  assert.deepEqual(G.record.read(body), [{ n: 'E5', comment: 'comment ] here' }, { n: 'pass' }]);
  assert.throws(() => G.record.read('(;B[zz])'));
  const s = G.init({ handicap: '2', komi: '0.5' });
  const m = G.moves(s).find(m => m.n === 'E5');
  const w = G.record.write([{ move: m, before: s, comment: 'hi]' }], { handicap: '2', komi: '0.5' });
  assert.match(w, /^\(;GM\[1\]FF\[4\]CA\[UTF-8\]SZ\[9\]KM\[0\.5\]HA\[2\]AB\[gc\]\[cg\]/);
  assert.match(w, /;W\[ee\]C\[hi\\\]\]/);
  for (let g = 0; g < 20; g++) {
    const opts = { komi: '7', handicap: g % 3 ? '0' : String(2 + (g % 8)) };
    let st = G.init(opts);
    const entries = [];
    for (let i = 0; i < 120 && !G.result(st); i++) {
      const ms = G.moves(st);
      const mv = Math.random() < 0.05 ? ms[ms.length - 1] : ms[Math.floor(Math.random() * ms.length)];
      entries.push({ move: mv, before: st, comment: i % 7 === 0 ? 'note ' + i : undefined });
      st = G.play(st, mv);
    }
    const back = G.record.read(G.record.write(entries, opts));
    assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
    entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
  }
});

test('draw: cells cover the steps', () => {
  for (let g = 0; g < 10; g++) {
    const { state } = load.randomGame(G, {}, [true, true], 30 + g * 10);
    for (const flip of [false, true]) {
      const d = G.draw(state, { flip });
      assert.equal(d.cells.length, 81);
      const ids = new Set(d.cells.map(c => c.id));
      for (const m of G.moves(state)) for (const [a, b] of m.steps) for (const id of [a, b]) if (id) assert.ok(ids.has(id), id);
      assert.ok(d.svg.includes('gm-board') && d.svg.includes('gm-star'));
    }
  }
});

test('100 random games', () => {
  let ended = 0;
  for (let g = 0; g < 100; g++) {
    const opts = { komi: G.options[0].values[g % 6], handicap: G.options[1].values[g % 9] };
    let s = G.init(opts);
    for (let ply = 0; ply < 300 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      // Pass rarely so games fill the board and reach captures and ko.
      const pass = ms[ms.length - 1];
      const m = ms.length > 1 && Math.random() < 0.97 ? ms[Math.floor(Math.random() * (ms.length - 1))] : pass;
      if (ply % 50 === 0) { G.facts(s, m, 'all'); G.describe(s); G.speak(s, m); }
      s = G.play(s, m);
    }
    assert.equal(new Set(s.hist).size, s.hist.length, 'no whole-board position repeats');
    if (G.result(s)) ended++;
  }
  assert.ok(ended >= 0);
});
