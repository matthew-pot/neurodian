// Tests for 2.30.0: the types of document of Proofread and Check the content.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  return load.call(this, request, parent, isMain);
};
const Plugin = require('../main.js');
const ai = Plugin.aiInternals;
const pf = (ai2 = {}, lang = 'ja') => { const S = { ...ai.aiDefaults, ...ai2 }; ai.aiMigrate(S); return { lang, s: { ai: S }, save() {} }; };
const by = id => ai.AI_PF_BY.get(id);

test('13 types in four groups; the safeguards of each', () => {
  const groups = {};
  for (const g of ai.AI_PF_GENRES) (groups[g.cat] = groups[g.cat] || []).push(g.id);
  assert.deepEqual(groups, {
    daily: ['notes', 'casual', 'general'], work: ['business', 'press', 'marketing', 'technical'],
    formal: ['academic', 'medical', 'finance', 'official', 'legal'], creative: ['creative'] });
  assert.deepEqual(ai.AI_PF_GENRES.filter(g => g.strict).map(g => g.id), ['legal']);
  assert.deepEqual(ai.AI_PF_GENRES.filter(g => g.alwaysDiff).map(g => g.id), ['medical', 'finance', 'legal']);
  assert.deepEqual(ai.AI_PF_GENRES.filter(g => g.careful).map(g => g.id), ['press', 'academic', 'medical', 'finance', 'official']);
  assert.deepEqual(ai.AI_PF_GENRES.filter(g => g.noNotation).map(g => g.id), ['marketing', 'creative']);
  assert.match(by('medical').keep, /dose/); assert.match(by('finance').keep, /amount/); assert.match(by('notes').keep, /full sentences/);
});

test('the descriptions say where a type ends', () => {
  assert.match(by('creative').desc, /a literary or personal essay/);
  assert.doesNotMatch(by('creative').desc, /, an essay/);
  assert.match(by('academic').desc, /an academic essay/);
  assert.match(by('legal').desc, /statute/); assert.match(by('legal').desc, /ordinance/); assert.match(by('legal').desc, /administrative disposition/);
  assert.match(by('official').desc, /other than legislation and dispositions/);
  assert.match(by('general').desc, /fits none of the other types/);
  assert.match(by('notes').desc, /journal/);
  assert.match(by('legal').jaGuide, /法令における漢字使用等について/);
});

test('every type has a name, a line on what it is for and search words in every language', () => {
  const langs = Object.keys(require('../tools/text/aiTextPfAuto.json'));
  assert.equal(langs.length, 15);
  for (const lang of langs) {
    const p = { lang };
    for (const g of [...ai.AI_PF_GENRES, ai.AI_PF_AUTO]) {
      assert.notEqual(ai.aiT(p, 'pfg_' + g.id), 'pfg_' + g.id, lang + ' ' + g.id);
      assert.notEqual(ai.aiT(p, g.aboutKey), g.aboutKey, lang + ' ' + g.aboutKey);
    }
    for (const k of ['pfNotationOffAuto', 'pfGuideDescAuto']) assert.ok(ai.aiT(p, k).length > 10, lang + ' ' + k);
  }
  for (const g of ai.AI_PF_GENRES) assert.ok(g.alias.length >= 15, g.id);
});

test('the search finds a type by the documents it covers, in any language', () => {
  const first = (q, lang = 'ja') => ai.aiSiteItems(pf({}, lang), 'genre', q)[0]?.id;
  assert.equal(first('契約書'), 'legal');
  assert.equal(first('条例'), 'legal');
  assert.equal(first('議事録'), 'business');
  assert.equal(first('論文'), 'academic');
  assert.equal(first('メール'), 'business');
  assert.equal(first('日記'), 'notes');
  assert.equal(first('添付文書'), 'medical');
  assert.equal(first('決算短信'), 'finance');
  assert.equal(first('キャッチコピー'), 'marketing');
  assert.equal(first('minutes', 'en'), 'business');
  assert.equal(first('privacy policy', 'en'), 'legal');
  assert.equal(first('契約書', 'en'), 'legal');
});

test('Automatic: Make notation consistent and Suggest a rewrite… return the type judged', () => {
  const p = pf();
  assert.equal(ai.aiPfSchema({ genre: 'auto' }, p), ai.AI_PF_TEXT_GENRE);
  assert.deepEqual(ai.AI_PF_TEXT_GENRE.properties.genre.enum, ai.AI_PF_GENRES.map(g => g.id));
  assert.equal(ai.aiPfSchema({ genre: 'legal' }, p).properties.genre, undefined);
  assert.equal(ai.aiPfSchema(undefined, p), ai.AI_PF_TEXT_GENRE, 'Automatic is the default');
  const ctx = { plugin: p };
  assert.match(ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'auto' }).system, /Put the id of the type you judged in "genre"/);
  assert.match(ai.aiPfPrompt('notation', '本文', ctx, { genre: 'auto' }).system, /"genre"/);
  assert.doesNotMatch(ai.aiPfPrompt('typos', '本文', ctx, { genre: 'auto' }).system, /"genre"/);
  assert.doesNotMatch(ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'business' }).system, /"genre"/);
});

