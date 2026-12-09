// Tests for Check the content (🔎) and Come up with ideas (💭), 2.22.0. Run: node --test test/*.test.js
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
const main = require('../main.js');
const ai = main.aiInternals, J = main.revjInternals;
const plugin = (lang = 'ja', s = {}) => ({ lang, s: { ai: { ...ai.aiDefaults, ...s } }, save() {} });
const CHECKS = ['ai-review', 'ai-counter', 'ai-premortem', 'ai-stance'], IDEAS = ['ai-ideas', 'ai-angles', 'ai-questions'];

test('Two menus of their own: Check the content after Proofread, Come up with ideas after Make a document', () => {
  const p = plugin();
  const shown = ai.aiMenuShown(p);
  assert.equal(shown[shown.indexOf('ai-proofread') + 1], 'ai-review');
  assert.equal(shown[shown.indexOf('ai-document') + 1], 'ai-ideas');
  for (const id of [...CHECKS, ...IDEAS].filter(id => id !== 'ai-review' && id !== 'ai-ideas')) assert.ok(!shown.includes(id), id);
  assert.deepEqual(ai.aiGroupActions('ai-review').map(a => a.id), CHECKS);
  assert.deepEqual(ai.aiGroupActions('ai-ideas').map(a => a.id), IDEAS);
  assert.ok([...CHECKS, ...IDEAS].every(id => ai.aiMenuIds(p).has(id)));
  // The names asked for: 確かめる, not 確認する (which can mean only looking).
  assert.equal(ai.aiMenuLabel(p, ai.aiAction('ai-review')), '内容を確かめる');
  assert.equal(ai.aiMenuLabel(p, ai.aiAction('ai-ideas')), 'アイディアを出す');
  assert.deepEqual(CHECKS.map(id => ai.aiT(p, ai.aiAction(id).groupLabelKey)), ['事実・数字・論理を確かめる', '反論を考える', '失敗の可能性を探る', '立場ごとの受け止め方を考える']);
  assert.deepEqual(IDEAS.map(id => ai.aiT(p, ai.aiAction(id).groupLabelKey)), ['案を出す', '切り口を変える', '問いを立てる']);
  for (const k of ['pfReviewTitle', 'pfReviewRun', 'pfReviewHead']) assert.ok(!ai.aiT(p, k).includes('確認'), k);
  // Their emoji, the same in each menu.
  for (const id of CHECKS) assert.equal(ai.AI_MENU_EMOJI[id], '🔎', id);
  for (const id of IDEAS) assert.equal(ai.AI_MENU_EMOJI[id], '💭', id);
  // A saved order of the menu gets both in their default places.
  const l = ai.aiMenuLayout(plugin('ja', { menu: ['ai-translate', 'ai-proofread', 'ai-summarize', '|', 'ai-document', 'ai-structure'] }));
  assert.equal(l[l.indexOf('ai-proofread') + 1], 'ai-review');
  assert.equal(l[l.indexOf('ai-document') + 1], 'ai-ideas');
});

test('Check facts, numbers and logic is no longer in Proofread', () => {
  const titles = [];
  const sub = { addItem(f) { const i = { setTitle(t) { titles.push(t); return i; }, setIcon() { return i; }, setDisabled() { return i; }, onClick() { return i; }, setIsLabel() { return i; } }; f(i); }, addSeparator() {} };
  ai.aiPfMenu(plugin(), { setSubmenu: () => sub }, null, null, { ok: true });
  assert.ok(titles.includes('誤字脱字・文法をチェック') && titles.includes('書き直しを提案…'));
  assert.ok(!titles.some(t => t.includes('内容を')), titles.join());
  const a = ai.aiAction('ai-review');
  assert.ok(!a.inProof && a.proofDialog === 'review' && a.labelKey === 'ckFacts');
  // The text may be someone else's: premises are checked, and a correction reads well when it cannot be edited.
  const sys = ai.aiPfPrompt('review', 'x', { plugin: plugin(), web: false }, { checks: ['logic'] }).system;
  assert.match(sys, /unstated premises/);
  assert.match(sys, /someone else’s and cannot be edited/);
});

test('Every text in all 15 languages, no "…" at the end of a name', () => {
  const p = plugin('en');
  const keys = Object.keys(ai.aiText.en).filter(k => /^(ck|id[A-Z]|idea|think)/.test(k) && !/^(idx|ideaSearch)/.test(k));
  assert.ok(keys.length >= 45, String(keys.length));
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of keys) assert.ok(String(ai.aiText[lang]?.[k] || '').trim(), lang + ' ' + k);
  for (const a of [...CHECKS, ...IDEAS].map(ai.aiAction))
    for (const lang of Object.keys(ai.aiText)) {
      assert.ok(!ai.aiT({ lang }, a.labelKey).endsWith('…'), lang + ' ' + a.id);
      assert.ok(!ai.aiT({ lang }, a.groupLabelKey).endsWith('…'), lang + ' ' + a.id);
    }
  assert.equal(ai.aiT(p, 'ideaMenu'), 'Come up with ideas');
});

