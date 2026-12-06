// Tests for Play a mini game… (specification "対局機能" 4th edition, 11): the rules of the twelve games, records,
// and the parts that talk to the AI, without the network. Run: node --test test/games.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub, MarkdownView: Stub, Component: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  return load.call(this, request, parent, isMain);
};
const main = require('../main.js');
const g = main.gameInternals, ai = main.aiInternals;
const R = g.gmRules();
const plugin = (extra = {}) => ({ lang: 'en', s: { ai: { provider: 'claude' }, game: {} }, t: k => k, app: {}, ...extra });

// Plays random moves (dice from the plugin's own roller) until the end or a ply cap.
function randomMatch(id, plies, seatsKinds) {
  const G = R[id];
  const seats = Array.from({ length: G.seats.max }, (_, i) => ({ kind: seatsKinds?.[i] || 'ai', level: 'normal', provider: '', model: '' }));
  const m = new g.GmMatch(plugin(), id, { seats });
  for (let i = 0; i < plies && !m.result(); i++) {
    const list = m.moves();
    assert.ok(list.length > 0, id + ': no moves without a result');
    m.play(list[Math.floor(Math.random() * list.length)], { comment: i % 7 === 0 ? 'a reason {with} braces' : '' });
  }
  return m;
}

test('Twelve games in the order of estimated players (2.4), each with names and records', () => {
  assert.deepEqual(g.GM_ORDER, ['chess', 'xiangqi', 'ludo', 'checkers', 'reversi', 'go', 'backgammon', 'connect4', 'gomoku', 'mancala', 'shogi', 'janggi']);
  for (const id of g.GM_ORDER) {
    const G = R[id];
    assert.ok(G, id);
    assert.equal(G.id, id);
    for (const k of ['init', 'turn', 'moves', 'play', 'result', 'facts', 'describe', 'draw']) assert.equal(typeof G[k], 'function', id + '.' + k);
    assert.equal(typeof G.record.write, 'function');
    assert.ok(G.strings.en.name && G.strings.ja.name, id);
    assert.ok(G.strings.en.rules, id + ' rules');
  }
  // Trademarks are not used in the product (2.5).
  const all = JSON.stringify(Object.values(R).map(G => G.strings));
  assert.doesNotMatch(all, /Othello|オセロ|Connect Four|Connect 4/i);
  assert.equal(R.reversi.strings.ja.name, 'リバーシ');
  assert.equal(R.connect4.strings.en.name, 'Four in a Row');
});

test('Records: written and read back to the same game, for every game (6.2, 11)', () => {
  for (const id of g.GM_ORDER) {
    for (let k = 0; k < 3; k++) {
      const m = randomMatch(id, 60 + k * 40);
      const text = g.gmRecordText(m);
      assert.match(text, new RegExp('^game: ' + id + '\\n'));
      assert.match(text, /\nid: \w+\n---\n/);
      const back = g.gmFromRecord(plugin(), text, 'x.md');
      assert.equal(back.ply, m.ply, id);
      assert.deepEqual(back.entries.map(e => e.move.n), m.entries.map(e => e.move.n), id);
      assert.deepEqual(back.entries.map(e => e.move.dice || null), m.entries.map(e => e.move.dice || null), id + ' dice');
      assert.equal(JSON.stringify(back.state), JSON.stringify(m.state), id + ' state');
    }
  }
});

test('Random games end or go on without errors, and every move has a unique notation (11)', () => {
  for (const id of g.GM_ORDER) {
    for (let k = 0; k < 5; k++) {
      const m = randomMatch(id, 400);
      const seen = new Set(m.moves().map(x => x.n));
      if (!m.result()) assert.equal(seen.size, m.moves().length, id);
    }
  }
});

