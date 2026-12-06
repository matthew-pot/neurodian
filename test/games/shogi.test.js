'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const G = load('shogi');
const { randomGame } = load;

// Builds a state from SFEN ("board side hand"), keeping the engine's own state shape from init().
function fromSfen(sfen, opts) {
  const [board, side, hand] = sfen.split(' ');
  const s = G.init(opts || {});
  const b = [];
  for (const row of board.split('/')) {
    let prom = '';
    for (const ch of row) {
      if (ch === '+') { prom = '+'; continue; }
      if (/\d/.test(ch)) { for (let i = 0; i < +ch; i++) b.push(''); continue; }
      b.push(prom + ch); prom = '';
    }
  }
  assert.equal(b.length, 81);
  const h = [{ R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 }, { R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 }];
  if (hand && hand !== '-') {
    for (const m of hand.matchAll(/(\d*)([A-Za-z])/g)) {
      const up = m[2].toUpperCase();
      h[m[2] === up ? 0 : 1][up] += m[1] ? +m[1] : 1;
    }
  }
  return { ...s, b, h, side: side === 'w' ? 1 : 0, first: 0, hist: [], chk: [], res: null };
}
const ns = s => G.moves(s).map(m => m.n);
const playSeq = (s, seq) => { for (const n of seq) s = G.play(s, { n }); return s; };

function perft(s, d) {
  if (d === 1) return G.moves(s).length;
  let n = 0;
  for (const m of G.moves(s)) n += perft(G.play(s, m), d - 1);
  return n;
}

test('start position and perft', () => {
  const s = G.init({});
  assert.equal(G.turn(s), 0);
  assert.equal(G.moves(s).length, 30);
  assert.equal(perft(s, 2), 900);
  assert.equal(perft(s, 3), 25470);
  assert.equal(perft(s, 4), 719731);
});

test('notation and steps', () => {
  const s = G.init({});
  const m = G.moves(s).find(x => x.n === '7g7f');
  assert.deepEqual(m.steps, [['7g', '7f']]);
  const s2 = playSeq(s, ['7g7f', '3c3d']);
  const ms = G.moves(s2);
  assert.ok(ms.some(x => x.n === '8h2b+'));
  assert.ok(ms.some(x => x.n === '8h2b'));
  const s3 = playSeq(s2, ['8h2b+']);
  assert.equal(s3.h[0].B, 1);
  const s4 = playSeq(s3, ['3a2b']);
  const drop = G.moves(s4).find(x => x.n === 'B*5e');
  assert.deepEqual(drop.steps, [['hand0-B', '5e']]);
  assert.equal(G.speak(s2, { n: '8h2b+' }).capture, 'bishop');
});

test('nifu: no second unpromoted pawn on a file', () => {
  const s = fromSfen('4k4/9/9/9/9/9/4P4/9/4K4 b P');
  const m = ns(s);
  assert.ok(!m.some(n => n.startsWith('P*5')));
  assert.ok(m.includes('P*4e'));
  // a tokin does not count
  const s2 = fromSfen('4k4/9/9/9/9/9/4+P4/9/4K4 b P');
  assert.ok(ns(s2).includes('P*5e'));
});

test('uchifuzume: pawn-drop mate illegal, pawn-drop check legal', () => {
  const mate = fromSfen('7nk/7p1/9/8L/9/9/9/9/K8 b GP');
  const m = ns(mate);
  assert.ok(!m.includes('P*1b'));
  assert.ok(m.includes('G*1b'));          // other drops that mate are fine
  const notMate = fromSfen('7nk/7p1/9/9/9/9/9/9/K8 b P');
  assert.ok(ns(notMate).includes('P*1b'));
  const s = G.play(notMate, { n: 'P*1b' });
  assert.equal(G.result(s), null);
  assert.ok(G.facts(notMate, { n: 'P*1b' }, 'all').includes('check'));
});

test('dead pieces and forced promotion', () => {
  const s = fromSfen('k8/6P2/9/7N1/8L/9/9/9/K8 b NLP');
  const m = ns(s);
  assert.ok(m.includes('3b3a+') && !m.includes('3b3a'));     // pawn to last rank
  assert.ok(m.includes('2d1b+') && !m.includes('2d1b'));     // knight to rank b
  assert.ok(m.includes('1e1a+') && !m.includes('1e1a'));     // lance to last rank
  assert.ok(m.includes('1e1b+') && m.includes('1e1b'));      // optional
  assert.ok(m.includes('1e1d') && !m.includes('1e1d+'));     // outside zone
  for (const n of m) {
    if (/^[PL]\*.a$/.test(n) || /^N\*.[ab]$/.test(n)) assert.fail('dead drop ' + n);
  }
  assert.ok(m.includes('N*5c') && m.includes('L*5b') && m.includes('P*5b'));
  // knight from rank e: optional promotion
  const s2 = fromSfen('k8/9/9/9/7N1/9/9/9/K8 b -');
  const m2 = ns(s2);
  assert.ok(m2.includes('2e1c') && m2.includes('2e1c+'));
  // leaving the zone: silver may promote moving out
  const s3 = fromSfen('k8/9/4S4/9/9/9/9/9/K8 b -');
  assert.ok(ns(s3).includes('5c4d+') && ns(s3).includes('5c4d'));
  // gote side: pawn to rank i must promote
  const s4 = fromSfen('k8/9/9/9/9/9/9/2p6/8K w -');
  assert.ok(ns(s4).includes('7h7i+') && !ns(s4).includes('7h7i'));
});

