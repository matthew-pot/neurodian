// Tests for the format of dates chosen in the settings. Run: node --test test/dates.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const M = require('../main.js'), ai = M.aiInternals, S = M.scheduleInternals;
const d = new Date(2026, 1, 3, 15, 5);
const P = (dateFormat, lang = 'en', locale = lang) => ({ lang, locale, s: { dateFormat, ai: {} }, save() {} });

test('Date format: a format chosen comes before the language', () => {
  for (const [lang, locale] of [['en', 'en'], ['ja', 'ja'], ['de', 'de'], ['en', ai.ISO_LOCALE]]) {
    for (const [f, day] of [['us', '02/03/2026'], ['uk', '03/02/2026'], ['dot', '03.02.2026'], ['dash', '03-02-2026'], ['dotsp', '3.\u00a02.\u00a02026']]) {
      assert.equal(ai.aiDateText(P(f, lang, locale), d), day);
      assert.equal(ai.aiDateText(P(f, lang, locale), d, true), day + ', 15:05');
      assert.ok(ai.dateLabel(d, locale, f).startsWith(day + ', 15:05 ('));
    }
    assert.equal(ai.aiDateText(P('iso', lang, locale), d, true), '2026-02-03 15:05');
    assert.ok(ai.dateLabel(d, locale, 'iso').startsWith('2026-02-03 15:05 ('));
  }
});

test('Date format: Automatic, nothing saved or an unknown value follow the language', () => {
  for (const f of ['auto', undefined, 'other']) {
    assert.equal(ai.aiDateText(P(f), d), 'Feb 3, 2026');
    assert.equal(ai.aiDateText(P(f, 'en', ai.ISO_LOCALE), d), '2026-02-03');
  }
  assert.equal(ai.dateDigits(d, 'en'), '02/03/2026');
  assert.equal(ai.dateDigits(d, 'en-001'), '03/02/2026');
  assert.equal(ai.dateDigits(d, ai.ISO_LOCALE), '2026-02-03');
});