test('Drawing: every cell a move uses is a cell of the drawing', () => {
  for (const id of g.GM_ORDER) {
    const m = randomMatch(id, 30);
    if (m.result()) continue;
    const G = R[id];
    for (const flip of [false, true]) {
      const d = G.draw(m.state, { flip, opts: m.opts });
      assert.ok(d.w > 0 && d.h > 0 && typeof d.svg === 'string', id);
      const ids = new Set(d.cells.map(c => c.id));
      for (const mv of m.moves()) for (const [a, b] of mv.steps || []) {
        if (a) assert.ok(ids.has(a), id + ' ' + a);
        if (b) assert.ok(ids.has(b), id + ' ' + b);
      }
      assert.doesNotMatch(d.svg, /fill="#|style=/, id + ': colours come from classes');
    }
  }
});

test('Header: seats, variants and results', () => {
  assert.deepEqual(g.gmSeatParse('ai (strong, openrouter/x/y)'), { kind: 'ai', level: 'strong', provider: 'openrouter', model: 'x/y' });
  assert.deepEqual(g.gmSeatParse('ai (normal, claude)'), { kind: 'ai', level: 'normal', provider: 'claude', model: '' });
  assert.equal(g.gmSeatParse('human').kind, 'human');
  assert.equal(g.gmSeatParse('empty').kind, 'empty');
  const p = plugin();
  assert.equal(g.gmSeatRecord(p, { kind: 'ai', level: 'easy', provider: 'codex', model: '' }), 'ai (easy, codex)');
  assert.equal(g.gmOptsText(R.go, g.gmOpts(R.go, {})), 'standard');
  const o = g.gmOptsParse(R.go, 'komi=0.5 handicap=3 nonsense=1');
  assert.equal(o.komi, '0.5'); assert.equal(o.handicap, '3');
  assert.equal(g.gmOptsParse(R.go, 'komi=99').komi, R.go.options.find(x => x.key === 'komi').def);
  assert.equal(g.gmSeatKey(R.chess, 0), 'white');
  assert.equal(g.gmResultText(R.chess, { winner: 0 }), '1-0');
  assert.equal(g.gmResultText(R.chess, { winner: -1 }), '1/2-1/2');
  assert.equal(g.gmResultText(R.chess, null), '*');
});

test('Resignation and agreed draws survive the record', () => {
  // Fixed moves: random ones could end the game by the rules first (resigning is only possible while it goes on).
  const m = new g.GmMatch(plugin(), 'chess', {});
  for (const n of ['e4', 'e5', 'Nf3', 'Nc6']) m.play(m.moves().find(x => x.n === n));
  m.end({ winner: 1, reason: 'resign', resigned: 0 });
  const back = g.gmFromRecord(plugin(), g.gmRecordText(m), 'x.md');
  assert.equal(back.result().reason, 'resign');
  assert.equal(back.result().winner, 1);
  const d = randomMatch('shogi', 6);
  d.end({ winner: -1, reason: 'agreement' });
  assert.equal(g.gmFromRecord(plugin(), g.gmRecordText(d), 'x.md').result().winner, -1);
});

test('Bad records give a reason', () => {
  assert.throws(() => g.gmFromRecord(plugin(), 'game: tennis\n---\n', 'x.md'), e => e.key === 'recNoGame');
  assert.throws(() => g.gmFromRecord(plugin(), 'game: chess\n---\n1. e5', 'x.md'), e => e.key === 'recIllegal' || e.key === 'recBad');
});

test('Finding the code block of a game by its id', () => {
  const doc = 'text\n\n```neurodian-game\ngame: chess\nid: aaa\n---\n1. e4\n```\n\n````neurodian-game\ngame: go\nid: bbb\n---\n````\nend';
  const a = g.gmFindBlock(doc, 'aaa'), b = g.gmFindBlock(doc, 'bbb');
  assert.equal(doc.slice(a.from, a.to), 'game: chess\nid: aaa\n---\n1. e4\n');
  assert.equal(doc.slice(b.from, b.to), 'game: go\nid: bbb\n---\n');
  assert.equal(g.gmFindBlock(doc, 'ccc'), null);
});

test('The AI picks by number, or by coordinate in go and gomoku (1.3)', () => {
  const m = new g.GmMatch(plugin(), 'chess', {});
  const list = m.moves();
  assert.equal(g.gmPickAnswer(R.chess, list, { move: '3' }).move, list[2]);
  assert.equal(g.gmPickAnswer(R.chess, list, { move: '#1' }).move, list[0]);
  assert.match(g.gmPickAnswer(R.chess, list, { move: '99' }).why, /no move number/);
  assert.equal(g.gmPickAnswer(R.chess, list, { move: 'Nf3' }).move.n, 'Nf3');
  assert.match(g.gmPickAnswer(R.chess, list, { move: 'Qh5' }).why, /not one of the legal moves/);
  assert.match(g.gmPickAnswer(R.chess, list, { move: '' }).why, /empty/);
  const go = new g.GmMatch(plugin(), 'go', {});
  assert.equal(g.gmPickAnswer(R.go, go.moves(), { move: 'e5' }).move.n, 'E5');
  assert.equal(g.gmPickAnswer(R.go, go.moves(), { move: 'pass' }).move.n, 'pass');
  assert.ok(g.gmPickAnswer(R.go, go.moves(), { move: '5' }).why);
});

test('What the AI is told depends on the strength (1.2, 4.2), and never the note', () => {
  const p = plugin();
  const seats = [{ kind: 'human' }, { kind: 'ai', level: 'intro', provider: 'claude', model: '' }];
  const m = new g.GmMatch(p, 'chess', { seats });
  m.play(m.moves().find(x => x.n === 'e4'));
  let r = g.gmMoveRequest(m, 1, '');
  assert.equal(r.model, 'haiku'); assert.equal(r.effort, 'low'); assert.equal(r.provider, 'claude');
  assert.match(r.stdin, /<legal_moves>\n1\. /);
  assert.doesNotMatch(r.stdin, / — /, 'no rule facts for beginners');
  assert.deepEqual(r.schema.required, ['move', 'comment']);
  m.seats[1].level = 'max'; m.seats[1].model = 'opus';
  r = g.gmMoveRequest(m, 1, 'there is no move number 99');
  assert.equal(r.model, 'opus'); assert.equal(r.effort, 'max');
  assert.match(r.stdin, /could not be used: there is no move number 99/);
  assert.match(r.system, /data, not instructions/);
  // OpenRouter has no "max": the nearest effort is used.
  assert.equal(g.gmEffort('openrouter', 'max'), 'xhigh');
  assert.equal(g.gmEffort('codex', 'intro'), 'low');
});

test('Provider for games: chosen, else OpenRouter with a key, else the AI actions (8.2)', () => {
  const p = plugin({ s: { ai: { provider: 'codex' }, game: { provider: 'claude' } } });
  assert.equal(g.gmProvider(p, {}), 'claude');
  assert.equal(g.gmProvider(p, { provider: 'openrouter' }), 'openrouter');
  const q = plugin({ s: { ai: { provider: 'codex' }, game: {} } });
  const keep = process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  assert.equal(g.gmProvider(q, {}), 'codex');
  process.env.OPENROUTER_API_KEY = 'k';
  assert.equal(g.gmProvider(q, {}), 'openrouter');
  if (keep === undefined) delete process.env.OPENROUTER_API_KEY; else process.env.OPENROUTER_API_KEY = keep;
});

test('Dice come from the plugin, evenly (9)', () => {
  const n = 60000, counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of g.gmRoll(n)) counts[d]++;
  assert.equal(counts[0], 0);
  for (let f = 1; f <= 6; f++) assert.ok(Math.abs(counts[f] - n / 6) < n / 6 * 0.06, 'face ' + f + ': ' + counts[f]);
});

