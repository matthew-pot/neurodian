// Tests for 2.61.1: Make a schedule writes dates and countries for the reader. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub, MarkdownView: Stub, Component: Stub, MarkdownRenderChild: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const S = require('../main.js').scheduleInternals;

test('2.61.1 schedule: dates are written as the date field shows them, by the system locale', () => {
  const had = Object.prototype.hasOwnProperty.call(global, 'window');
  const lang = l => { global.window = { navigator: { language: l } }; return S.schDateText('2027-01-10'); };
  try {
    assert.equal(lang('en-US'), '01/10/2027');
    assert.equal(lang('en-GB'), '10/01/2027');
    assert.equal(lang('ja-JP'), '2027/01/10');
    assert.equal(lang('zh-CN'), '2027/01/10');
    assert.equal(lang('de-DE'), '10.01.2027');
  } finally { if (!had) delete global.window; }
  // Outside a window (and for anything that is not a date): ISO, as before.
  assert.equal(S.schDateText('2027-01-10'), '2027-01-10');
});

test('2.61.1 schedule: countries are named in the language of Obsidian, アメリカ and イギリス in Japanese', () => {
  const ja = { lang: 'ja' }, en = { lang: 'en' }, ko = { lang: 'ko' };
  assert.equal(S.schCountryName(ja, 'DE', 'Deutschland'), 'ドイツ');
  assert.equal(S.schCountryName(ja, 'US', 'United States of America'), 'アメリカ');
  assert.equal(S.schCountryName(ja, 'GB', 'United Kingdom'), 'イギリス');
  assert.equal(S.schCountryName(ko, 'JP', '日本'), '일본');
  assert.equal(S.schCountryName(en, 'KR', '대한민국'), 'South Korea');
  // A code Intl has no name for keeps the library's name (not “Unknown region”).
  assert.equal(S.schCountryName(ja, 'XY', 'Somewhere'), 'Somewhere');
});

test('2.61.1 schedule: holidays are kept free of plans or open to plans, in every language', () => {
  const t = require('../tools/text/aiTextSchedule.json');
  assert.equal(t.ja.schHolUse_avoid, '予定を入れない');
  assert.equal(t.ja.schHolUse_show, '予定を入れる');
  for (const [l, v] of Object.entries(t)) assert.ok(v.schHolUse_avoid && v.schHolUse_show && v.schHolUse_avoid !== v.schHolUse_show, l);
});
