// Tests for 2.53.0: Make a document… no longer has the thesis, the student essay or animal experiments; a paper keeps to
// the data of the material.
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
const LANGS = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];
const p = { lang: 'ja', locale: 'ja', s: { ai: {} }, save() {} };

test('the thesis, the student essay and the animal protocol are gone', () => {
  const ids = ai.AI_DOC_TYPES.map(t => t.id);
  for (const id of ['thesis', 'student-essay', 'animal-protocol']) {
    assert.ok(!ids.includes(id), id);
    assert.ok(!ai.AI_DOC_KINDS.includes(id), id);
  }
  assert.equal(ai.AI_DOC_KINDS.length, 160);
  for (const q of ['卒論', '修士論文', '小論文', '期末レポート', '動物実験計画書', 'Animal Protocol'])
    assert.ok(!['thesis', 'student-essay', 'animal-protocol'].includes(ai.aiDocSearch(p, q)[0]), q);
});

test('the rDNA protocol: recombinant DNA only, named in every language without animals', () => {
  assert.deepEqual(ai.aiDocCatsOf('rdna-protocol'), ['research']);
  const sys = ai.aiDocSystem('rdna-protocol', false);
  assert.match(sys, /recombinant DNA experiments.*containment level/);
  assert.match(sys, /write no plan for experiments on animals/);
  assert.doesNotMatch(sys, /species, strain and number of animals|3Rs|humane endpoints/);
  assert.match(sys, /never invent them/);
  for (const lang of LANGS) {
    const name = ai.aiT({ lang }, 'docKind_rdna-protocol'), about = ai.aiT({ lang }, 'docAbout_rdna-protocol');
    assert.notEqual(name, 'docKind_rdna-protocol', lang);
    assert.notEqual(about, 'docAbout_rdna-protocol', lang);
    assert.doesNotMatch(name + about, /動物|animal|Tier|животн|тварин|hewan|hayvan|동물|动物|động vật/i, lang);
  }
  assert.equal(ai.aiT(p, 'docKind_rdna-protocol'), '遺伝子組換え実験計画書');
  assert.equal(ai.aiDocSearch(p, '遺伝子組換え実験計画書')[0], 'rdna-protocol');
});

test('a paper takes its data and results only from the material', () => {
  assert.match(ai.aiDocSystem('paper', false), /Write data, measurements, results.*never invent them, and leave a blank/);
  assert.doesNotMatch(ai.aiDocSystem('book-review', false), /never invent them, and leave a blank/);
});

test('saved settings: the animal protocol becomes the rDNA protocol, the removed kinds are dropped', () => {
  const S = { docPinned: ['animal-protocol', 'thesis', 'email'], docRecent: ['student-essay', 'animal-protocol', 'paper'], docKind: 'animal-protocol' };
  ai.aiMigrate(S);
  assert.deepEqual(S.docPinned, ['rdna-protocol', 'email']);
  assert.deepEqual(S.docRecent, ['rdna-protocol', 'paper']);
  assert.equal(S.docKind, 'rdna-protocol');
  const T = { docKind: 'thesis' };
  ai.aiMigrate(T);
  assert.equal(T.docKind, undefined);
});