test('Automatic: a rewrite judged legal, medical or financial is always shown, with its warning', () => {
  const p = pf({ proofDiff: false });
  for (const genre of ['legal', 'medical', 'finance']) {
    const r = ai.aiPfRewriteFinalize({ text: '新しい文', genre }, { plugin: p, input: '古い文', option: { genre: 'auto' } });
    assert.equal(typeof r.confirm, 'function', genre);
  }
  assert.equal(ai.aiPfRewriteFinalize({ text: '新しい文', genre: 'business' }, { plugin: p, input: '古い文', option: { genre: 'auto' } }).markdown, '新しい文');
  // No type came back: shown, to be safe.
  assert.equal(typeof ai.aiPfRewriteFinalize({ text: '新しい文' }, { plugin: p, input: '古い文', option: { genre: 'auto' } }).confirm, 'function');
  // Chosen, not judged: medical and finance are always shown too.
  assert.equal(typeof ai.aiPfRewriteFinalize({ text: '新しい文' }, { plugin: p, input: '古い文', option: { genre: 'medical' } }).confirm, 'function');
  assert.equal(ai.aiPfJudged(p, { genre: 'auto' }, { genre: 'legal' }).strict, true);
  assert.equal(ai.aiPfJudged(p, { genre: 'auto' }, { genre: 'x' }), null);
  assert.equal(ai.aiPfJudged(p, { genre: 'press' }, { genre: 'legal' }).id, 'press');
});

test('Automatic: notation judged to be the author’s own is not changed', () => {
  const ctx = o => ({ plugin: pf(o), input: '古い文', option: { genre: 'auto' } });
  assert.equal(ai.aiPfFix({ text: '新しい文', genre: 'creative' }, ctx(), 'pfNoNotation', true).markdown, null);
  assert.equal(ai.aiPfFix({ text: '新しい文', genre: 'marketing' }, ctx(), 'pfNoNotation', true).markdown, null);
  assert.equal(ai.aiPfFix({ text: '新しい文', genre: 'creative' }, ctx({ proofNotation: { creative: true } }), 'pfNoNotation', true).markdown, '新しい文');
  assert.equal(ai.aiPfFix({ text: '新しい文', genre: 'business' }, ctx(), 'pfNoNotation', true).markdown, '新しい文');
  assert.equal(ai.aiPfFix({ text: '新しい文', genre: 'business' }, ctx({ proofNotation: { business: false } }), 'pfNoNotation', true).markdown, null);
  // Check spelling and grammar is not about notation.
  assert.equal(ai.aiPfFix({ text: '新しい文', genre: 'creative' }, ctx(), 'pfNoChange').markdown, '新しい文');
});

test('Automatic: the prompt carries the notation switches, the guides and the safeguards of every type', () => {
  const p = pf({ proofGuides: { press: '社内の記者ハンドブック', auto: '共通ガイド' }, proofNotation: { business: false } });
  const ctx = { plugin: p };
  const n = ai.aiPfPrompt('notation', '本文', ctx, { genre: 'auto' });
  assert.match(n.stdin, /<guide>\npress: 社内の記者ハンドブック\nother: 共通ガイド\n<\/guide>/);
  assert.match(n.system, /follow the style guide that <guide> names for the type you judged/);
  assert.match(n.system, /If its type is "business" or "marketing" or "creative", change nothing/);
  assert.doesNotMatch(n.system, /keep the author’s notation/, 'no rule asks to keep and to unify notation at once');
  const r = ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'auto' });
  assert.match(r.system, /if it is "legal", keep every defined term/);
  assert.match(r.system, /if it is "medical", keep every number, unit, dose/);
  assert.match(r.system, /if it is "finance", keep every number, amount/);
  assert.match(r.system, /if it is "notes", keep it as notes/);
  // Without guides of its own: the usual guide of each type, for Japanese.
  const plain = ai.aiPfPrompt('notation', '本文', { plugin: pf() }, { genre: 'auto' });
  assert.match(plain.system, /for "press", the 記者ハンドブック/); assert.match(plain.system, /for "legal", for statutes/);
  assert.doesNotMatch(plain.stdin, /<guide>/);
});

test('a chosen type: its safeguard in a rewrite and a check of spelling, and its notation switch', () => {
  const ctx = { plugin: pf() };
  assert.match(ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'medical' }).system, /dose/);
  assert.match(ai.aiPfPrompt('typos', '本文', ctx, { genre: 'notes' }).system, /do not turn fragments/);
  assert.match(ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'creative' }).system, /Keep the notation and spelling of the material as they are/);
  assert.doesNotMatch(ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'business' }).system, /Keep the notation and spelling/);
  assert.match(ai.aiPfPrompt('notation', '本文', ctx, { genre: 'legal' }).system, /法令における漢字使用等について/);
});