test('king may not stay in check / pinned piece', () => {
  // gote rook on 5a pins the sente gold on 5e against the king on 5i
  const s = fromSfen('4r3k/9/9/9/4G4/9/9/9/4K4 b -');
  const m = ns(s);
  assert.ok(m.includes('5e5d'));
  assert.ok(!m.includes('5e4e') && !m.includes('5e6e'));
});

test('checkmate', () => {
  const s = fromSfen('8k/9/8G/9/9/9/9/9/K8 b G');
  assert.ok(G.facts(s, { n: 'G*1b' }, 'all').includes('checkmate'));
  const s2 = G.play(s, { n: 'G*1b' });
  assert.deepEqual(G.result(s2), { winner: 0, reason: 'checkmate' });
  assert.equal(G.turn(s2), -1);
  assert.equal(G.moves(s2).length, 0);
});

test('sennichite: fourfold repetition is a draw', () => {
  let s = G.init({});
  const cyc = ['2h1h', '8b9b', '1h2h', '9b8b'];
  for (let i = 0; i < 3; i++) {
    for (const n of cyc) { assert.equal(G.result(s), null); s = G.play(s, { n }); }
  }
  assert.equal(s.ply, 12);
  assert.deepEqual(G.result(s), { winner: -1, reason: 'sennichite' });
});

test('perpetual check loses', () => {
  let s = fromSfen('8k/4R4/9/9/9/9/9/9/K8 b -');
  const cyc = ['5b5a', '1a1b', '5a5b', '1b1a'];
  // (fromSfen leaves the history empty, so the first repeated position is the one after 5b5a: 4th time at ply 13)
  let k = 0;
  for (; k < 40 && !G.result(s); k++) s = G.play(s, { n: cyc[k % 4] });
  assert.equal(k, 13);
  assert.deepEqual(G.result(s), { winner: 1, reason: 'perpetualCheck' });
  // the same with Gote checking: Gote loses
  let t = fromSfen('k8/9/9/9/9/9/9/4r4/8K w -');
  const cyc2 = ['5h5i', '1i1h', '5i5h', '1h1i'];
  for (let k2 = 0; k2 < 40 && !G.result(t); k2++) t = G.play(t, { n: cyc2[k2 % 4] });
  assert.deepEqual(G.result(t), { winner: 0, reason: 'perpetualCheck' });
});

test('entering-king declaration', () => {
  const ok = fromSfen('GGGG5/4K4/SSSS3RB/9/9/9/9/9/4k4 b RB');
  assert.ok(ns(ok).includes('declare'));
  const d = G.moves(ok).find(m => m.n === 'declare');
  assert.equal(d.special, 'declare');
  assert.deepEqual(d.steps, []);
  const s = G.play(ok, d);
  assert.deepEqual(G.result(s), { winner: 0, reason: 'declaration' });
  // 27 points: not enough for Sente
  assert.ok(!ns(fromSfen('GGGG5/4K4/SSSS3RB/9/9/9/9/9/4k4 b R4P')).includes('declare'));
  // but enough for Gote
  const g = fromSfen('4K4/9/9/9/9/9/ssss3rb/4k4/gggg5 w r4p');
  assert.ok(ns(g).includes('declare'));
  assert.deepEqual(G.result(G.play(g, { n: 'declare' })), { winner: 1, reason: 'declaration' });
  assert.ok(!ns(fromSfen('4K4/9/9/9/9/9/ssss3rb/4k4/gggg5 w r3p')).includes('declare'));
  // only 9 pieces in the camp
  assert.ok(!ns(fromSfen('GGGG5/4K4/SSS4RB/9/9/9/9/9/4k4 b RB5P')).includes('declare'));
  // in check
  assert.ok(!ns(fromSfen('GGGGp4/4K4/SSSS3RB/9/9/9/9/9/4k4 b RB')).includes('declare'));
  // king outside the camp
  assert.ok(!ns(fromSfen('GGGG5/9/SSSS3RB/4K4/9/9/9/9/4k4 b RB')).includes('declare'));
  // not Sente's turn
  assert.ok(!ns(fromSfen('GGGG5/4K4/SSSS3RB/9/9/9/9/9/4k4 w RB')).includes('declare'));
  // facts: entering the camp completes the conditions
  const pre = fromSfen('GGGG5/9/SSSS3RB/4K4/9/9/9/9/4k4 b RB');
  assert.ok(G.facts(pre, { n: '5d5c' }, 'all').includes('declaration'));
});

