// Tests for 2.49.2: AI actions on many notes, unless they are half the vault or more.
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
const notes = n => Array.from({ length: n }, (_, i) => ({ path: 'n' + i + '.md' }));
const vault = n => ({ app: { vault: { getMarkdownFiles: () => notes(n) } } });

test('2.49.2: every note runs, unless they are more than 100 and half the vault or more', () => {
  let r = ai.fdLimit(vault(1000), notes(499));
  assert.equal(r.notes.length, 499); assert.equal(r.over, 0); assert.equal(r.vault, 1000);
  r = ai.fdLimit(vault(1000), notes(500));
  assert.equal(r.notes.length, 0); assert.equal(r.over, 500); assert.equal(r.total, 500);
  // Up to 100 notes always run, as before, even in a small vault.
  assert.equal(ai.fdLimit(vault(10), notes(10)).notes.length, 10);
  assert.equal(ai.fdLimit(vault(150), notes(100)).notes.length, 100);
  assert.equal(ai.fdLimit(vault(150), notes(101)).notes.length, 0);
  // The vault has at least the notes chosen.
  assert.equal(ai.fdLimit({ app: {} }, notes(130)).vault, 130);
});

test('2.49.2: the beginning of each note sent in one request gets shorter with more notes', () => {
  assert.equal(ai.fdHeadFor(10), 400);
  assert.equal(ai.fdHeadFor(100), 400);
  assert.equal(ai.fdHeadFor(400), 100);
  assert.equal(ai.fdHeadFor(5000), 40);
  assert.match(SRC, /const items=\[\],head=fdHeadFor\(notes\.length\);/);
  assert.match(SRC, /const head=Math\.min\(notes\.length>60\?Math\.round\(FD_HEAD\/2\):FD_HEAD,fdHeadFor\(notes\.length\)\),items=\[\];/);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    assert.match(ai.aiT({ lang }, 'fdOver', { n: 600, all: 1000, max: 100 }), /600[\s\S]*1000[\s\S]*100/, lang);
});
