'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('chess');

const fen = f => G.init({ fen: f });
function perft(s, d) {
  const ms = G.moves(s);
  if (d === 1) return ms.length;
  let n = 0;
  for (const m of ms) n += perft(G.play(s, m), d - 1);
  return n;
}
function playSan(s, list) {
  for (const n of list) {
    const m = G.moves(s).find(x => x.n === n);
    assert.ok(m, 'move ' + n + ' not legal; have ' + G.moves(s).map(x => x.n).join(' '));
    s = G.play(s, m);
  }
  return s;
}
// Deterministic pseudo-random numbers so failures can be reproduced.
function rng(seed) { return () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296); }

test('start position has 20 moves', () => {
  const s = G.init({}, [true, true]);
  assert.equal(G.turn(s), 0);
  assert.equal(G.moves(s).length, 20);
  assert.equal(G.result(s), null);
});

test('perft start position', () => {
  const s = G.init({});
  assert.deepEqual([1, 2, 3, 4].map(d => perft(s, d)), [20, 400, 8902, 197281]);
});

test('perft Kiwipete', () => {
  const s = fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  assert.deepEqual([1, 2, 3].map(d => perft(s, d)), [48, 2039, 97862]);
});

test('perft position 3 (en passant and pins)', () => {
  const s = fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1');
  assert.deepEqual([1, 2, 3, 4].map(d => perft(s, d)), [14, 191, 2812, 43238]);
});

test('checkmate (fool\'s mate) with # suffix', () => {
  const s = playSan(G.init({}), ['f3', 'e5', 'g4', 'Qh4#']);
  assert.deepEqual(G.result(s), { winner: 1, reason: 'checkmate' });
  assert.equal(G.turn(s), -1);
  assert.deepEqual(G.moves(s), []);
});

test('stalemate', () => {
  const s = fen('k7/8/1Q6/8/8/8/8/7K b - - 0 1');
  assert.deepEqual(G.result(s), { winner: -1, reason: 'stalemate' });
});

test('threefold repetition', () => {
  let s = playSan(G.init({}), ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1']);
  assert.equal(G.result(s), null);
  s = playSan(s, ['Ng8']);
  assert.deepEqual(G.result(s), { winner: -1, reason: 'repetition' });
});

test('fifty-move rule', () => {
  let s = fen('k7/8/8/8/8/8/8/KR6 w - - 98 80');
  s = playSan(s, ['Rb2']);
  assert.equal(G.result(s), null);
  s = playSan(s, ['Ka7']);
  assert.equal(s.h, 100);
  assert.deepEqual(G.result(s), { winner: -1, reason: 'fifty' });
});

test('insufficient material', () => {
  for (const f of ['k7/8/8/8/8/8/8/K7 w - - 0 1', 'k7/8/8/8/8/8/8/KB6 w - - 0 1', 'k7/8/8/8/8/8/8/KN6 b - - 0 1',
    'kb6/8/8/8/8/8/8/K1B5 w - - 0 1'])
    assert.deepEqual(G.result(fen(f)), { winner: -1, reason: 'material' }, f);
  // bishops on different colours, or a pawn: play on
  for (const f of ['k1b5/8/8/8/8/8/8/K1B5 w - - 0 1', 'k7/8/8/8/8/8/P7/K7 w - - 0 1', 'k7/8/8/8/8/8/8/KNN5 w - - 0 1'])
    assert.equal(G.result(fen(f)), null, f);
  // capturing the last piece ends the game
  const s = playSan(fen('k7/8/8/8/8/8/8/Kr6 w - - 0 1'), ['Kxb1']);
  assert.equal(G.result(s).reason, 'material');
});

test('castling both sides, rights lost', () => {
  const s = fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const ns = G.moves(s).map(m => m.n);
  assert.ok(ns.includes('O-O') && ns.includes('O-O-O'));
  const s2 = playSan(s, ['O-O']);
  assert.equal(s2.b[6], 'K'); assert.equal(s2.b[5], 'R'); assert.equal(s2.c, 'kq');
  assert.match(G.facts(s, G.moves(s).find(m => m.n === 'O-O'), 'all'), /Castles kingside/);
  // cannot castle through an attacked square
  const s3 = fen('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1');
  assert.ok(!G.moves(s3).some(m => m.n === 'O-O'));
  // rook captured: right lost
  const s4 = playSan(fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), ['Rxa8+']);
  assert.equal(s4.c, 'Kk');
});