test('handicap setups and who moves first', () => {
  const count = (s, side) => s.b.filter(p => p && ((p[p.length - 1] < 'a') ? 0 : 1) === side).length;
  const exp = { none: 20, lance: 19, bishop: 19, rook: 19, rookLance: 18, two: 18, four: 16, six: 14 };
  for (const [hc, n] of Object.entries(exp)) {
    const s = G.init({ handicap: hc });
    assert.equal(count(s, 1), n, hc);
    assert.equal(count(s, 0), 20);
    assert.equal(G.turn(s), hc === 'none' ? 0 : 1, hc);
    assert.ok(G.moves(s).length > 0);
  }
  const l = G.init({ handicap: 'lance' });
  assert.equal(l.b[8], '');      // 1a
  assert.equal(l.b[0], 'l');     // 9a stays
  const b = G.init({ handicap: 'bishop' });
  assert.equal(b.b[16], '');
  assert.equal(b.b[10], 'r');
  const r = G.init({ handicap: 'rook' });
  assert.equal(r.b[10], '');
  const six = G.init({ handicap: 'six' });
  for (const i of [0, 1, 7, 8, 10, 16]) assert.equal(six.b[i], '');
  // the giver's first move is a gote move
  assert.ok(ns(two()).includes('3c3d'));
  function two() { return G.init({ handicap: 'two' }); }
  const kif = G.record.write([{ move: { n: '3c3d' }, before: two() }], { handicap: 'two' });
  assert.match(kif, /手合割：二枚落ち/);
  assert.match(kif, /３四歩\(33\)/);
  assert.deepEqual(G.record.read(kif, {}).map(e => e.n), ['3c3d']);
});

test('move limit', () => {
  assert.equal(G.init({}).limit, 500);
  assert.equal(G.init({ limit: '1000' }).limit, 1000);
  const s = { ...G.init({ limit: '300' }), ply: 299 };
  const t = G.play(s, { n: '7g7f' });
  assert.deepEqual(G.result(t), { winner: -1, reason: 'moveLimit' });
  const u = G.play({ ...G.init({ limit: '300' }), ply: 298 }, { n: '7g7f' });
  assert.equal(G.result(u), null);
  const g = randomGame(G, { limit: '300' }, [true, true], 1000, seeded(5));
  assert.ok(g.ply <= 300);
});

