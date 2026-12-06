'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('janggi');

const idx = id => (+id.slice(1) - 1) * 9 + id.charCodeAt(0) - 97;
const names = s => G.moves(s).map(m => m.n);
function playAll(s, list) {
  for (const n of list) {
    const m = G.moves(s).find(x => x.n === n);
    assert.ok(m, 'illegal ' + n + ' in\n' + G.describe(s));
    s = G.play(s, m);
  }
  return s;
}
const started = (opts = {}, han = 'HEHE', cho = 'HEHE') => playAll(G.init(opts), ['setup:' + han, 'setup:' + cho]);
// A custom position after setup: map of point → piece letter (upper case Cho, lower case Han).
function pos(map, turn = 0, opts = {}) {
  const s = started(opts);
  s.b = Array(90).fill(null);
  for (const [id, p] of Object.entries(map)) s.b[idx(id)] = p;
  s.turn = turn;
  s.keys = [s.b.map(x => x || '.').join('') + turn];
  return s;
}
const at = (s, id) => s.b[idx(id)];

test('setup phase: Han chooses first, then Cho, then Cho moves', () => {
  let s = G.init({});
  assert.equal(G.turn(s), 1);
  const ms = G.moves(s);
  assert.deepEqual(ms.map(m => m.n), ['setup:HEHE', 'setup:EHEH', 'setup:HEEH', 'setup:EHHE']);
  for (const m of ms) { assert.equal(m.special, 'setup'); assert.deepEqual(m.steps, []); assert.ok(G.strings.en[m.label] && G.strings.ja[m.label]); }
  assert.deepEqual(G.speak(s, ms[0]), { seat: 1, special: 'setup' });
  s = playAll(s, ['setup:EHHE']);
  assert.equal(G.turn(s), 0);
  assert.ok(G.moves(s).every(m => m.special === 'setup'));
  s = playAll(s, ['setup:HEEH']);
  assert.equal(G.turn(s), 0);
  assert.equal(s.phase, 'play');
  // Han reads from its own left (file i): h10 g10 c10 b10 = 象馬馬象.
  assert.deepEqual(['h10', 'g10', 'c10', 'b10'].map(id => at(s, id)), ['e', 'h', 'h', 'e']);
  assert.deepEqual(['b1', 'c1', 'g1', 'h1'].map(id => at(s, id)), ['H', 'E', 'E', 'H']);
  assert.equal(at(s, 'e2'), 'K');
  assert.equal(at(s, 'e9'), 'k');
});

test('start position move count (HEHE/HEHE): 31 moves plus pass', () => {
  const s = started();
  const ms = names(s);
  assert.equal(ms.length, 32);
  assert.ok(ms.includes('pass') && ms.includes('b1c3') && ms.includes('h1f4') && ms.includes('e2d3'));
  assert.ok(!ms.some(n => n.startsWith('b3') || n.startsWith('h3')));   // cannons have no legal screen yet
});

test('cannon: needs exactly one non-cannon screen, never captures a cannon', () => {
  let s = pos({ e2: 'K', d9: 'k', a1: 'C', a3: 'P', a6: 'r' });
  assert.deepEqual(names(s).filter(n => n.startsWith('a1')).sort(), ['a1a4', 'a1a5', 'a1a6'].sort());
  s = pos({ e2: 'K', d9: 'k', a1: 'C', a3: 'c' });
  assert.deepEqual(names(s).filter(n => n.startsWith('a1')), []);
  s = pos({ e2: 'K', d9: 'k', a1: 'C', a3: 'P', a5: 'c' });
  assert.deepEqual(names(s).filter(n => n.startsWith('a1')), ['a1a4']);
  // Along a palace diagonal, jumping the centre point.
  s = pos({ e2: 'K', d9: 'k', d1: 'C' });
  assert.ok(names(s).includes('d1f3'));
  s = pos({ e2: 'K', d9: 'k', f10: 'C', e9: 'p', d8: 'r' });
  assert.ok(names(s).includes('f10d8'));
  s = pos({ e2: 'K', d9: 'k', f10: 'C', e9: 'c', d8: 'r' });
  assert.ok(!names(s).includes('f10d8'));
});