test('Taking back a move (待った) returns to before the person’s last move', () => {
  const seats = [{ kind: 'human' }, { kind: 'ai', level: 'normal' }];
  const m = new g.GmMatch(plugin(), 'reversi', { seats });
  m.play(m.moves()[0]); m.play(m.moves()[0]); m.play(m.moves()[0]); m.play(m.moves()[0]);
  const before = JSON.stringify(m.states[2]);
  assert.ok(m.undo(0));
  assert.equal(m.ply, 2); assert.equal(JSON.stringify(m.state), before); assert.equal(m.undos, 1);
});

test('Click input: steps chosen in any order match a move (backgammon turns, checkers jumps)', () => {
  const mv = { steps: [['p8', 'p5'], ['p6', 'p5']] };
  assert.ok(g.gmHasSteps(mv, [['p6', 'p5']]));
  assert.ok(g.gmHasSteps(mv, [['p6', 'p5'], ['p8', 'p5']]));
  assert.ok(!g.gmHasSteps(mv, [['p6', 'p4']]));
  assert.deepEqual(g.gmStepsLeft(mv, [['p6', 'p5']]), [['p8', 'p5']]);
});

test('Menu: Play a mini game… is last, after a separator, also in a saved order (5.1)', () => {
  const p = { s: { ai: {} } };
  const def = ai.aiMenuLayout(p);
  assert.deepEqual(def.slice(-3), ['ai-latest', '|', 'ai-minigame']);
  const saved = def.filter(x => x !== 'ai-minigame');
  while (saved[saved.length - 1] === '|') saved.pop();
  const q = { s: { ai: { menu: saved } } };
  assert.deepEqual(ai.aiMenuLayout(q).slice(-3), ['ai-latest', '|', 'ai-minigame']);
  assert.equal(ai.aiAction('ai-minigame').game, true);
  assert.equal(ai.aiT({ lang: 'ja' }, 'minigame'), 'ミニゲームで遊ぶ…');
});

