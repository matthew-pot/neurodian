#!/usr/bin/env node
// Measures the strength levels of Play a mini game… (specification "対局機能", 4.4): an AI seat plays a player that
// picks random legal moves (only here, never an opponent in the plugin), or another strength level, and the wins,
// retries, failures and seconds per move are recorded. Uses OpenRouter (OPENROUTER_API_KEY) and main.js as it is.
//
//   node tools/game-strength.js --game reversi --level normal [--vs random|<level>] [--model openai/gpt-5-mini] [--games 10] [--out tools/game-strength.jsonl]
//
// Each finished run appends one JSON line to --out (default tools/game-strength.jsonl) with the date and model.
'use strict';
const Module = require('module');
const path = require('path');
const fs = require('fs');
class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub, MarkdownView: Stub, Component: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, requestUrl: async () => ({ status: 404 }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const main = require(path.join(__dirname, '..', 'main.js'));
const g = main.gameInternals;

const args = Object.fromEntries(process.argv.slice(2).join(' ').split(/--/).filter(Boolean).map(s => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ')]; }));
const game = args.game || 'reversi', level = args.level || 'normal', vs = args.vs || 'random', games = Number(args.games) || 10;
const model = args.model || 'openrouter/auto', out = args.out || path.join(__dirname, 'game-strength.jsonl');
if (!process.env.OPENROUTER_API_KEY) { console.error('Set OPENROUTER_API_KEY.'); process.exit(1); }
if (!g.gmRules()[game]) { console.error('Unknown game: ' + game + ' (' + g.GM_ORDER.join(', ') + ')'); process.exit(1); }
if (!g.GM_LEVELS.includes(level) || (vs !== 'random' && !g.GM_LEVELS.includes(vs))) { console.error('Levels: ' + g.GM_LEVELS.join(', ')); process.exit(1); }

const p = { lang: 'en', s: { ai: { provider: 'openrouter' }, models: { openrouter: model }, game: { provider: 'openrouter', comment: false, timeout: Number(args.timeout) || 120 } }, t: k => k, app: {} };
const aiSeat = lv => ({ kind: 'ai', level: lv, provider: 'openrouter', model });
(async () => {
  const tally = { wins: 0, losses: 0, draws: 0, unfinished: 0, failures: 0, retries: 0, moves: 0, seconds: 0 };
  for (let k = 0; k < games; k++) {
    const me = k % 2; // the measured seat alternates between first and second
    const seats = Array.from({ length: g.gmRules()[game].seats.max }, (_, i) => i === me ? aiSeat(level) : vs === 'random' ? { kind: 'random' } : aiSeat(vs));
    if (game === 'ludo') for (let i = 2; i < seats.length; i++) seats[i] = { kind: 'empty' };
    const m = new g.GmMatch(p, game, { seats: seats.map(s => s.kind === 'random' ? { kind: 'ai', level: 'normal' } : s) });
    let failed = false;
    for (let ply = 0; ply < 1500 && !m.result(); ply++) {
      const t = m.turn(), list = m.moves();
      if (list.length === 1 || seats[t].kind === 'random') { m.play(list[Math.floor(Math.random() * list.length)]); continue; }
      const t0 = Date.now();
      try { const a = await g.gmAskMove(m, t); m.play(a.move); }
      catch (e) { failed = true; tally.failures++; console.error('game ' + (k + 1) + ', ply ' + (ply + 1) + ': ' + (e.detail || e.message)); break; }
      if (t === me) { tally.moves++; tally.seconds += (Date.now() - t0) / 1000; }
    }
    tally.retries += m.retries;
    const r = m.result();
    if (!r || failed) tally.unfinished++;
    else if (r.winner === me) tally.wins++;
    else if (r.winner === -1) tally.draws++;
    else tally.losses++;
    console.log('game ' + (k + 1) + ': ' + (r ? g.gmResultText(m.G, r) + ' (' + r.reason + ')' : 'unfinished') + ', measured seat ' + me);
  }
  const line = { date: new Date().toISOString().slice(0, 10), game, level, vs, model, games, ...tally, secondsPerMove: tally.moves ? +(tally.seconds / tally.moves).toFixed(1) : null };
  delete line.seconds;
  fs.appendFileSync(out, JSON.stringify(line) + '\n');
  console.log(JSON.stringify(line));
})();