test('palace diagonals: chariot, general, advisor and soldier', () => {
  let s = pos({ e2: 'K', d10: 'k', d8: 'R', e3: 'R' });
  let ms = names(s);
  assert.ok(ms.includes('d8e9') && ms.includes('d8f10'));
  assert.ok(!ms.includes('e3d2') && !ms.includes('e3f4'));
  ms = names(pos({ e2: 'K', d10: 'k' }));
  for (const n of ['e2d1', 'e2f1', 'e2d3', 'e2f3', 'e2e1', 'e2e3', 'e2d2', 'e2f2']) assert.ok(ms.includes(n), n);
  ms = names(pos({ d2: 'K', d10: 'k', f1: 'A' }));
  assert.ok(ms.includes('d2e2') && !ms.includes('d2e3') && !ms.includes('d2e1') && !ms.includes('d2c2'));
  assert.ok(ms.includes('f1e2') && ms.includes('f1e1') && ms.includes('f1f2') && !ms.includes('f1g1'));
  // Soldiers: forward and sideways; forward-diagonal only on enemy palace diagonals.
  ms = names(pos({ e2: 'K', d10: 'k', e9: 'P', c5: 'P' }));
  assert.ok(ms.includes('e9e10') && ms.includes('e9f10') && ms.includes('e9d9') && ms.includes('e9f9'));
  assert.ok(ms.includes('c5c6') && ms.includes('c5b5') && ms.includes('c5d5') && !ms.includes('c5d6') && !ms.includes('c5c4'));
  ms = names(pos({ e2: 'K', d10: 'k', e8: 'P' }));
  assert.ok(ms.includes('e8e9') && !ms.includes('e8d9') && !ms.includes('e8f9'));
  ms = names(pos({ e2: 'K', f10: 'k', d8: 'P' }));
  assert.ok(ms.includes('d8e9') && ms.includes('d8d9') && ms.includes('d8c8') && !ms.includes('d8c9'));
  ms = names(pos({ e1: 'K', f10: 'k', d3: 'p' }, 1));
  assert.ok(ms.includes('d3e2') && ms.includes('d3d2') && !ms.includes('d3d4'));
});

test('horse and elephant blocking', () => {
  let ms = names(pos({ e2: 'K', d9: 'k', b1: 'H', b2: 'P', d2: 'p' }));
  assert.ok(ms.includes('b1d2') && !ms.includes('b1a3') && !ms.includes('b1c3'));
  ms = names(pos({ e2: 'K', d9: 'k', b1: 'H', c1: 'P' }));
  assert.ok(!ms.includes('b1d2') && ms.includes('b1a3') && ms.includes('b1c3'));
  ms = names(pos({ e3: 'K', d9: 'k', c1: 'E' }));
  assert.ok(ms.includes('c1e4') && ms.includes('c1a4') && ms.includes('c1f3') && !ms.includes('c1e3'));
  ms = names(pos({ e3: 'K', d9: 'k', c1: 'E', d3: 'A' }));
  assert.ok(!ms.includes('c1e4') && ms.includes('c1a4'));
  ms = names(pos({ e3: 'K', d9: 'k', c1: 'E', c2: 'p' }));
  assert.ok(!ms.includes('c1e4') && !ms.includes('c1a4') && ms.includes('c1f3'));
});

test('no moving into check; pass only when not in check', () => {
  const s = pos({ e2: 'K', e10: 'k', b9: 'R' }, 1);
  const t = pos({ e2: 'K', e10: 'k', b10: 'R' }, 1);
  const ms = names(t);
  assert.ok(!ms.includes('pass'));
  assert.ok(!ms.includes('e10d10') && ms.includes('e10e9'));
  assert.ok(names(s).includes('pass'));
});

test('checkmate wins', () => {
  let s = pos({ e2: 'K', e10: 'k', a9: 'R', b1: 'R' });
  assert.match(G.facts(s, G.moves(s).find(m => m.n === 'b1b10'), 'all'), /checkmate/);
  s = playAll(s, ['b1b10']);
  assert.equal(G.result(s).winner, 0);
  assert.equal(G.result(s).reason, 'checkmate');
  assert.equal(G.turn(s), -1);
});

test('bikjang: established when the facing generals are left facing', () => {
  const map = { e2: 'K', e9: 'k', e5: 'P', a1: 'R', i10: 'r' };
  let s = pos(map);
  assert.match(G.facts(s, G.moves(s).find(m => m.n === 'e5d5'), 'all'), /creates bikjang/);
  s = playAll(s, ['e5d5']);
  assert.equal(G.result(s), null);
  assert.ok(s.facing);
  assert.match(G.describe(s), /face each other/);
  const p = playAll(s, ['pass']);
  assert.deepEqual(G.result(p), { winner: 0, reason: 'bikjang', scores: [15, 14.5] });
  const q = playAll(s, ['i10i9']);
  assert.equal(G.result(q).reason, 'bikjang');
  // draw option
  let d = playAll(pos(map, 0, { bikjang: 'draw' }), ['e5d5', 'pass']);
  assert.deepEqual(G.result(d), { winner: -1, reason: 'bikjang', scores: [15, 14.5] });
});

test('bikjang: broken by moving the general aside', () => {
  let s = pos({ e2: 'K', e9: 'k', e5: 'P', a1: 'R', i10: 'r' });
  s = playAll(s, ['e5d5', 'e9d9']);
  assert.equal(G.result(s), null);
  assert.equal(s.facing, false);
  s = playAll(s, ['a1a2']);
  assert.equal(G.result(s), null);
});

test('scoring: 72 vs 73.5 at the start; repetition decided by points', () => {
  let s = started();
  assert.match(G.describe(s), /Cho 72, Han 73\.5/);
  s = playAll(s, ['pass', 'pass', 'pass']);
  assert.equal(G.result(s), null);
  s = playAll(s, ['pass']);
  assert.deepEqual(G.result(s), { winner: 1, reason: 'repetition', scores: [72, 73.5] });
});