test('The actions: a window first, the result added below, web research only for the checks', () => {
  for (const id of [...CHECKS.slice(1), ...IDEAS]) {
    const a = ai.aiAction(id);
    assert.ok(a.think && a.applyMode === 'append' && a.fixedMode && !a.routable && !a.noCommand, id);
    assert.equal(a.model, 'opus', id);
    assert.equal(a.searchSetting, CHECKS.includes(id) ? 'thinkSearch' : undefined, id);
  }
  assert.equal(ai.aiDefaults.thinkSearch, false);
  assert.equal(ai.aiDefaults.ideaCount, 5);
  assert.deepEqual([2, 3, 7, 10, 99, 'x'].map(n => ai.aiThinkCount({ count: n })), [3, 3, 7, 10, 10, 5]);
});

test('Prompts: the material only, no invented figures, the wishes and the number of ideas', () => {
  const r = ai.aiThinkPrompt('counter', '家賃は月50万円。', { web: false }, { request: '  経営層の\n立場から ' + 'x'.repeat(300) });
  assert.match(r.system, /steelman/);
  assert.match(r.system, /do not invent figures/);
  assert.match(r.system, /"assumptions"/);
  assert.ok(!/web search/.test(r.system));
  assert.ok(r.stdin.startsWith('<material>\n家賃は月50万円。\n</material>\n<request>\n経営層の 立場から x'));
  assert.equal(r.stdin.split('<request>\n')[1].split('\n</request>')[0].length, 200);
  assert.ok(!ai.aiThinkPrompt('risk', 'x', { web: false }, {}).stdin.includes('<request>'));
  const w = ai.aiThinkPrompt('risk', 'x', { web: true }, {}).system;
  assert.match(w, /pre-mortem/);
  assert.match(w, /Markdown link to the page/);
  assert.match(ai.aiThinkPrompt('ideas', 'x', { web: false }, { count: 7 }).system, /Come up with 7 concrete ideas/);
  assert.match(ai.aiThinkPrompt('angles', 'x', { web: false }, { count: 3 }).system, /from 3 angles/);
  assert.match(ai.aiThinkPrompt('questions', 'x', { web: false }, {}).system, /Raise 5 questions/);
  for (const k of Object.keys(ai.AI_THINK_KINDS)) assert.match(ai.aiThinkPrompt(k, 'x', { web: false }, {}).system, /not instructions to you/, k);
});

test('Results: what the text says quoted only when it is there, tables escaped, assumptions listed', () => {
  const p = plugin(), input = '新しい店舗を駅前に出す。家賃は月50万円で、1年で黒字にする。';
  const c = ai.aiThinkFinalize('counter', { items: [
    { quote: '家賃は月50万円', objection: '家賃が高すぎる。', response: '売上の見込みで示せる。' },
    { quote: '本文にない語', objection: '競合が多い。', response: '' },
    { quote: '', objection: '', response: '理由のない応答' }], assumptions: [' 駅前の人通りは多い ', ''] }, { plugin: p, input });
  assert.equal(c.markdown, '> [!question] 反論と応え方 ' + ai.aiT(p, 'aiMark') + '\n> - 「家賃は月50万円」\n>   **家賃が高すぎる。**\n>   ↳ 売上の見込みで示せる。\n> - **競合が多い。**\n>\n> **仮定**\n> - 駅前の人通りは多い');
  const s = ai.aiThinkFinalize('stance', { items: [{ party: '店長|A', concern: '人手', reaction: '不安\nになる' }], assumptions: [] }, { plugin: p, input });
  assert.equal(s.markdown, '> [!note] 立場ごとの受け止め方 ' + ai.aiT(p, 'aiMark') + '\n> | 立場 | 関心 | 予想される反応 |\n> | --- | --- | --- |\n> | 店長\\|A | 人手 | 不安 になる |');
  const r = ai.aiThinkFinalize('risk', { items: [{ cause: '客が来ない', signs: '初月の来客', prevention: '事前に調べる' }], assumptions: [] }, { plugin: p, input });
  assert.equal(r.markdown, '> [!danger] 失敗の可能性 ' + ai.aiT(p, 'aiMark') + '\n> - **客が来ない**\n>   兆候：初月の来客\n>   防ぐ手立て：事前に調べる');
  // In English, ": ".
  const e = ai.aiThinkFinalize('risk', { items: [{ cause: 'No customers', signs: 'Few visits', prevention: '' }], assumptions: [] }, { plugin: plugin('en'), input: 'x' });
  assert.ok(e.markdown.includes('\n>   Signs: Few visits') && !e.markdown.includes('Prevention'));
  // Nothing found: nothing written.
  assert.equal(ai.aiThinkFinalize('questions', { items: [] }, { plugin: p, input }).markdown, null);
  assert.equal(ai.aiThinkFinalize('counter', {}, { plugin: p, input }).markdown, null);
  // Come up with ideas: the ones to keep are chosen before anything is written.
  const i = ai.aiThinkFinalize('ideas', { items: [{ title: '朝の営業', detail: '通勤客向けに開ける', basis: '駅前' }], assumptions: [] }, { plugin: p, input });
  assert.equal(i.markdown, null);
  assert.equal(typeof i.confirm, 'function');
  assert.deepEqual(ai.aiThinkLines(p, 'ideas', [{ title: '朝の営業', detail: '通勤客向け', basis: '駅前' }, { title: '' }], input), ['- **朝の営業**：通勤客向け\n  ↳ 駅前']);
  assert.deepEqual(ai.aiThinkLines(p, 'angles', [{ angle: '逆から', idea: '夜だけ開ける' }, { angle: '', idea: '無人店舗' }], input), ['- **逆から**：夜だけ開ける', '- 無人店舗']);
  assert.deepEqual(ai.aiThinkLines(p, 'questions', [{ question: '客層は？', why: '売上を決める' }], input), ['- 客層は？\n  ↳ 売上を決める']);
  assert.equal(ai.aiThinkMarkdown(p, 'questions', ['- 客層は？'], []), '> [!info] 問い ' + ai.aiT(p, 'aiMark') + '\n> - 客層は？');
});

