// Tests for 2.46.0: Settings search.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

const ja = ai.ndMakeT('ja'), dict = ai.ndSearchDict({ lang: 'ja' });
// A row as the search reads it: what it shows, with the same strings in English.
const hay = (...lines) => ai.ndFold(lines.flatMap(x => [x, dict.get(x) || '']).join('\n'));
const hits = (q, h) => { const t = ai.ndSearchTokens(q); return ai.ndSearchMatch(t, h) === t.length; };

test('2.46.0: text is folded: width, case, kana, spaces and punctuation do not count', () => {
  assert.equal(ai.ndFold('ＡＰＩ キー'), 'apiきー');
  assert.equal(ai.ndFold('ﾉｰﾄ'), 'のーと');
  assert.equal(ai.ndFold('Open-Router, API!'), 'openrouterapi');
});

test('2.46.0: the words of a query: words that say nothing, particles and mixed scripts', () => {
  assert.deepEqual(ai.ndSearchTokens('APIキーの設定'), ['api', 'きー']);
  assert.deepEqual(ai.ndSearchTokens('codexのログイン'), ['codex', 'ろぐいん']);
  assert.deepEqual(ai.ndSearchTokens('  マイク  '), ['まいく']);
  assert.deepEqual(ai.ndSearchTokens('設定'), ['設定'], 'only a word that says nothing: it is kept');
});

test('2.46.0: a loose match: misspelled, longer than the setting, by a synonym, in English', () => {
  const key = hay(ja('key')), mic = hay(ja('mic')), accent = hay(ja('accent'), ja('accentDesc')), codex = hay(ja('codexAuth'));
  assert.ok(hits('apiキー', key) && hits('APIきー', key) && hits('api key', key));
  assert.ok(hits('openroutr', key), 'a letter left out');
  assert.ok(hits('鍵', key), 'a synonym');
  assert.ok(hits('マイク', mic) && hits('声', mic));
  assert.ok(hits('色', accent) && hits('アクセントカラー', accent) && hits('accent colour', accent));
  assert.ok(hits('codexのログイン', codex) && hits('認証', codex));
  assert.ok(!hits('マイク', accent) && !hits('色', key) && !hits('色', mic), 'not loose to the point of matching anything');
});

test('2.46.0: synonyms only as they are written; pairs of letters only for scripts written without spaces', () => {
  assert.equal(ai.ndSearchHit('color', ai.ndFold('the colour of the accent')), 0.8);
  assert.equal(ai.ndSearchHit('layout', ai.ndFold('play ground outer')), 0);
  assert.ok(ai.ndSearchHit('あくせんとからー', ai.ndFold('Obsidianのアクセント色')) > 0);
  assert.ok(ai.ndSearchAlts('鍵').includes('key'));
  assert.equal(ai.ndSearchMatch(['色'], ai.ndFold('Choose the accent color')), 1, 'by its synonym color');
  assert.equal(ai.ndSearchMatch(['色'], ai.ndFold('access the folder')), 0);
});

test('2.46.0: the strings of the chat are the same as before, in each language', () => {
  for (const lang of ['en', 'ja', 'de', 'zh-CN']) {
    const t = ai.ndMakeT(lang);
    assert.ok(t('history') && t('history') !== 'history', lang);
  }
  assert.equal(ai.ndMakeT('ja')('history'), '現在のノートに書く');
  assert.ok(dict.get('現在のノートに書く').includes('Write to current note'));
  assert.ok(ai.ndSearchDict({ lang: 'en' }).get('Write to current note').includes('現在のノートに書く'), 'Japanese in the other languages');
});

test('2.46.0: the box at the top of the settings, the rows filtered after each display, emptied when they close', () => {
  assert.match(SRC, /h\.empty\(\);\n\s*\/\/ 2\.46\.0: a search over the settings shown[^\n]*\n\s*ndSettingsSearch\(this,h\);/);
  assert.match(SRC, /ndMediaSettingsUI\(this,h\);\n\s*ndSettingsFilter\(this\);/);
  assert.match(SRC, /hide\(\)\{super\.hide\?\.\(\);this\.searchWatch\?\.disconnect\(\);this\.searchWatch=null;this\.searchQuery='';\}/);
  for (const lang of Object.keys(ai.aiText)) for (const k of ['setSearch', 'setSearchCount', 'setSearchNone', 'setSearchClosest'])
    assert.ok(ai.aiText[lang][k], lang + ' ' + k);
  assert.match(ai.aiText.ja.setSearchCount, /\{n\}/);
});