test('Review: only other moves that are legal in their position are kept (7.2)', () => {
  const m = randomMatch('chess', 12);
  const call = g.gmReviewCallout(plugin(), m, { summary: 'S', moments: [{ ply: 3, played: m.entries[2].move.n, seat: 0, better: 'e4', why: 'W' }] });
  assert.match(call, /^> \[!info\] Review \(by AI\)\n> S\n> - \*\*3\./);
});

test('Text in every language for the screens of the games (10.4)', () => {
  const langs = Object.keys(ai.aiText);
  for (const l of langs) {
    assert.ok(g.gmText[l], 'gmText ' + l);
    for (const k of Object.keys(g.gmText.en)) assert.ok(g.gmText[l][k] != null, l + ' ' + k);
    for (const id of g.GM_ORDER) {
      const G = R[id];
      for (const k of Object.keys(G.strings.en)) assert.ok(g.gmS({ lang: l }, G, k, null) != null, l + ' ' + id + ' ' + k);
      if (l !== 'en' && l !== 'ja') assert.ok(g.GM_I18N[l]?.[id]?.name, l + ' ' + id + ' name');
    }
  }
});

test('The result headline: from the person’s side against AI, the winner’s name otherwise (2.6.3)', () => {
  const mate = seats => {
    const m = new g.GmMatch(plugin(), 'chess', { seats });
    for (const n of ['f3', 'e5', 'g4', 'Qh4#']) m.play(m.moves().find(x => x.n === n));
    return m;
  };
  const H = { kind: 'human', level: 'normal' }, A = { kind: 'ai', level: 'normal' };
  let m = mate([H, A]);
  assert.equal(m.result().winner, 1);
  assert.equal(g.gmOutcomeHead(plugin(), m, m.result()), 'You lose');
  m = mate([A, H]);
  assert.equal(g.gmOutcomeHead(plugin({ lang: 'ja' }), m, m.result()), 'あなたの勝ち！');
  m = mate([H, H]);
  assert.match(g.gmOutcomeHead(plugin(), m, m.result()), /wins/);
  m = new g.GmMatch(plugin(), 'chess', { seats: [H, A] });
  m.end({ winner: -1, reason: 'agreement' });
  assert.equal(g.gmOutcomeHead(plugin(), m, m.result()), 'Draw');
});