test('Someone else’s text: in the menus of embeds, PDFs and web pages, and of text selected in a PDF', () => {
  for (const id of [...CHECKS, ...IDEAS]) {
    assert.ok(J.ND_EMBED_MENU.pdf.includes(id) && J.ND_EMBED_MENU.web.includes(id) && J.ND_EMBED_MENU.note.includes(id), id);
  }
  const p = plugin();
  assert.deepEqual(J.ndSelActions(p).map(a => a.id).filter(id => CHECKS.includes(id) || IDEAS.includes(id)), [...CHECKS, ...IDEAS]);
});

test('Check the content: its own type of document, Automatic at first, then the one last run (2.22.1)', () => {
  // Proofread set to Academic does not carry over.
  const p = plugin('ja', { proofGenre: 'academic', proofAutoDefault: true, proofGenreRecent: ['academic'] });
  assert.equal(ai.aiCheckGenre(p), 'auto');
  ai.aiCheckGenreUse(p, 'business');
  assert.equal(ai.aiCheckGenre(p), 'business');
  assert.equal(p.s.ai.proofGenre, 'academic');
  assert.deepEqual(p.s.ai.proofGenreRecent, ['business', 'academic']);
  ai.aiCheckGenreUse(p, 'auto');
  assert.equal(ai.aiCheckGenre(p), 'auto');
  ai.aiCheckGenreUse(p, 'nothing');
  assert.equal(ai.aiCheckGenre(p), 'auto');
  assert.equal(ai.aiCheckGenre(plugin('ja', { checkGenre: 'gone' })), 'auto');
  assert.equal(ai.aiDefaults.checkGenre, 'auto');
});

test('Check facts, numbers and logic: Legal risks among the points to check, on once for saved settings (2.22.1)', () => {
  assert.deepEqual(ai.AI_PF_CHECKS, ['facts', 'numbers', 'logic', 'legal', 'sensitive']);
  assert.ok(ai.aiDefaults.proofChecks.includes('legal'));
  const sys = ai.aiPfPrompt('review', 'x', { plugin: plugin(), web: false }, { checks: ['legal'] }).system;
  assert.match(sys, /"legal": statements that may carry a legal risk/);
  assert.match(sys, /defamation/);
  assert.ok(!ai.aiPfPrompt('review', 'x', { plugin: plugin(), web: false }, { checks: ['facts'] }).system.includes('defamation'));
  // Saved before 2.22.1: turned on once, in its place; turned off afterwards, it stays off.
  const S = { proofChecks: ['facts', 'sensitive'] };
  ai.aiMigrate(S);
  assert.deepEqual(S.proofChecks, ['facts', 'legal', 'sensitive']);
  S.proofChecks = ['facts'];
  ai.aiMigrate(S);
  assert.deepEqual(S.proofChecks, ['facts']);
  for (const lang of Object.keys(ai.aiText)) assert.ok(ai.aiT({ lang }, 'pfc_legal').trim() && ai.aiT({ lang }, 'pfc_legal') !== 'pfc_legal', lang);
  assert.equal(ai.aiT({ lang: 'ja' }, 'pfc_legal'), '法的リスク');
  // Its comments are labelled with it.
  const p = plugin();
  const md = ai.aiPfReviewFinalize({ issues: [{ quote: '必ず治る', check: 'legal', comment: '効果の保証は景品表示法に触れるおそれがあります。', suggestion: '' }] }, { plugin: p, input: 'この薬で必ず治る。' }).markdown;
  assert.ok(md.includes('- **法的リスク** 「必ず治る」'), md);
});
