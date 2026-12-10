// Tests for 2.30.1: the kinds of Make a document, reviewed.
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

const p = { lang: 'ja', locale: 'ja', s: { ai: {} }, save() {} };
const NEW = ['email', 'resume', 'job-cover-letter', 'privacy-policy', 'internal-rules', 'daily-report', 'agenda', 'lesson-plan', 'student-essay', 'thesis', 'screenplay', 'character-sheet'];

test('twelve new kinds, each in its group, with a name, a line and a shape of its own', () => {
  const cat = id => ai.AI_DOC_TYPES.find(t => t.id === id).cat;
  assert.deepEqual(NEW.map(cat), ['contact', 'apply', 'apply', 'rules', 'rules', 'record', 'record', 'edu', 'academic', 'academic', 'creative', 'creative']);
  for (const id of NEW) {
    assert.doesNotMatch(ai.aiDocSystem(id, false), /^Write a report: a short summary first/, id);
    for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
      assert.notEqual(ai.aiT({ lang }, 'docKind_' + id), 'docKind_' + id, lang + ' ' + id);
      assert.notEqual(ai.aiT({ lang }, 'docAbout_' + id), 'docAbout_' + id, lang + ' ' + id);
    }
  }
  assert.match(ai.aiDocSystem('resume', false), /履歴書.*職務経歴書.*never invent dates, employers/);
  assert.match(ai.aiDocSystem('privacy-policy', false), /APPI in Japan, the GDPR in the EU.*\[to be confirmed\]/);
  assert.match(ai.aiDocSystem('screenplay', false), /柱, ト書き and 台詞/);
  // The register: polite mail and letters, the rules of a script for a screenplay.
  assert.match(ai.aiDocRegister('email'), /Japanese, write in 敬体.*해요체 \(-아요\/-어요\) to a colleague/);
  assert.match(ai.aiDocRegister('job-cover-letter'), /Japanese, write in 敬体/);
  assert.match(ai.aiDocRegister('resume'), /体言止め.*自己PR/);
  assert.match(ai.aiDocRegister('screenplay'), /stage directions in the plain form/);
  assert.match(ai.aiDocRegister('thesis'), /常体 \(だ・である調\), never 敬体/);
});

test('places and names: general formats, a quotation among the planning documents, groups named by field', () => {
  const kinds = c => ai.AI_DOC_TYPES.filter(t => t.cat === c).map(t => t.id);
  assert.deepEqual(kinds('format'), ['research-report', 'handout', 'slides', 'table', 'survey', 'faq', 'checklist', 'summary']);
  assert.deepEqual(kinds('contact'), ['email', 'business-letter', 'official-document', 'notice', 'speech']);
  assert.ok(kinds('pr').includes('script') && kinds('apply').includes('recommendation'));
  assert.deepEqual(ai.aiDocCatsOf('quotation'), ['engineering', 'plan']);
  assert.deepEqual(ai.aiDocCatsOf('recommendation'), ['apply', 'research']);
  assert.deepEqual(ai.aiDocCatsOf('thesis'), ['academic', 'research']);
  assert.deepEqual(ai.aiDocCatsOf('spec'), ['dev', 'engineering']);
  // A quotation keeps the rules of the specialist documents; a speech and a video script still have no regional form.
  assert.match(ai.aiDocSystem('quotation', false), /never say that it has been approved, certified, signed or submitted/);
  assert.equal(ai.aiFormMode('speech'), 'off');
  assert.equal(ai.aiFormMode('script'), 'off');
  assert.equal(ai.aiFormMode('email'), 'form');
  assert.deepEqual(['script', 'cover-letter', 'opinion', 'research-progress', 'progress'].map(id => ai.aiT(p, 'docKind_' + id)),
    ['動画台本', '投稿用カバーレター', 'ポジションペーパー（見解書）', '研究進捗報告書', '進捗報告']);
  assert.deepEqual(['research', 'engineering', 'medical'].map(c => ai.aiT(p, 'docCat_' + c)), ['研究', '技術・製造', '医療']);
  assert.deepEqual(['research', 'engineering', 'medical'].map(c => ai.aiT({ lang: 'en' }, 'docCat_' + c)), ['Research', 'Engineering and manufacturing', 'Healthcare']);
});

test('the names people search for', () => {
  const first = (q, id) => assert.equal(ai.aiDocSearch(p, q)[0], id, q);
  first('メール', 'email'); first('email', 'email'); first('履歴書', 'resume'); first('CV', 'resume'); first('エントリーシート', 'entry');
  first('NDA', 'contract'); first('PRD', 'requirements'); first('Design Doc', 'adr'); first('取締役会議事録', 'minutes');
  first('決裁書', 'approval'); first('Changelog', 'release-notes'); first('先行研究', 'review-article');
  first('卒論', 'thesis'); first('就業規則', 'internal-rules'); first('日報', 'daily-report'); first('議題', 'agenda'); first('シラバス', 'lesson-plan');
  first('請求書', 'quotation'); first('お詫び状', 'business-letter'); first('意見書', 'opinion'); first('台本', 'script'); first('戯曲', 'screenplay');
  assert.deepEqual(ai.aiDocSearch(p, 'カバーレター'), ['cover-letter', 'job-cover-letter']);
  // A pinned English disclosure is dropped when the settings load.
  const S = { docPinned: ['english-disclosure', 'email'], docRecent: ['english-disclosure'] };
  ai.aiMigrate(S);
  assert.deepEqual(S.docPinned, ['email']);
  assert.deepEqual(S.docRecent, []);
});
