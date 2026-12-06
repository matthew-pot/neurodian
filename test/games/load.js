// Loads a rule module from main.js for the tests of one game: const G = require('./load')('chess');
// main.js is loaded with a stand-in for the obsidian module, as in the other tests.
'use strict';
const Module = require('module');
const path = require('path');
class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub, MarkdownView: Stub, Component: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, requestUrl: async () => ({ status: 404 }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const rules = require(path.join(__dirname, '..', '..', 'main.js')).gameInternals.gmRules();
module.exports = function (id) { if (!rules[id]) throw new Error('No game ' + id); return rules[id]; };
module.exports.randomGame = function randomGame(G, opts, seats, maxPly = 3000, rand = Math.random) {
  let s = G.init(opts || {}, seats);
  let ply = 0;
  for (; ply < maxPly; ply++) {
    if (G.result(s)) break;
    const ms = G.moves(s);
    if (!ms.length) throw new Error('No moves and no result at ply ' + ply + ':\n' + G.describe(s));
    const m = { ...ms[Math.floor(rand() * ms.length)] };
    if (m.dice === null) m.dice = Array.from({ length: m.diceCount }, () => 1 + Math.floor(rand() * 6));
    s = G.play(s, m);
  }
  return { state: s, ply };
};
