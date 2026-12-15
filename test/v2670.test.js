// Tests for 2.67.0: the style menu of Make a document and Suggest a rewrite…. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {}, Notice: class {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const LANGS = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];

test('2.67.0 style: presets set the axes, the language and its standards stay; what is saved is checked', () => {
  assert.deepEqual(ai.ST_PRESET_IDS, ['auto', 'professional', 'formal', 'plain', 'executive', 'conversational', 'academic', 'persuasive']);
  const t = ai.stNorm({ preset: 'nope', formality: 9, audience: 'x', locale: 'en-GB', address: 'de-formal', inclusive: true, keep: 'never saved' });
  assert.deepEqual(t, { preset: 'auto', formality: 0, audience: '', length: '', locale: 'en-GB', address: 'de-formal', inclusive: true, check: true });
  ai.stApplyPreset(t, 'executive');
  assert.deepEqual([t.preset, t.formality, t.audience, t.length, t.locale, t.address, t.inclusive], ['executive', 4, 'expert', 'concise', 'en-GB', 'de-formal', true]);
  ai.stApplyPreset(t, 'auto');
  assert.deepEqual([t.formality, t.audience, t.length, t.locale], [0, '', '', 'en-GB']);
  assert.equal(ai.stNorm(undefined).preset, 'auto');
});

test('2.67.0 style: the rule says only what was chosen, and never comes before the material and the meaning', () => {
  assert.equal(ai.stRule({}, 'doc'), '');
  const r = ai.stRule({ preset: 'plain', formality: 3, audience: 'general', length: 'concise' }, 'doc');
  assert.match(r, /plain language[\s\S]*neutral[\s\S]*general readers[\s\S]*concise/);
  assert.match(r, /never before the rules on the material, the facts and the meaning/);
  // The length is the level's in a rewrite.
  const rw = ai.stRule({ preset: 'executive', formality: 4, audience: 'expert', length: 'concise' }, 'rewrite');
  assert.doesNotMatch(rw, /the length is/);
  assert.match(rw, /before the level of the rewrite/);
  assert.match(ai.stRule({ locale: 'en-GB' }, 'doc'), /If the text is in English, follow the conventions of British English \(en-GB\)/);
  assert.match(ai.stRule({ address: 'de-formal' }, 'doc'), /German, address the reader as "Sie" \(the formal address\)/);
  assert.match(ai.stRule({ address: 'fr-informal' }, 'rewrite'), /French, address the reader as "tu"/);
  // Japanese and Korean registers: Make a document sends them its own way (aiDocStyleRule).
  assert.match(ai.stRule({ address: 'ja-polite' }, 'rewrite'), /丁寧体/);
  assert.equal(ai.stRule({ address: 'ja-polite' }, 'doc', [], { skipAddress: true }), '');
  assert.match(ai.stRule({ inclusive: true }, 'doc'), /inclusive language/);
  assert.match(ai.stRule({}, 'doc', ['A']), /include each one where it fits/);
  assert.match(ai.stRule({}, 'rewrite', ['A']), /must not change/);
  assert.deepEqual(ai.stAddressIds('ja'), ['ja-plain', 'ja-polite', 'ja-formal']);
  assert.deepEqual(ai.stAddressIds('de-CH'), ['de-informal', 'de-formal']);
  assert.deepEqual(ai.stAddressIds('en'), []);
  assert.deepEqual(ai.stKeepList(' a \n\na\nb '), ['a', 'b']);
});

test('2.67.0 style: Make a document and Suggest a rewrite… send the style and the wording to keep', () => {
  const sys = ai.aiDocSystem('report', false, undefined, '', { tone: { preset: 'formal', formality: 5 }, keep: ['本資料は投資勧誘を目的としたものではありません。'], style: 'ja-plain' });
  assert.match(sys, /The style the user chose: the style is formal/);
  assert.match(sys, /<keep>/);
  assert.match(sys, /常体/);
  assert.doesNotMatch(ai.aiDocSystem('report', false, undefined, '', {}), /The style the user chose/);
  const p = { lang: 'en', s: { ai: { proofGenre: 'auto', proofAutoDefault: true } }, save() {} };
  const ctx = { plugin: p };
  const out = ai.aiPfPrompt('rewrite', 'We may grow 10% in 2027.', ctx, { genre: 'general', level: 'light', tone: { preset: 'plain', locale: 'en-GB' }, keep: 'grow 10%' });
  assert.match(out.system, /plain language/);
  assert.match(out.system, /British English/);
  assert.match(out.system, /<keep> comes from the user’s settings|<request> and <keep> comes from the user’s settings/);
  assert.match(out.stdin, /<keep>\ngrow 10%\n<\/keep>/);
  // Nothing chosen: nothing added; and the other actions of Proofread never get a style.
  const plainOut = ai.aiPfPrompt('rewrite', 'x', ctx, { genre: 'general', level: 'light', tone: {} });
  assert.doesNotMatch(plainOut.system, /The style the user chose/);
  assert.doesNotMatch(ai.aiPfPrompt('typos', 'x', ctx, { genre: 'general', tone: { preset: 'formal' } }).system, /The style the user chose/);
});

test('2.67.0 style: the changes that may alter the meaning are found by comparing before and after', () => {
  const ja = { lang: 'ja' }, en = { lang: 'en' };
  let n = ai.stMeaningNotes(en, 'Sales may rise 12.5% to $3,400 in 2027.', 'Sales will rise to $3,400 in 2027.');
  assert.ok(n.some(x => /12\.5/.test(x)), 'a number gone');
  assert.ok(n.some(x => /“may”/.test(x)), 'a hedge gone');
  assert.ok(n.some(x => /“will”/.test(x)), 'a firm word added');
  n = ai.stMeaningNotes(ja, '売上は10％増える可能性があります。', '売上は必ず１０%増えます。');
  assert.ok(!n.some(x => /10/.test(x) && /数字/.test(x)), 'full-width digits are the same number');
  assert.ok(n.some(x => /「可能性」/.test(x)), 'a hedge gone');
  assert.ok(!n.some(x => /「可能」/.test(x)), 'not twice for 可能 in 可能性');
  assert.ok(n.some(x => /「必ず」/.test(x)), 'a firm word added');
  n = ai.stMeaningNotes(ja, '免責事項：本資料は勧誘ではありません。', '注意：本資料は勧誘ではない。', ['本資料は勧誘ではありません。', 'ない語句']);
  assert.equal(n.filter(x => /そのまま残す語句/.test(x)).length, 1);
  assert.ok(n[0].includes('「本資料は勧誘ではありません。」'));
  assert.deepEqual(ai.stMeaningNotes(en, 'It is fine.', 'It is good.'), []);
  assert.deepEqual(ai.stMeaningNotes(en, 'May we come?', 'May we come in?').filter(x => /“may”/.test(x)), []);
});

test('2.67.0 style: every text of the menu in every language', () => {
  const en = Object.keys(require('../tools/text/aiTextTone.json').en);
  assert.equal(en.length, 54);
  for (const lang of LANGS) {
    const q = { lang };
    for (const k of en) assert.notEqual(ai.aiT(q, k), k, lang + ' ' + k);
    for (const id of ai.ST_PRESET_IDS) assert.notEqual(ai.aiT(q, 'stPreset_' + id), 'stPreset_' + id, lang);
    if (lang !== 'en') assert.notEqual(ai.aiT(q, 'stAbout_plain'), ai.aiT({ lang: 'en' }, 'stAbout_plain'), lang + ' still English');
    assert.match(ai.aiT(q, 'stNoteNumbers', { list: '42' }), /42/, lang);
  }
});