test('en passant', () => {
  const s = playSan(G.init({}), ['e4', 'a6', 'e5', 'd5']);
  const m = G.moves(s).find(x => x.n === 'exd6');
  assert.ok(m);
  assert.match(G.facts(s, m, 'all'), /black pawn on d5 en passant/);
  assert.equal(G.facts(s, m, 'some'), 'Captures the black pawn on d5.');
  const s2 = G.play(s, m);
  assert.equal(s2.b[35], '');
  assert.equal(G.speak(s, m).special, 'enPassant');
});

test('promotion: four choices with the same steps', () => {
  const s = fen('8/P7/8/8/8/8/8/k6K w - - 0 1');
  const pr = G.moves(s).filter(m => m.from === 'a7');
  assert.deepEqual(pr.map(m => m.n).sort(), ['a8=B', 'a8=N', 'a8=Q+', 'a8=R+']);
  assert.ok(pr.every(m => JSON.stringify(m.steps) === '[["a7","a8"]]'));
  const s2 = G.play(s, pr.find(m => m.n === 'a8=N'));
  assert.equal(s2.b[56], 'N');
  assert.match(G.facts(s, pr[0], 'all'), /Promotes to a queen\. Gives check\./);
});

test('SAN disambiguation', () => {
  const ns = G.moves(fen('k7/8/8/8/8/8/8/KN3N2 w - - 0 1')).map(m => m.n);
  assert.ok(ns.includes('Nbd2') && ns.includes('Nfd2'));
  const ns2 = G.moves(fen('7k/8/8/R7/8/8/8/R5K1 w - - 0 1')).map(m => m.n);
  assert.ok(ns2.includes('R1a3') && ns2.includes('R5a3'));
  const ns3 = G.moves(fen('7k/8/8/8/Q1Q5/8/Q7/6K1 w - - 0 1')).map(m => m.n);
  assert.ok(ns3.includes('Qa4b3') && ns3.includes('Qcb3') && ns3.includes('Q2b3'), ns3.join(' '));
});

test('facts and speak', () => {
  const s = playSan(G.init({}), ['e4', 'd5']);
  const m = G.moves(s).find(x => x.n === 'exd5');
  assert.equal(G.facts(s, m, 'some'), 'Captures the black pawn on d5.');
  assert.deepEqual(G.speak(s, m), { seat: 0, piece: 'pawn', from: 'e4', to: 'd5', capture: 'pawn' });
  const q = G.moves(playSan(G.init({}), ['f3', 'e5', 'g4'])).find(x => x.n === 'Qh4#');
  assert.equal(G.facts(playSan(G.init({}), ['f3', 'e5', 'g4']), q, 'all'), 'Checkmate.');
  assert.equal(G.facts(G.init({}), G.moves(G.init({}))[0], 'some'), '');
});

test('describe', () => {
  const d = G.describe(G.init({}));
  assert.match(d, /8 \| r n b q k b n r \|/);
  assert.match(d, /White to move/);
  assert.match(d, /Castling rights: KQkq/);
  assert.match(d, /Halfmove clock: 0/);
});