function seeded(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

// Plays a random game and returns the entries for the record.
function randomEntries(opts, rand, maxPly) {
  let s = G.init(opts);
  const entries = [];
  for (let i = 0; i < maxPly && !G.result(s); i++) {
    const ms = G.moves(s);
    const m = ms[Math.floor(rand() * ms.length)];
    entries.push({ move: m, before: s, comment: rand() < 0.1 ? 'note ' + i : undefined });
    s = G.play(s, m);
  }
  return entries;
}

test('KIF write format and 同', () => {
  let s = G.init({});
  const entries = [];
  for (const n of ['7g7f', '3c3d', '8h2b+', '3a2b', 'B*4e']) { entries.push({ move: { n }, before: s }); s = G.play(s, { n }); }
  entries[1].comment = 'hello';
  const kif = G.record.write(entries, {});
  const lines = kif.split('\n');
  assert.equal(lines[1], '   1 ７六歩(77)');
  assert.equal(lines[2], '   2 ３四歩(33)');
  assert.equal(lines[3], '*hello');
  assert.equal(lines[4], '   3 ２二角成(88)');
  assert.equal(lines[5], '   4 同　銀(31)');
  assert.equal(lines[6], '   5 ４五角打');
  const back = G.record.read(kif, {});
  assert.deepEqual(back.map(e => e.n), ['7g7f', '3c3d', '8h2b+', '3a2b', 'B*4e']);
  assert.equal(back[1].comment, 'hello');
  // 不成 and declaration lines
  const dec = fromSfen('GGGG5/4K4/SSSS3RB/9/9/9/9/9/4k4 b RB');
  assert.equal(G.record.write([{ move: { n: 'declare' }, before: dec }], {}).split('\n')[1], '   1 入玉宣言');
  const s2 = playSeq(G.init({}), ['7g7f', '3c3d']);
  assert.match(G.record.write([{ move: { n: '8h2b' }, before: s2 }], {}), /２二角不成\(88\)/);
});

test('KIF read is lenient', () => {
  const kif = '開始日時：2026/01/01\n手合割：平手\n手数----指手---------消費時間--\n   1 ７六歩(77)   ( 0:01/00:00:01)\n   2 ３四歩(33)   ( 0:02/00:00:02)\n   3 投了\n';
  assert.deepEqual(G.record.read(kif, {}).map(e => e.n), ['7g7f', '3c3d']);
  assert.deepEqual(G.record.read('7g7f 3c3d\n8h2b+ 3a2b', {}).map(e => e.n), ['7g7f', '3c3d', '8h2b+', '3a2b']);
  assert.deepEqual(G.record.read('1 ７六歩\n2 ３四歩\n3 ２二角成\n4 同銀', {}).map(e => e.n), ['7g7f', '3c3d', '8h2b+', '3a2b']);
  assert.throws(() => G.record.read('1 ５五玉(59)', {}));
  assert.throws(() => G.record.read('xyz', {}));
});

test('KIF round trip on random games', () => {
  const rand = seeded(42);
  const hcs = ['none', 'none', 'none', 'lance', 'two', 'six'];
  for (let g = 0; g < 18; g++) {
    const opts = { handicap: hcs[g % hcs.length], limit: '500' };
    const entries = randomEntries(opts, rand, 250);
    const kif = G.record.write(entries, opts);
    const back = G.record.read(kif, { limit: '500' });
    assert.deepEqual(back.map(e => e.n), entries.map(e => e.move.n));
    back.forEach((e, i) => assert.equal(e.comment, entries[i].comment));
  }
});

test('draw() cells cover move steps; describe and speak work', () => {
  const rand = seeded(7);
  for (let g = 0; g < 8; g++) {
    let s = G.init({ handicap: g % 2 ? 'four' : 'none' });
    for (let i = 0; i < 120 && !G.result(s); i++) {
      if (i % 10 === 0) {
        for (const flip of [false, true]) {
          const d = G.draw(s, { flip, opts: {} });
          assert.ok(d.w > 0 && d.h > 0 && d.svg.includes('gm-piece'));
          const ids = new Set(d.cells.map(c => c.id));
          assert.equal(ids.size, d.cells.length);
          for (const c of d.cells) assert.ok(Number.isInteger(c.row) && Number.isInteger(c.col) && c.label);
          for (const m of G.moves(s)) for (const [a, b] of m.steps) {
            if (a) assert.ok(ids.has(a), a);
            if (b) assert.ok(ids.has(b), b);
          }
        }
        assert.ok(G.describe(s).includes('九'));
      }
      const ms = G.moves(s);
      const m = ms[Math.floor(rand() * ms.length)];
      const sp = G.speak(s, m);
      assert.equal(sp.seat, G.turn(s));
      assert.ok(sp.special || G.strings.en['piece.' + sp.piece]);
      if (sp.capture) assert.ok(G.strings.en['piece.' + sp.capture]);
      assert.equal(typeof G.facts(s, m, 'all'), 'string');
      s = G.play(s, m);
    }
  }
  // gote pieces are drawn rotated when gote is at the top
  const d = G.draw(G.init({}), { flip: false });
  assert.match(d.svg, /rotate\(180/);
});

test('strings cover reasons, options and specials', () => {
  for (const lang of ['en', 'ja']) {
    const S = G.strings[lang];
    for (const k of ['name', 'rules', 'seat.0', 'seat.1', 'special.declare']) assert.ok(S[k], lang + k);
    for (const r of ['checkmate', 'sennichite', 'perpetualCheck', 'declaration', 'moveLimit']) assert.ok(S['reason.' + r], lang + r);
    for (const o of G.options) { assert.ok(S['opt.' + o.key]); for (const v of o.values) assert.ok(S['opt.' + o.key + '.' + v], lang + o.key + v); }
  }
  assert.equal(G.strings.ja.name, '将棋');
  assert.match(G.aiRules({ limit: '300', handicap: 'rook' }), /300 plies/);
});

test('100+ random games run without errors and with unique n', () => {
  const rand = seeded(2026);
  const reasons = {};
  const hcs = ['none', 'none', 'none', 'lance', 'bishop', 'rook', 'rookLance', 'two', 'four', 'six'];
  for (let g = 0; g < 110; g++) {
    let s = G.init({ handicap: hcs[g % hcs.length], limit: g % 3 ? '500' : '300' });
    let ply = 0;
    for (; ply < 600 && !G.result(s); ply++) {
      const ms = G.moves(s);
      assert.ok(ms.length > 0);
      const set = new Set(ms.map(m => m.n));
      assert.equal(set.size, ms.length);
      s = G.play(s, ms[Math.floor(rand() * ms.length)]);
    }
    const r = G.result(s);
    if (r) reasons[r.reason] = (reasons[r.reason] || 0) + 1;
    JSON.stringify(s);
  }
  assert.ok(Object.keys(reasons).length > 0);
});
