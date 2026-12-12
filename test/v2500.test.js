// Tests for 2.50.0: Make a document… has a TTRPG scenario and a journal (体験記) among the creative kinds.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const Plugin = require('../main.js');
const ai = Plugin.aiInternals;

const p = { lang: 'ja', locale: 'ja', s: { ai: {} }, save() {} };
const LANGS = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];

test('a TTRPG scenario: a creative kind after the screenplay, named and described in every language', () => {
  const creative = ai.AI_DOC_TYPES.filter(t => t.cat === 'creative').map(t => t.id);
  assert.deepEqual(creative, ['plot', 'character-sheet', 'synopsis', 'treatment', 'screenplay', 'ttrpg-scenario', 'essay', 'journal', 'novel']);
  for (const lang of LANGS) {
    assert.notEqual(ai.aiT({ lang }, 'docKind_ttrpg-scenario'), 'docKind_ttrpg-scenario', lang);
    assert.notEqual(ai.aiT({ lang }, 'docAbout_ttrpg-scenario'), 'docAbout_ttrpg-scenario', lang);
  }
  assert.equal(ai.aiT({ lang: 'ja' }, 'docKind_ttrpg-scenario'), 'TTRPGシナリオ');
});

test('its shape: for the game master, read-aloud text, clues, checks in the terms of the system, nothing copied', () => {
  const sys = ai.aiDocSystem('ttrpg-scenario', false);
  assert.doesNotMatch(sys, /^Write a report: a short summary first/);
  assert.match(sys, /^Write a scenario \(an adventure\) for a tabletop role-playing game, written for the game master/);
  assert.match(sys, /system-neutral/);
  assert.match(sys, /> blockquote/);
  assert.match(sys, /clue chart/);
  assert.match(sys, /導入, 描写, 判定 and エンディング/);
  assert.match(sys, /never copy text, maps or statistics from a published rulebook or adventure/);
  // The plain written register, as a story's reference notes; characters' lines keep their own style.
  assert.match(ai.aiDocRegister('ttrpg-scenario'), /常体 \(だ・である調\), never 敬体.*Speech quoted from people or characters keeps its own style/);
});

test('found by its names: TTRPG, TRPG, クトゥルフ, D&D, 模组, and the creative group', () => {
  for (const q of ['TTRPG', 'TRPG', 'TRPGシナリオ', 'クトゥルフ', 'D&D', 'Call of Cthulhu', '跑团', 'ワンショット']) assert.equal(ai.aiDocSearch(p, q)[0], 'ttrpg-scenario', q);
  assert.ok(ai.aiDocSearch(p, '創作').includes('ttrpg-scenario'));
  assert.ok(ai.aiDocSearch({ ...p, lang: 'en', locale: 'en' }, 'adventure').includes('ttrpg-scenario'));
});

test('a journal (体験記): a creative kind after the personal essay, named and described in every language', () => {
  for (const lang of LANGS) {
    assert.notEqual(ai.aiT({ lang }, 'docKind_journal'), 'docKind_journal', lang);
    assert.notEqual(ai.aiT({ lang }, 'docAbout_journal'), 'docAbout_journal', lang);
  }
  assert.equal(ai.aiT({ lang: 'ja' }, 'docKind_journal'), '体験記');
  const sys = ai.aiDocSystem('journal', false);
  assert.match(sys, /^Write a journal, that is a first-person account of an experience the writer had/);
  assert.match(sys, /in time order under ## headings by stage/);
  assert.match(sys, /never invent events, people, places, dates or numbers/);
  // Not the personal essay's shape.
  assert.notEqual(sys, ai.aiDocSystem('essay', false));
  for (const q of ['体験記', '闘病記', '合格体験記', '旅行記', 'journal', 'Travelogue']) assert.equal(ai.aiDocSearch(p, q)[0], 'journal', q);
  assert.equal(ai.aiDocSearch({ ...p, lang: 'ko', locale: 'ko' }, '체험기')[0], 'journal');
});