test('capture facts give the points', () => {
  const s = pos({ e2: 'K', d9: 'k', a1: 'R', a7: 'r' });
  const m = G.moves(s).find(x => x.n === 'a1a7');
  assert.match(G.facts(s, m, 'some'), /captures the Han chariot \(13 points\)/);
  assert.match(G.facts(s, m, 'all'), /points: Cho 13, Han 1\.5/);
  assert.deepEqual(G.speak(s, m), { seat: 0, piece: 'chariot', from: 'a1', to: 'a7', capture: 'chariot' });
});

test('move limit option', () => {
  for (const [lim, n] of [[undefined, 300], ['200', 200], ['400', 400]]) {
    let s = started(lim ? { limit: lim } : {});
    s.ply = n - 1;
    s = playAll(s, ['b1c3']);
    assert.deepEqual(G.result(s), { winner: 1, reason: 'moveLimit', scores: [72, 73.5] });
    s = started(lim ? { limit: lim } : {});
    s.ply = n - 2;
    s = playAll(s, ['b1c3']);
    assert.equal(G.result(s), null);
  }
});

test('glyph option affects drawing only', () => {
  const s = started();
  const a = G.draw(s, { flip: false, opts: { glyphs: 'hanja' } }).svg;
  const b = G.draw(s, { flip: true, opts: { glyphs: 'hangul' } }).svg;
  assert.ok(a.includes('楚') && a.includes('漢') && a.includes('包') && a.includes('卒') && a.includes('兵'));
  assert.ok(b.includes('초') && b.includes('한') && b.includes('포') && b.includes('졸') && b.includes('병'));
  assert.ok(!b.includes('楚'));
});

test('strings exist in en and ja', () => {
  for (const L of ['en', 'ja']) {
    const S = G.strings[L];
    const keys = ['name', 'rules', 'seat.0', 'seat.1', 'special.pass', 'special.setup',
      'reason.checkmate', 'reason.bikjang', 'reason.repetition', 'reason.moveLimit',
      'piece.general', 'piece.advisor', 'piece.elephant', 'piece.horse', 'piece.chariot', 'piece.cannon', 'piece.soldier'];
    for (const o of G.options) { keys.push('opt.' + o.key); for (const v of o.values) keys.push('opt.' + o.key + '.' + v); }
    for (const k of keys) assert.ok(S[k], L + ' ' + k);
  }
  assert.equal(G.strings.en.name, 'Janggi');
  assert.equal(G.strings.ja.name, 'チャンギ');
  assert.equal(typeof G.aiRules({ bikjang: 'draw', limit: '200' }), 'string');
});

test('200 random games: unique notation, draw() cells cover steps, record round trip', () => {
  let seed = 4242;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const reasons = {};
  for (let g = 0; g < 200; g++) {
    const opts = { bikjang: g % 2 ? 'draw' : 'score', limit: ['300', '200', '400'][g % 3], glyphs: 'hanja' };
    let s = G.init(opts);
    const entries = [];
    for (let ply = 0; ply < 400 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length > 0);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      if (g < 10 && ply % 15 === 0) {
        const d = G.draw(s, { flip: ply % 2 === 1, opts });
        const ids = new Set(d.cells.map(c => c.id));
        for (const m of ms) for (const [a, b] of m.steps) { assert.ok(ids.has(a)); assert.ok(ids.has(b)); }
        assert.ok(typeof G.describe(s) === 'string');
      }
      // Pass less often so that games develop.
      let m = ms[Math.floor(rand() * ms.length)];
      if (m.n === 'pass' && rand() < 0.7) m = ms[Math.floor(rand() * ms.length)];
      if (g < 20) { G.facts(s, m, 'all'); G.speak(s, m); }
      entries.push({ move: m, before: s, comment: ply % 41 === 3 ? 'note ' + ply : undefined });
      s = G.play(s, m);
    }
    const r = G.result(s);
    reasons[r ? r.reason : 'cap'] = (reasons[r ? r.reason : 'cap'] || 0) + 1;
    if (r && r.winner >= 0 && r.reason !== 'checkmate') assert.ok(r.scores[r.winner] > r.scores[1 - r.winner]);
    if (g < 30) {
      const back = G.record.read(G.record.write(entries, opts), opts);
      assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
      entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
      let t = G.init(opts);
      for (const x of back) t = G.play(t, G.moves(t).find(m => m.n === x.n));
      assert.deepEqual(G.result(t), G.result(s));
    }
  }
  assert.ok(reasons.bikjang > 0);
});

test('record read is lenient and rejects garbage', () => {
  assert.deepEqual(G.record.read('1. setup:HEHE setup:ehhe {x} 2.b1c3 a10a9 3. pass', {}),
    [{ n: 'setup:HEHE' }, { n: 'setup:EHHE', comment: 'x' }, { n: 'b1c3' }, { n: 'a10a9' }, { n: 'pass' }]);
  assert.throws(() => G.record.read('1. b1c3 j1j2', {}));
});