test('Date format: the separator of the language, as Intl has it for that language', () => {
  const dots = 'be bg da et fi he is ka lv mk nb nn no pl ro sq'.split(' ');
  for (const l of dots) assert.deepEqual(ai.language(l), ['en', ai.DOT_LOCALE], l);
  assert.deepEqual(ai.language('nl'), ['en', ai.DASH_LOCALE]);
  for (const l of ['cs', 'sk', 'sl']) assert.deepEqual(ai.language(l), ['en', ai.SPACED_LOCALE], l);
  for (const l of ['sr', 'hr', 'bs']) assert.deepEqual(ai.language(l), ['en', ai.ENDED_LOCALE], l);
  for (const l of ['cs', 'sk', 'sl', 'sr', 'bs']) {
    const intl = new Intl.DateTimeFormat(l, { year: 'numeric', month: 'numeric', day: 'numeric' }).format(d);
    assert.equal(ai.dateDigits(d, ai.language(l)[1]).replace(/\u00a0/g, ' '), intl.replace(/\u00a0/g, ' '), l);
  }
  // Never a numbered list in a note: no ordinary space after the day.
  for (const l of [ai.SPACED_LOCALE, ai.ENDED_LOCALE]) assert.doesNotMatch(ai.dateLabel(d, l), /^\d+\. /);
  assert.match(ai.dateLabel(d, ai.SPACED_LOCALE), /^3\.\u00a02\.\u00a02026, 15:05 \(/);
  assert.match(ai.dateLabel(d, ai.ENDED_LOCALE), /^3\.\u00a02\.\u00a02026\. 15:05 \(/);
  for (const l of 'am ar bn ca el ga gl km ms sa ta th uz'.split(' ')) assert.deepEqual(ai.language(l), ['en', 'en-001'], l);
  for (const l of [...dots, 'nl', 'de', 'tr', 'ru', 'uk', 'fr', 'es', 'it', 'pt', 'el', 'ca', 'ga', 'gl', 'en-GB']) {
    const intl = new Intl.DateTimeFormat(l + '-u-nu-latn-ca-gregory', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    // Without the spaces, the last dot and the word for “year” some of them add.
    assert.equal(ai.dateDigits(d, ai.language(l)[1]), intl.replace(/ /g, '').replace(/(2026).*$/, '$1'), l);
  }
  assert.match(ai.dateLabel(d, ai.DOT_LOCALE), /^03\.02\.2026, 15:05 \(.+\)$/);
  assert.match(ai.dateLabel(d, ai.DASH_LOCALE), /^03-02-2026, 15:05 \(.+\)$/);
  assert.equal(ai.aiDateText(P('auto', 'en', ai.DOT_LOCALE), d), '3 Feb 2026');
  assert.equal((1234567).toLocaleString(ai.DOT_LOCALE), '1,234,567');
  assert.equal(S.schWeekStart(P('auto', 'en', ai.DOT_LOCALE), 'auto'), 1);
  assert.equal(S.schRegionOf(P('auto', 'en', ai.DASH_LOCALE)), '');
});

test('Date format: schedules follow the language too', () => {
  const o = { from: '2026-02-01', to: '2026-02-28', plan: 'forward' }, cal = { days: [], by: new Map() };
  const all = (lang, locale) => [S.schColHead(P('auto', lang, locale), '2026-02-13').replace(/ ?[(（].*/, ''), /axisFormat (.+)/.exec(S.schGanttMd(P('auto', lang, locale), o, cal, [], ''))[1]];
  assert.deepEqual(all('en', 'en'), ['2/13', '%m/%d']);
  assert.deepEqual(all('en', 'en-GB'), ['13/2', '%d/%m']);
  assert.deepEqual(all('en', 'en-001'), ['13/2', '%d/%m']);
  assert.deepEqual(all('en', ai.DOT_LOCALE), ['13.2', '%d.%m']);
  assert.deepEqual(all('en', ai.SPACED_LOCALE), ['13.\u00a02.', '%d. %m.']);
  assert.deepEqual(all('en', ai.ENDED_LOCALE), ['13.\u00a02.', '%d. %m.']);
  assert.deepEqual(all('en', ai.DASH_LOCALE), ['13-2', '%d-%m']);
  assert.deepEqual(all('en', ai.ISO_LOCALE), ['02-13', '%m-%d']);
  assert.deepEqual(all('de', 'de'), ['13.2.', '%d.%m']);
  assert.deepEqual(all('fr', 'fr')[1], '%d/%m');
  assert.deepEqual(all('ja', 'ja'), ['2/13', '%m/%d']);
  assert.deepEqual(all('ko', 'ko')[1], '%m/%d');
});

test('Date format: schedules, and the week and country still follow the language', () => {
  assert.equal(S.schDateText('2026-02-03', P('us')), '02/03/2026');
  assert.equal(S.schDateText('2026-02-03', P('uk')), '03/02/2026');
  assert.equal(S.schDateText('2026-02-03', P('iso')), '2026-02-03');
  assert.equal(S.schDateText('', P('uk')), '');
  assert.equal(S.schColHead(P('auto'), '2026-02-03'), '2/3 (Tue)');
  assert.equal(S.schColHead(P('us'), '2026-02-03'), '2/3 (Tue)');
  assert.equal(S.schColHead(P('uk'), '2026-02-03'), '3/2 (Tue)');
  assert.equal(S.schColHead(P('iso'), '2026-02-03'), '02-03 (Tue)');
  assert.equal(S.schColHead(P('uk', 'ja'), '2026-02-03'), '3/2（火）');
  assert.equal(S.schWeekStart(P('uk'), 'auto'), 0);
  assert.equal(S.schRegionOf(P('uk')), 'US');
  const o = { from: '2026-02-01', to: '2026-02-28', plan: 'forward' }, cal = { days: [], by: new Map() };
  for (const [f, axis] of [['auto', '%m/%d'], ['us', '%m/%d'], ['uk', '%d/%m'], ['dot', '%d.%m'], ['dash', '%d-%m'], ['iso', '%m-%d']]) {
    const md = S.schGanttMd(P(f), o, cal, [], '');
    assert.ok(md.includes('dateFormat YYYY-MM-DD\n  axisFormat ' + axis), md);
  }
});

test('Date format: texts in every language of the interface, each with its example', () => {
  const texts = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/text/aiTextDate.json'), 'utf8'));
  assert.deepEqual(Object.keys(texts).sort(), Object.keys(ai.aiText).sort());
  for (const lang of Object.keys(texts)) {
    for (const k of ai.DATE_FORMATS) assert.match(ai.aiText[lang]['dateFmt_' + k], /\{x\}/, lang + ' ' + k);
    for (const k of ['dateFmt', 'dateFmtDesc']) assert.ok(ai.aiText[lang][k], lang + ' ' + k);
  }
});