test('record: PGN round trip and lenient reading', () => {
  const r = rng(7);
  for (let g = 0; g < 10; g++) {
    let s = G.init({});
    const entries = [];
    for (let i = 0; i < 80 && !G.result(s); i++) {
      const ms = G.moves(s), m = ms[Math.floor(r() * ms.length)];
      entries.push({ move: m, before: s, comment: i % 7 === 3 ? 'note ' + i : undefined });
      s = G.play(s, m);
    }
    const body = G.record.write(entries, {});
    const back = G.record.read(body, {});
    assert.deepEqual(back.map(x => x.n), entries.map(e => e.move.n));
    entries.forEach((e, i) => assert.equal(back[i].comment, e.comment));
  }
  const s = playSan(G.init({}), ['e4']);
  assert.equal(G.record.write([{ move: G.moves(G.init({}))[0], before: G.init({}) }]).startsWith('1. '), true);
  assert.equal(G.record.write([{ move: G.moves(s)[0], before: s }]).startsWith('1... '), true);
  assert.deepEqual(G.record.read('1. e4 e5 2. Nf3 {comment} Nc6 *').map(x => x.n), ['e4', 'e5', 'Nf3', 'Nc6']);
  assert.equal(G.record.read('1. e4 e5 2. Nf3 {comment} Nc6')[2].comment, 'comment');
  assert.deepEqual(G.record.read('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1').map(x => x.n), ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'O-O']);
  assert.deepEqual(G.record.read('1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6?? 4.Qxf7').map(x => x.n).pop(), 'Qxf7#');
  assert.deepEqual(G.record.read('a7a8n', { fen: '8/P7/8/8/8/8/8/k6K w - - 0 1' }).map(x => x.n), ['a8=N']);
  assert.deepEqual(G.record.read('a8Q', { fen: '8/P7/8/8/8/8/8/k6K w - - 0 1' }).map(x => x.n), ['a8=Q+']);
  assert.throws(() => G.record.read('1. e5'), /Cannot read/);
});

test('draw: 64 cells, steps are cells, flip', () => {
  const s = playSan(G.init({}), ['e4']);
  const d = G.draw(s, { flip: false });
  assert.equal(d.cells.length, 64);
  assert.equal(d.cells[0].id, 'a8');
  assert.equal(G.draw(s, { flip: true }).cells[0].id, 'h1');
  assert.ok(d.cells.find(c => c.id === 'e4').label === 'e4, white pawn');
  assert.ok(d.svg.includes('♙︎') && d.svg.includes('♟︎'));
  const ids = new Set(d.cells.map(c => c.id));
  const r = rng(3);
  for (let g = 0; g < 5; g++) {
    let t = G.init({});
    for (let i = 0; i < 60 && !G.result(t); i++) {
      const ms = G.moves(t);
      for (const m of ms) for (const [a, b] of m.steps) { assert.ok(ids.has(a)); assert.ok(ids.has(b)); }
      t = G.play(t, ms[Math.floor(r() * ms.length)]);
    }
  }
});

test('random games end without errors and n is unique', () => {
  const r = rng(11);
  const seen = {};
  for (let g = 0; g < 60; g++) {
    let s = G.init({});
    for (let ply = 0; ply < 800; ply++) {
      const res = G.result(s);
      if (res) { seen[res.reason] = 1; break; }
      const ms = G.moves(s);
      assert.ok(ms.length);
      assert.equal(new Set(ms.map(m => m.n)).size, ms.length);
      s = G.play(s, ms[Math.floor(r() * ms.length)]);
    }
  }
  assert.ok(Object.keys(seen).length >= 2, JSON.stringify(seen));
});

test('random games via load.randomGame', () => {
  for (let g = 0; g < 140; g++) load.randomGame(G, {}, [true, true], 1000);
});

test('strings', () => {
  for (const l of ['en', 'ja']) {
    const S = G.strings[l];
    for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'reason.checkmate', 'reason.stalemate', 'reason.repetition', 'reason.fifty', 'reason.material'])
      assert.ok(S[k], l + ' ' + k);
  }
  assert.equal(G.strings.en.name, 'Chess');
  assert.equal(G.strings.ja.name, 'チェス');
});
