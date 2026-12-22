// Tests for the checks of Make a document… and Collect the latest… (specification rev. F, 6.3 and 12.3):
// matching a sentence against its source page, reading publication dates, normalizing URLs and telling the same story.
// Pages are saved HTML in this file; nothing goes to the network. Run: node --test test/web.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, requestUrl: async () => ({ status: 404 }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, ...rest) { return request === 'obsidian' ? obsidian : load.call(this, request, ...rest); };
const ai = require('../main.js').aiInternals;

const page = (body, lang = 'en', head = '') => `<!doctype html><html lang="${lang}"><head><title>T</title>${head}<script>var x=123456;</script></head><body>${body}</body></html>`;
const idx = html => ai.aiPageIndex(ai.aiHtmlText(html));

test('Numbers: decimal marks, group separators, full-width digits', () => {
  assert.equal(ai.aiDecimalMark('de-DE'), ',');
  assert.equal(ai.aiDecimalMark('es-MX'), '.');
  assert.equal(ai.aiDecimalMark('ja'), '.');
  assert.equal(ai.aiDecimalMark(''), '');
  assert.equal(ai.aiReadNumber('1,234,567.50', '.'), '1234567.5');
  assert.equal(ai.aiReadNumber('1.234.567,50', ','), '1234567.5');
  assert.equal(ai.aiReadNumber('1,23', '.'), null);
  const forms = ai.aiNumberForms('売上は１２，３４５円、利益率は３．５％', '.').map(s => [...s]);
  assert.deepEqual(forms, [['12345'], ['3.5']]);
  // Unknown mark: both readings.
  assert.deepEqual([...ai.aiNumberForms('1,234', '')[0]].sort(), ['1.234', '1234']);
});

test('Numbers: 万, 億 and million read as values', () => {
  const f = ai.aiNumberForms('人口は1億2000万人', '.');
  assert.ok(f.every(s => s.has('120000000')));
  assert.ok(ai.aiNumberForms('2.5 million users', '.')[0].has('2500000'));
  assert.ok(ai.aiNumberForms('3万人', '.')[0].has('30000'));
});

test('Matching a sentence: numbers and names, with spelling variants', () => {
  const en = idx(page('<p>Revenue rose to $12,345 million, up 3.5%, Apple said in Cupertino.</p>'));
  assert.equal(ai.aiMatchSentence('Apple reported revenue of 12345 million dollars (+3.5 %).', en).ok, true);
  const miss = ai.aiMatchSentence('Apple reported revenue of 12,346 million dollars.', en);
  assert.equal(miss.ok, false); assert.deepEqual(miss.missing, ['12346']);
  assert.equal(ai.aiMatchSentence('Growth at Samsung reached 3.5%.', en).ok, false);
  // A French page writes 3,5 and 12 345 (narrow no-break space).
  const fr = idx(page('<p>La croissance atteint 3,5&nbsp;% et 12&#8239;345 emplois.</p>', 'fr'));
  assert.equal(ai.aiMatchSentence('Growth reached 3.5% and 12,345 jobs.', fr).ok, true);
  // Japanese: full-width digits, katakana names.
  const ja = idx(page('<p>トヨタの販売台数は１，０３０万台でした。</p>', 'ja'));
  assert.equal(ai.aiMatchSentence('トヨタの販売台数は1030万台だった。', ja).ok, true);
  assert.equal(ai.aiMatchSentence('ホンダの販売台数は1030万台だった。', ja).ok, false);
  // Scripts are not page text.
  assert.equal(ai.aiMatchSentence('The value was 123456.', idx(page('<p>Nothing here.</p>'))).ok, false);
});

test('Publication dates: metadata, JSON-LD, <time>, none', () => {
  const now = Date.parse('2026-12-05T12:00:00Z');
  const meta = page('', 'en', '<meta property="article:published_time" content="2026-12-01T09:30:00+09:00">');
  assert.equal(ai.aiPublished(meta, now).toISOString(), '2026-12-01T00:30:00.000Z');
  const ld = page('', 'en', '<script type="application/ld+json">{"@graph":[{"@type":"NewsArticle","datePublished":"2026-11-30"}]}</script>');
  assert.equal(ai.aiPublished(ld, now).toISOString().slice(0, 10), '2026-11-30');
  const video = page('', 'en', '<meta itemprop="uploadDate" content="2026-12-03T10:00:00-08:00">');
  assert.equal(ai.aiPublished(video, now).toISOString(), '2026-12-03T18:00:00.000Z');
  assert.equal(ai.aiPublished(page('<time pubdate datetime="2026-12-02">2 Dec</time><time datetime="2020-01-01">old</time>'), now).toISOString().slice(0, 10), '2026-12-02');
  // Several days in <time> and nothing marked: not known.
  assert.equal(ai.aiPublished(page('<time datetime="2026-12-02">a</time><time datetime="2026-11-02">b</time>'), now), null);
  assert.equal(ai.aiPublished(page('<p>no date</p>'), now), null);
  // A date in the future is not a publication date.
  assert.equal(ai.aiPublished(page('', 'en', '<meta name="date" content="2027-06-01">'), now), null);
  // The period: 7 days.
  const since = now - 7 * 86400000;
  assert.equal(ai.aiInPeriod(new Date('2026-12-01'), since, now), true);
  assert.equal(ai.aiInPeriod(new Date('2026-11-20'), since, now), false);
  assert.equal(ai.aiInPeriod(null, since, now), false);
});

test('URLs: tracking parameters, www, YouTube forms', () => {
  assert.equal(ai.aiNormUrl('https://www.example.com/news/1/?utm_source=x&b=2&a=1#top'), 'example.com/news/1?a=1&b=2');
  assert.equal(ai.aiNormUrl('http://example.com/news/1?fbclid=abc'), ai.aiNormUrl('https://m.example.com/news/1/'));
  assert.equal(ai.aiNormUrl('https://youtu.be/dQw4w9WgXcQ?si=abc'), ai.aiNormUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&feature=share'));
  assert.equal(ai.aiNormUrl('ftp://example.com/x'), '');
});

test('The same story: nearly the same titles, grouped once', () => {
  assert.equal(ai.aiSameStory('Apple unveils new iPhone 18 with longer battery - The Verge', 'Apple unveils new iPhone 18 with longer battery | Reuters'), true);
  assert.equal(ai.aiSameStory('Apple unveils new iPhone 18', 'Samsung unveils new Galaxy S27'), false);
  const d = new Date();
  const g = ai.aiStoryGroups([
    { url: 'https://a.com/1?utm_source=x', title: 'Big storm hits Kyoto overnight', outlet: 'A', published: d },
    { url: 'https://a.com/1', title: 'Big storm hits Kyoto overnight', outlet: 'A', published: d },
    { url: 'https://b.com/2', title: 'Big storm hits Kyoto overnight – B News', outlet: 'B', published: d },
    { url: 'https://c.com/3', title: 'Election results announced', outlet: 'C', published: d },
  ]);
  assert.equal(g.length, 2);
  assert.deepEqual(g[0].also.map(x => x.outlet), ['B']);
});

test('Make a document: the prompt, web research on and off', () => {
  assert.match(ai.aiDocSystem('report', true), /web search/);
  assert.match(ai.aiDocSystem('slides', true), /---/);
  assert.match(ai.aiDocSystem('faq', false), /add nothing that is not in it/);
  assert.doesNotMatch(ai.aiDocSystem('faq', false), /web search/);
  // Every kind has a shape; the register of Japanese and Korean follows the kind (2.6.7), with or without web research.
  assert.equal(ai.AI_DOC_KINDS.length, 162);
  assert.equal(new Set(ai.AI_DOC_KINDS).size, 162);
  for (const kind of ai.AI_DOC_KINDS) for (const web of [false, true]) {
    const sys = ai.aiDocSystem(kind, web);
    assert.match(sys, /^Write \S/, kind);
    assert.match(sys, /Register, even where the material uses another/, kind);
  }
  const reg = k => ai.aiDocRegister(k);
  // No note in the table: the plain written form.
  for (const k of ['business-plan', 'spec', 'contract', 'terms', 'paper', 'summary', 'novel', 'handout', 'essay', 'encyclopedia'])
    assert.match(reg(k), /in Japanese, write in 常体 \(だ・である調\), never 敬体.*in Korean, write in 해라체 .*never 합쇼체 or 해요체/, k);
  assert.doesNotMatch(reg('contract'), /judge it from the material/);
  assert.match(reg('manual'), /judge it from the material/);
  assert.match(reg('minutes'), /体言止め.*개조식.*-함 and -임/);
  assert.match(reg('report'), /常体 .* as a rule, but 敬体 .*client or a superior.*개조식/);
  assert.match(reg('manual'), /敬体 .*for users.*합쇼체 .*printed instruction manual.*해요체 .*app or on the web/);
  for (const k of ['business-letter', 'notice', 'faq', 'speech']) assert.match(reg(k), /Japanese, write in 敬体 \(です・ます調\);.*합쇼체.*해요체/, k);
  // Polite Korean: 합쇼체 for formal, official and general readers, 해요체 for friendly, digital and individual ones.
  for (const k of ['manual', 'business-letter', 'notice', 'faq', 'speech', 'script'])
    assert.match(reg(k), /baseline is 합쇼체 .*formal and official writing and for a general, unspecified readership, and 해요체 .*friendly tone, for digital media, and for a reader addressed in person/, k);
  for (const k of ['contract', 'minutes', 'report', 'press-release', 'novel']) assert.doesNotMatch(reg(k), /baseline is 합쇼체/, k);
  assert.match(reg('press-release'), /Japanese, write in 敬体 \(です・ます調\); if it is in Korean, write in 해라체/);
  assert.match(reg('script'), /stage directions in the plain form in the present tense.*dialogue in the style that fits each character.*explanatory narration in the polite form.*합쇼체 .*corporate and public promotional videos.*해요체 .*ads and social media.*story or a documentary may use the plain form/);
  const a = ai.AI_ACTIONS_V3.find(x => x.id === 'ai-document');
  assert.equal(a.timeoutSec({ s: { ai: { docTimeout: 300 } } }, { option: { web: true } }), 600);
  assert.equal(a.timeoutSec({ s: { ai: { docTimeout: 300 } } }, { option: { web: false } }), 300);
});

test('Make a document: the user’s request comes before the shape and the register (2.6.8)', async () => {
  const sys = ai.aiDocSystem('report', false, undefined, '経営層向けに敬体で');
  assert.match(sys, /wishes for this document are in <request>: follow them, even where they differ from the shape or the register above, but not where they conflict/);
  assert.doesNotMatch(ai.aiDocSystem('report', false), /<request>/);
  const calls = [];
  const ctx = { plugin: { lang: 'ja', s: { ai: {} } }, phase: () => {}, callCli: async req => { calls.push(req); return { text: '本文' }; } };
  await ai.aiDocExecute('素材の文', ctx, { kind: 'report', web: false, request: '  経営層向けに敬体で  ' });
  assert.match(calls[0].stdin, /^<material>[\s\S]*素材の文[\s\S]*<\/material>\n<request>\n経営層向けに敬体で\n<\/request>$/);
  assert.match(calls[0].system, /<request>/);
  // Nothing written: no request at all.
  calls.length = 0;
  await ai.aiDocExecute('素材の文', ctx, { kind: 'report', web: false, request: '  ' });
  assert.doesNotMatch(calls[0].stdin + calls[0].system, /<request>/);
});

test('Executive summary: its own name in Japanese, Chinese, Korean and Vietnamese (2.6.10)', () => {
  for (const k of ['business-plan', 'white-paper', 'report']) for (const o of [{}, { outline: true }])
    assert.match(ai.aiDocSystem(k, false, undefined, '', o), /executive summary is called by its own name, never just "summary" \(要約, 摘要, 요약, Tóm tắt\): in Japanese エグゼクティブサマリー, in Simplified Chinese 执行摘要（Executive Summary）, in Traditional Chinese 執行摘要（Executive Summary）, in Korean 핵심 요약\(Executive Summary\) or 임원 요약\(Executive Summary\), and in Vietnamese Tóm tắt điều hành \(Executive Summary\)\. In Chinese, Korean and Vietnamese, the English name in parentheses goes with it/, k);
  const a = ai.aiAction('ai-translate'), P = { lang: 'ja', locale: 'ja', s: { ai: { trPairs: {} } } };
  for (const l of ['ja', 'ja-x-plain', 'zh-CN', 'zh-TW', 'zh-HK', 'ko-KR', 'ko-x-haeyo', 'vi'])
    assert.match(a.buildPrompt('x', { plugin: P }, l).system, /In the translation, an executive summary is called by its own name/, l);
  for (const l of ['en-GB', 'la', 'ru']) assert.doesNotMatch(a.buildPrompt('x', { plugin: P }, l).system, /executive summary/, l);
});

test('Make a document: essay, encyclopedia article, only the structure and the register (2.6.9)', async () => {
  const p = { lang: 'ja', locale: 'ja', s: { ai: {} } };
  const ids = rows => rows.filter(r => r.type === 'kind').map(r => r.id);
  const rows = ai.aiDocRows(p, '');
  // From 2.6.14 a kind can be listed in two groups (原著論文 among the researchers' documents): the first place counts here.
  // 2.30.1: the speech is correspondence and the video script public relations, both before academic writing.
  assert.deepEqual([...new Set(ids(rows))].filter(id => ['paper', 'book-review', 'opinion', 'encyclopedia', 'plot', 'script', 'speech', 'essay', 'novel'].includes(id)),
    ['speech', 'script', 'paper', 'book-review', 'opinion', 'encyclopedia', 'plot', 'essay', 'novel']);
  // 2.6.11: the plot in three kinds, in this order, with their Japanese names.
  assert.deepEqual(ids(rows).filter(id => ['plot', 'synopsis', 'treatment', 'script'].includes(id)), ['script', 'plot', 'synopsis', 'treatment']);
  assert.deepEqual(['plot', 'synopsis', 'treatment'].map(id => ai.aiT(p, 'docKind_' + id)), ['章立てプロット', '梗概（シノプシス）', '映像プロット（トリートメント）']);
  assert.deepEqual(ai.aiDocSearch(p, 'プロット'), ['plot', 'treatment']);
  assert.equal(ai.aiDocSearch(p, 'シノプシス')[0], 'synopsis');
  assert.match(ai.aiDocSystem('plot', false), /^Write a chapter-by-chapter plot outline: .*numbered chapters/);
  assert.match(ai.aiDocSystem('synopsis', false), /^Write a synopsis: the whole story, ending included, .*continuous prose in the present tense/);
  assert.match(ai.aiDocSystem('treatment', false), /^Write a treatment for a film or video: .*sequence by sequence.*no dialogue in script format/);
  assert.equal(ai.aiDocSearch(p, 'エッセイ')[0], 'essay');
  assert.equal(ai.aiDocSearch(p, '百科')[0], 'encyclopedia');
  assert.match(ai.aiDocSystem('essay', false), /^Write a personal essay: a first-person piece/);
  assert.match(ai.aiDocSystem('encyclopedia', false), /^Write an encyclopedia article: a lead paragraph that defines the subject.*neutral, impersonal tone/);
  // Only the structure: headings and the points of each part, researched on the web too (2.6.15).
  const o = ai.aiDocSystem('report', true, undefined, '', { outline: true });
  assert.match(o, /^Plan a report.*Write only the structure of this document, not its text: the ## headings .*2 to 5 short bullet points/);
  assert.match(o, /web search/);
  assert.doesNotMatch(ai.aiDocSystem('report', false, undefined, '', { outline: true }), /web search/);
  assert.doesNotMatch(ai.aiT(p, 'docOutlineDesc'), /Web/);
  assert.doesNotMatch(ai.aiDocSystem('report', false), /only the structure/);
  // The register: Japanese choices in the Japanese interface, Korean ones in the Korean interface, none elsewhere.
  assert.deepEqual(ai.aiDocStylesFor('ja'), ['ja-plain', 'ja-polite', 'ja-formal']);
  assert.deepEqual(ai.aiDocStylesFor('ko'), ['ko-haera', 'ko-gaejo', 'ko-haeyo', 'ko-hasipsio']);
  assert.deepEqual(ai.aiDocStylesFor('en'), []);
  assert.match(ai.aiDocSystem('report', false, undefined, '', { style: 'ja-formal' }), /user chose the register: if the document is in Japanese, write all of it in 特別丁寧体.*in place of the register above/);
  assert.match(ai.aiDocSystem('minutes', false, undefined, '', { style: 'ko-hasipsio' }), /if the document is in Korean, write all of it in 합쇼체/);
  assert.match(ai.aiDocSystem('minutes', false, undefined, '', { style: 'ko-gaejo' }), /Korean, write all of it in 개조식/);
  assert.doesNotMatch(ai.aiDocSystem('report', false), /user chose the register/);
  for (const id of ['ja-plain', 'ja-polite', 'ja-formal']) assert.ok(ai.aiT(p, 'docStyle_' + id) && !/docStyle_/.test(ai.aiT(p, 'docStyle_' + id)), id);
  // From the dialog to the model: an unknown register is dropped; the structure is researched on the web when it is on.
  const calls = [];
  const ctx = { plugin: { lang: 'ja', s: { ai: {} } }, settings: {}, signal: new AbortController().signal, phase: () => {}, getPage: async () => null, callCli: async req => { calls.push(req); return { text: '## 構成', sources: [] }; } };
  await ai.aiDocExecute('素材', ctx, { kind: 'report', web: true, outline: true, style: 'ja-polite' });
  assert.notEqual(calls[0].tools, 'none');
  assert.match(calls[0].system, /Write only the structure.*丁寧体/);
  await ai.aiDocExecute('素材', ctx, { kind: 'report', web: false, style: 'xx' });
  assert.doesNotMatch(calls[1].system, /user chose the register/);
  const a = ai.AI_ACTIONS_V3.find(x => x.id === 'ai-document');
  assert.equal(a.timeoutSec({ s: { ai: { docTimeout: 300 } } }, { option: { web: true, outline: true } }), 600);
});

test('Make a document: kinds by group, filter, pins, recent and the last one used', () => {
  const p = { lang: 'ja', locale: 'ja', s: { ai: {} }, save() {} };
  const ids = rows => rows.filter(r => r.type === 'kind').map(r => r.id);
  const heads = rows => rows.filter(r => r.type === 'head').map(r => r.text);
  // Seventeen groups in the order of the table (the three of IR after public relations, 2.6.13; researchers, engineers and physicians after academic writing, 2.6.14), the general formats first (2.11).
  let rows = ai.aiDocRows(p, '');
  assert.deepEqual(heads(rows), ['1. 汎用', '2. 企画', '3. 開発', '4. 規約と手順', '5. 記録と報告', '6. 連絡', '7. 広報', '8. 法定開示・適時開示', '9. IR資料', '10. 財務諸表', '11. 申請と応募', '12. 教育', '13. 学術', '14. 研究', '15. 技術・製造', '16. 医療', '17. 創作']);
  // 2.30.1: the questionnaire, FAQ, checklist and summary are general formats too.
  assert.deepEqual(ids(rows).slice(0, 9), ['research-report', 'handout', 'slides', 'table', 'survey', 'faq', 'checklist', 'summary', 'business-plan']);
  assert.equal(ids(rows).length, 177);
  assert.equal(new Set(ids(rows)).size, 162);
  // Used kinds come first, newest first, and the last one is the default.
  ai.aiDocRemember(p, 'minutes'); ai.aiDocRemember(p, 'contract'); ai.aiDocRemember(p, 'minutes');
  assert.equal(p.s.ai.docKind, 'minutes');
  rows = ai.aiDocRows(p, '');
  assert.deepEqual(heads(rows).slice(0, 2), ['最近使った', '1. 汎用']);
  assert.deepEqual(ids(rows).slice(0, 2), ['minutes', 'contract']);
  // Pins come before the recent ones and leave them.
  assert.ok(ai.aiDocTogglePin(p, 'contract'));
  rows = ai.aiDocRows(p, '');
  assert.deepEqual(heads(rows).slice(0, 3), ['ピン留め', '最近使った', '1. 汎用']);
  assert.deepEqual(ids(rows).slice(0, 2), ['contract', 'minutes']);
  for (const k of ai.AI_DOC_KINDS.filter(k => k !== 'contract').slice(0, 9)) ai.aiDocTogglePin(p, k);
  assert.equal(p.s.ai.docPinned.length, 10);
  assert.equal(ai.aiDocTogglePin(p, 'novel'), false);
  assert.ok(ai.aiDocTogglePin(p, 'contract'));
  assert.ok(!p.s.ai.docPinned.includes('contract'));
  // The filter: Japanese, English, id, and the group's name.
  assert.equal(ai.aiDocSearch(p, '議事')[0], 'minutes');
  assert.equal(ai.aiDocSearch(p, 'press')[0], 'press-release');
  assert.deepEqual(ai.aiDocSearch(p, '創作'), ['plot', 'character-sheet', 'synopsis', 'treatment', 'screenplay', 'ttrpg-scenario', 'essay', 'journal', 'novel']);
  assert.deepEqual(ids(ai.aiDocRows(p, 'zzzz')), []);
  // Saved settings are cleaned on load; the kinds of 2.4 are kept.
  const S = { docKind: 'gone', docPinned: ['faq', 'x', 'faq'], docRecent: ['script', 5, 'table'] };
  ai.aiMigrate(S);
  assert.equal(S.docKind, undefined);
  assert.deepEqual([S.docPinned, S.docRecent], [['faq'], ['script', 'table']]);
});

test('Make a document: checked sources, footnotes, marks and counts', async () => {
  const P = { lang: 'en', s: { ai: {} } };
  const pages = { 'https://example.org/bridge': page('<p>The Akashi Kaikyō Bridge is 1,991 m long and opened in 1998 near Kobe.</p>') };
  const web = url => ({ kind: 'web', title: 'x', url, authors: [], year: '', isbn: '', doi: '' });
  const book = { kind: 'book', title: 'Bridges of Japan', authors: ['A. Author'], year: '2001', isbn: '9780000000002', doi: '', url: '' };
  const out = { parts: [
    { md: '## Bridge', claims: [] },
    { md: 'The Akashi Kaikyō Bridge is 1,991 m long. It cost 500 billion yen. It opened in 1998.', claims: [
      { text: 'The Akashi Kaikyō Bridge is 1,991 m long.', sources: [web('https://example.org/bridge')] },
      { text: 'It cost 500 billion yen.', sources: [web('https://example.org/bridge')] },
      { text: 'It opened in 1998.', sources: [] } ] },
    { md: 'Engineers studied wind at 80 m/s.', claims: [{ text: 'Engineers studied wind at 80 m/s.', sources: [book] }] },
    { md: 'A made-up claim.', claims: [{ text: 'A made-up claim.', sources: [web('https://example.org/missing')] }] },
  ] };
  const ctx = (settings) => ({ plugin: P, settings, signal: new AbortController().signal, phase: () => {},
    getPage: async url => pages[url] ? { url, title: 'Bridge', site: 'Example', html: pages[url] } : null,
    checkSource: async s => s.kind === 'book' ? { authors: s.authors, title: s.title, publisher: '', year: s.year, url: 'https://openlibrary.org/x' } : null });
  const r = await ai.aiDocWeb(out, ctx({}));
  assert.deepEqual(r.counts, { sources: 2, matched: 1, unmatched: 1, nocheck: 1, none: 2, omitted: 0 });
  assert.match(r.body, /1,991 m long\.\[\^1\] It cost 500 billion yen\.\[\^2\] It opened in 1998\./);
  assert.match(r.notes[1], /^\[\^2\]: .*\(AI\) \(not matched\)$/);
  assert.doesNotMatch(r.notes[0], /not matched/);
  assert.equal(r.notes.length, 3);
  // "Leave them out": the sentence that could not be matched is not written.
  const o = await ai.aiDocWeb(out, ctx({ docUnmatched: 'omit' }));
  assert.equal(o.counts.omitted, 1);
  assert.doesNotMatch(o.body, /500 billion/);
  assert.equal(o.notes.length, 2);
});

test('Footnotes in Japanese and Simplified Chinese go before the closing punctuation (2.6.7)', async () => {
  const put = t => { const i = ai.aiFootAt(t, ai.aiFootBefore(t)); return t.slice(0, i) + '[^1]' + t.slice(i); };
  assert.equal(put('人口は約1億人である。'), '人口は約1億人である[^1]。');
  assert.equal(put('東京は首都です！'), '東京は首都です[^1]！');
  assert.equal(put('这个城市的人口约为一千万。'), '这个城市的人口约为一千万[^1]。');
  // Traditional Chinese and other languages: after the punctuation, as before.
  assert.equal(put('這個城市的人口約為一千萬。'), '這個城市的人口約為一千萬。[^1]');
  assert.equal(put('The population is 10 million.'), 'The population is 10 million.[^1]');
  // A sentence in Latin letters inside a Japanese text keeps it after.
  assert.equal(ai.aiFootAt('It opened in 1998.', true), 'It opened in 1998.'.length);
  // Make a document with web research: the footnotes of a Japanese document.
  const P = { lang: 'ja', s: { ai: {} } };
  const out = { parts: [{ md: '明石海峡大橋は1998年に開通した。全長は3,911 mである。', claims: [
    { text: '明石海峡大橋は1998年に開通した。', sources: [{ kind: 'book', title: '日本の橋', authors: ['著者'], year: '2001', isbn: '9780000000002', doi: '', url: '' }] },
    { text: '全長は3,911 mである。', sources: [{ kind: 'book', title: '日本の橋', authors: ['著者'], year: '2001', isbn: '9780000000002', doi: '', url: '' }] }] }] };
  const r = await ai.aiDocWeb(out, { plugin: P, settings: {}, signal: new AbortController().signal, phase: () => {}, getPage: async () => null,
    checkSource: async s => ({ authors: s.authors, title: s.title, publisher: '', year: s.year, url: 'https://openlibrary.org/x' }) });
  assert.match(r.body, /開通した\[\^1\]。全長は3,911 mである\[\^2\]。/);
});

test('Make a document and Collect the latest: menu, picker, notes target', () => {
  // 2.12.8: Make a quiz or flashcards follows the last AI action, after a separator, where Play a mini game… was.
  assert.ok(ai.AI_MENU_DEFAULT.includes('ai-document') && ai.AI_MENU_DEFAULT.slice(-4).join() === 'ai-latest,ai-papers,|,ai-quiz');
  const editor = (doc, a, b = a) => ({ getValue: () => doc, listSelections: () => [{ anchor: a, head: b }], posToOffset: o => o });
  const t1 = ai.aiNoteTarget(editor('---\nx: 1\n---\nLine one\n\nLine two', 20));
  assert.equal(t1.input, 'Line one\n\nLine two'); assert.equal(t1.text, 'Line one');
  const t2 = ai.aiNoteTarget(editor('Text\n\n', 6));
  assert.equal(t2.ok, true); assert.equal(t2.from, 6); assert.equal(t2.text, ''); assert.equal(t2.input, 'Text\n\n');
  assert.equal(ai.aiNoteTarget(editor('---\na: 1\n---\n', 3)).ok, false);
  const t3 = ai.aiNoteTarget(editor('abc def', 0, 3));
  assert.equal(t3.input, 'abc');
});

test('The folder of collected notes is kept from chats once it exists', () => {
  const p = { s: { blocked: ['Private'], ai: { feedFolder: 'Neurodian Feed' } }, app: { vault: { getAbstractFileByPath: x => x === 'Neurodian Feed' ? {} : null } } };
  assert.deepEqual(ai.chatBlocked(p), ['Private', 'Neurodian Feed']);
  p.app.vault.getAbstractFileByPath = () => null;
  assert.deepEqual(ai.chatBlocked(p), ['Private']);
  assert.equal(ai.aiInFeed({ s: { ai: { feedFolder: 'Neurodian Feed' } } }, 'Neurodian Feed/AI/x.md'), true);
  assert.equal(ai.aiInFeed({ s: { ai: { feedFolder: 'Neurodian Feed' } } }, 'Neurodian Feedback/x.md'), false);
});

test('Embed content: stock chart and image', () => {
  assert.ok(ai.AI_EMBED_KINDS.includes('ai-stock') && ai.AI_EMBED_KINDS.includes('ai-image'));
  assert.equal(ai.aiTvDirect('NASDAQ:AAPL'), true);
  assert.equal(ai.aiTvDirect('TSE:7203'), true);
  assert.equal(ai.aiTvDirect('Apple'), false);
  const md = ai.aiTvMarkdown({ lang: 'ja' }, { exchange: 'TSE', ticker: '7203', name: 'Toyota Motor' }, 'fit');
  assert.match(md, /style="width:100%;aspect-ratio:16\/10;border:0"/);
  assert.match(md, /<iframe src="https:\/\/s\.tradingview\.com\/widgetembed\/\?symbol=TSE%3A7203&amp;/);
  assert.match(md, /\(https:\/\/www\.tradingview\.com\/symbols\/TSE-7203\/\)/);
  const stock = ai.AI_EMBED_V4.find(a => a.id === 'ai-stock');
  assert.equal(stock.needsCli('NYSE:IBM'), false);
  assert.equal(stock.needsCli('IBM の株価'), true);
});

test('Image: Bing and 360 Images result lists, and the image check', async () => {
  const q = '京都';
  const m = JSON.stringify({ purl: 'https://example.jp/kyoto', murl: 'https://example.jp/a.jpg', turl: 'https://ts3.mm.bing.net/th?id=OIP.x&pid=15.1', t: '京都 & 祇園' }).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const bing = ai.aiBingImages(`<a class="iusc" m="${m}" href="#"></a><a m="{&quot;murl&quot;:&quot;javascript:x&quot;}"></a><a class="iusc" m="${m}"></a>`, q);
  assert.equal(bing.length, 1);
  assert.deepEqual(bing[0], { manual: true, url: 'https://example.jp/a.jpg', alt: 'https://ts3.mm.bing.net/th?id=OIP.x&pid=15.1', thumb: 'https://ts3.mm.bing.net/th?id=OIP.x&pid=15.1', page: 'https://example.jp/kyoto', title: '京都 & 祇園', license: 'example.jp', query: q });
  // 360 Images cuts some titles inside a \u escape; the list still parses, and http images become https.
  const so = '{"total":2,"list":[{"title":"\\u4eac\\u90fd\\u","img":"http:\\/\\/p0.so.qhimg.com\\/t01.jpg","thumb":"https:\\/\\/p2.ssl.qhimgs1.com\\/t01.jpg","_thumb":"https:\\/\\/p2.ssl.qhimgs1.com\\/sdr\\/_240_\\/t01.jpg","link":"https:\\/\\/www.example.cn\\/kyoto"},{"title":"x","img":"http:\\/\\/p0.so.qhimg.com\\/t02.jpg","link":""}]}';
  const s3 = ai.aiSo360Images(so, q);
  assert.equal(s3.length, 1);
  assert.equal(s3[0].url, 'https://p2.ssl.qhimgs1.com/t01.jpg');
  assert.equal(s3[0].thumb, 'https://p2.ssl.qhimgs1.com/sdr/_240_/t01.jpg');
  assert.equal(s3[0].license, 'example.cn');
  assert.deepEqual(ai.aiSo360Images('not json', q), []);
  assert.deepEqual(ai.AI_IMG_SOURCES, ['commons', 'bing', 'so360', 'web']);
});

test('Image: four sizes, written as Obsidian image widths', async () => {
  assert.deepEqual(Object.keys(ai.AI_IMG_SIZES), ['fit', 'l', 'm', 's']);
  assert.equal(ai.aiImgAlt('Kinkaku-ji', 'fit'), 'Kinkaku-ji');
  assert.equal(ai.aiImgAlt('Kinkaku-ji', 'xl'), 'Kinkaku-ji'); // Extra large until 2.5.5
  assert.equal(ai.aiImgSize('xl'), 'fit');
  assert.equal(ai.aiImgAlt('Kinkaku-ji', 'l'), 'Kinkaku-ji|800');
  assert.equal(ai.aiImgAlt('Kinkaku-ji', 'm'), 'Kinkaku-ji|480');
  assert.equal(ai.aiImgAlt('Kinkaku-ji', 's'), 'Kinkaku-ji|240');
  assert.equal(ai.aiImgAlt('Kinkaku-ji', 'bogus'), 'Kinkaku-ji|480'); // Medium is the default
});

test('Matching: a name in a script the page does not use is not counted', () => {
  const idx = p => ai.aiPageIndex(ai.aiHtmlText(p));
  const en = idx('<html lang="en"><p>' + 'The Akashi Kaikyo Bridge has a central span of 1,991 m. Its main cables have 36,830 wires each. '.repeat(3) + '</p></html>');
  // Japanese names cannot be on an English page: the numbers decide.
  assert.equal(ai.aiMatchSentence('明石海峡大橋の主ケーブルは36,830本の鋼線でできている。', en).ok, true);
  assert.equal(ai.aiMatchSentence('明石海峡大橋の主ケーブルは36,831本の鋼線でできている。', en).ok, false);
  // A Latin name is still checked against it.
  assert.equal(ai.aiMatchSentence('The Great Belt Bridge has a span of 1,991 m.', en).ok, false);
  // Nothing left to check: not matched.
  assert.equal(ai.aiMatchSentence('明石海峡大橋は神戸にある。', en).ok, false);
});

test('Embed…: the menu order and names; websites, their sizes and sites that refuse frames', () => {
  assert.deepEqual(ai.AI_EMBED_KINDS, ['ai-website', 'ai-video', 'ai-podcast', 'ai-image', 'ai-shop', 'ai-map', 'ai-stock']);
  const P = { lang: 'ja', s: { ai: {} } };
  assert.deepEqual(ai.AI_EMBED_KINDS.map(id => ai.aiT(P, ai.AI_EMBED_LABELS[id])), ['ウェブサイト', '動画', 'ポッドキャスト', '画像', '買い物', '地図', '株価チャート']);
  assert.deepEqual(Object.keys(ai.AI_WEB_SIZES), ['fit', 'xl', 'l', 'm', 's']);
  // The note gets a code block that Neurodian draws as a web view.
  assert.equal(ai.aiWebsiteMarkdown('https://obsidian.md/', 'fit'), '```neurodian-web\nhttps://obsidian.md/\nsize: fit\n```');
  assert.equal(ai.aiWebsiteMarkdown('https://example.org/a`b\nc', 'bogus'), '```neurodian-web\nhttps://example.org/abc\nsize: fit\n```');
  assert.deepEqual(ai.aiWebsiteBlock('https://obsidian.md/\nsize: m'), { url: 'https://obsidian.md/', size: 'm' });
  assert.deepEqual(ai.aiWebsiteBlock('size: XL\n  https://example.org  '), { url: 'https://example.org/', size: 'xl' });
  assert.deepEqual(ai.aiWebsiteBlock('javascript:alert(1)'), { url: '', size: 'fit' });
  assert.deepEqual(ai.aiWebsiteBlock('https://example.org/\nsize: huge'), { url: 'https://example.org/', size: 'fit' });
});

test('Settings: no limit on AI actions at the same time by default; the feed folder', () => {
  const S = { concurrency: 2 }; ai.aiMigrate(S);
  assert.equal(S.concurrency, 0);
  const T = { concurrency: 4 }; ai.aiMigrate(T);
  assert.equal(T.concurrency, 4);
  // Once migrated, a 2 the user sets later stays.
  T.concurrency = 2; ai.aiMigrate(T);
  assert.equal(T.concurrency, 2);
  const U = {}; ai.aiMigrate(U);
  assert.equal(U.feedFolder, 'Neurodian Feed ✨');
});

test('Write code: languages and data formats in ten groups, chosen from a list like video sites', () => {
  const ids = ai.AI_CODE_LANGS.map(v => v.id);
  for (const id of ['verilog', 'vhdl', 'cpp', 'c', 'go', 'rust', 'rattle', 'asm', 'java', 'csharp', 'vbnet', 'vba', 'groovy', 'cobol', 'delphi', 'smalltalk', 'javascript', 'python', 'typescript', 'bash', 'php', 'ruby', 'lua', 'perl', 'kotlin', 'dart', 'swift', 'objectivec', 'r', 'matlab', 'julia', 'fortran', 'sql', 'prolog', 'datalog', 'json', 'csv', 'xml', 'yaml', 'toml', 'tsv', 'ndjson', 'protobuf', 'parquet', 'scala', 'elixir', 'haskell', 'lisp', 'erlang', 'ocaml', 'lean', 'rocq', 'agda'])
    assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length);
  const cats = [...new Set(ai.AI_CODE_LANGS.map(v => v.cat))];
  assert.deepEqual(cats, ['hdl', 'system', 'enterprise', 'web', 'mobile', 'science', 'data', 'format', 'functional', 'proof']);
  assert.deepEqual(ai.AI_CODE_LANGS.filter(v => v.cat === 'format').map(v => v.id), ['json', 'csv', 'xml', 'yaml', 'toml', 'tsv', 'ndjson', 'protobuf', 'parquet']);
  const a = ai.aiAction('ai-code');
  assert.equal(a.sitePicker, 'code');
  assert.match(a.buildPrompt('x', {}, 'rocq').system, /^Write Rocq \(formerly Coq\) code/);
  const p = { s: { ai: { lang: 'ja', codeLang: 'python', codePinned: ['rust'], codeRecent: ['go'] } }, save() {} };
  const items = ai.aiSiteItems(p, 'code', '');
  assert.deepEqual(items.slice(0, 2).map(x => [x.id, x.section]), [['rust', 'pinned'], ['go', 'recent']]);
  assert.equal(items.filter(x => x.group).length, 9);
  // Data formats are written as data; Parquet, a binary format, as a program that writes the file.
  assert.match(a.buildPrompt('x', {}, 'csv').system, /^Write the data in the material.*as CSV \(comma-separated values/);
  assert.match(a.buildPrompt('x', {}, 'protobuf').system, /^Write Protocol Buffers \(a \.proto file/);
  assert.match(a.buildPrompt('x', {}, 'parquet').system, /^Write Python \(with pyarrow/);
  assert.equal(ai.AI_CODE_BY_ID.get('ndjson').fence, 'json');
  assert.equal(ai.aiT({ lang: 'ja' }, 'ccat_format'), 'データ形式・シリアライズ');
  assert.equal(ai.aiSiteItems(p, 'code', 'coq')[0].id, 'rocq');
  assert.equal(ai.aiSiteItems(p, 'code', 'C言語')[0].id, 'c');
  assert.equal(ai.aiT({ lang: 'ja' }, 'ccat_proof'), '定理証明支援系');
  assert.equal(ai.aiT({ lang: 'ja' }, 'cl_c'), 'C言語');
});

test('Collect the latest: the same news named by the model is told once', () => {
  const d = new Date();
  const g = ai.aiStoryGroups([
    { url: 'https://a.com/1', title: 'iPhone 18 発表、バッテリーが長持ちに', outlet: 'A', published: d, story: 'Apple releases iPhone 18' },
    { url: 'https://b.com/2', title: 'Apple unveils its new phone', outlet: 'B', published: d, story: 'Apple releases iPhone 18' },
    { url: 'https://c.com/3', title: 'Election results announced', outlet: 'C', published: d, story: 'Election results' },
  ]);
  assert.equal(g.length, 2);
  assert.deepEqual(g[0].also.map(x => x.outlet), ['B']);
});

test('Write code: the languages most people use, and CSV, JSON, XML, YAML, are marked', () => {
  const pop = ai.AI_CODE_LANGS.filter(v => v.popular).map(v => v.id).sort();
  assert.deepEqual(pop, ['bash', 'c', 'cpp', 'csharp', 'csv', 'go', 'java', 'javascript', 'json', 'kotlin', 'php', 'python', 'r', 'sql', 'typescript', 'xml', 'yaml']);
});

test('Embed shopping: shops by language, mainland China first, the product read from its page', () => {
  assert.equal(ai.aiShopRegion({ lang: 'ja' }), 'ja');
  assert.equal(ai.aiShopRegion({ lang: 'en', locale: 'en-GB' }), 'en-GB');
  assert.equal(ai.aiShopRegion({ lang: 'en', locale: 'en' }), 'en');
  for (const [k, list] of Object.entries(ai.AI_SHOPS)) assert.ok(list.length >= 4, k);
  assert.equal(ai.AI_SHOPS['zh-CN'][0].host, 'jd.com');
  const items = [{ url: 'https://www.amazon.com/dp/1' }, { url: 'https://item.jd.com/2.html' }, { url: 'https://detail.tmall.com/3' }, { url: 'https://shop.example.cn/4' }];
  assert.deepEqual(ai.aiShopOrder({ lang: 'zh-CN' }, items).map(x => x.url.slice(8, 20)), ['item.jd.com/', 'detail.tmall', 'shop.example', 'www.amazon.c']);
  assert.deepEqual(ai.aiShopOrder({ lang: 'ja' }, items), items);
  const html = '<html><head><meta property="og:image" content="/og.jpg"><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Product","name":"Kettle &amp; Co","image":["https://img.example.com/k.jpg"],"offers":{"@type":"Offer","price":"3980","priceCurrency":"JPY"}}]}</script></head></html>';
  const info = ai.aiProductInfo(html, 'https://shop.example.com/p/1');
  assert.deepEqual(info, { name: 'Kettle &amp; Co', image: 'https://img.example.com/k.jpg', price: '3980', currency: 'JPY' });
  const meta = ai.aiProductInfo('<meta property="product:price:amount" content="12.50"><meta property="product:price:currency" content="USD"><meta property="og:image" content="/a.png">', 'https://s.example.com/x');
  assert.deepEqual([meta.price, meta.currency, meta.image], ['12.50', 'USD', 'https://s.example.com/a.png']);
  assert.equal(ai.aiShopPrice({ locale: 'ja' }, '3980', 'JPY'), '￥3,980');
  assert.equal(ai.aiShopPrice({ locale: 'en' }, '12.50', 'USD'), '$12.50');
  const md = ai.aiShopMarkdown({ lang: 'ja', locale: 'ja' }, { url: 'https://shop.example.com/p/1', title: 'Kettle', price: '￥3,980', shop: 'Example', size: 's' }, 'https://img.example.com/k.jpg', new Date(2026, 11, 6));
  assert.match(md, /^!\[Kettle\|240\]\(https:\/\/img\.example\.com\/k\.jpg\)\n\[Kettle\]\(https:\/\/shop\.example\.com\/p\/1\) · ￥3,980（2026\/12\/06 時点） · Example$/);
  assert.equal(ai.aiShopMarkdown({ lang: 'en' }, { url: 'https://s.example.com/', title: 'T', shop: 'S' }, ''), '[T](https://s.example.com/) · S');
});

test('Embed shopping is turned off: in no menu and never run; what it wrote is plain Markdown', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /\{id:'ai-shop',[^\n]*disabled:true,/);
  assert.ok(!ai.aiMenuShown({ s: { ai: {} } }).includes('ai-shop'));
  // A saved menu that still names it does not bring it back.
  assert.ok(!ai.aiMenuShown({ s: { ai: { menu: ['ai-shop', 'ai-translate'] } } }).includes('ai-shop'));
  assert.match(src, /const kinds=AI_EMBED_KINDS\.map\(aiAction\)\.filter\(k=>k\.stage<=AI_STAGE && !k\.disabled\)/);
  assert.match(src.slice(src.indexOf('function aiStart('), src.indexOf('function aiStart(') + 200), /if\(a\.disabled\)return;/);
  assert.match(src.slice(src.indexOf('async function aiRun('), src.indexOf('async function aiRun(') + 200), /a\.disabled\)return;/);
});

test('Embed sizes: Fit the note or a fixed width, remembered per kind', () => {
  const p = { s: { ai: {} }, save() {}, lang: 'en' };
  assert.equal(ai.aiEmbedSize(p, 'map'), 'fit');
  ai.aiEmbedSizeSet(p, 'map', 'l');
  ai.aiEmbedSizeSet(p, 'stock', 'bogus');
  assert.equal(ai.aiEmbedSize(p, 'map'), 'l');
  assert.equal(ai.aiEmbedSize(p, 'stock'), 'fit');
  assert.equal(ai.aiEmbedSize(p, 'video'), 'fit');
  assert.equal(ai.aiFrameStyle('fit', '4/3'), 'width:100%;aspect-ratio:4/3;border:0');
  assert.equal(ai.aiFrameStyle('xl', '16/9'), 'width:1200px;max-width:100%;aspect-ratio:16/9;border:0');
  assert.deepEqual(ai.aiSizeChoices(p, 'map').map(x => x.id), ['l', 'fit', 'xl', 'm', 's']);
  assert.deepEqual(Object.keys(ai.AI_EMBED_SIZES), ['fit', 'xl', 'l', 'm', 's']);
});

test('Make a document: IR documents in three groups after public relations, one for each row of the table (2.6.13)', () => {
  const p = { lang: 'ja', locale: 'ja', s: { ai: {} }, save() {} };
  const rows = ai.aiDocRows(p, '');
  const group = head => { const i = rows.findIndex(r => r.type === 'head' && r.text === head), out = []; for (const r of rows.slice(i + 1)) { if (r.type === 'head') break; out.push(ai.aiT(p, 'docKind_' + r.id)); } return out; };
  assert.deepEqual(group('8. 法定開示・適時開示'), ['年次報告書', '期中報告書', '決算速報', '適時開示・臨時報告書', '配当の開示資料', '株主総会招集通知・ガバナンス報告書', '株主総会結果の開示資料', '内部統制報告書', '証券発行の開示書類', '大株主異動の開示資料', '自己株式の開示資料']);
  assert.deepEqual(group('9. IR資料'), ['統合報告書・アニュアルレポート', 'サステナビリティ報告書', '決算説明資料', '決算発表・説明会の開催案内', '説明会スクリプト・書き起こし', '中長期経営計画', '企業価値向上計画書', '株主向け資料']);
  assert.deepEqual(group('10. 財務諸表'), ['貸借対照表', '損益計算書', '包括利益計算書', 'キャッシュ・フロー計算書', '株主資本等変動計算書', '注記・附属明細表', '経営者による分析（MD&A）']);
  // Every IR kind has its name in every language of the interface.
  const irKinds = ai.AI_DOC_TYPES.filter(t => ['disclosure', 'ir', 'financial'].includes(t.cat)).map(t => t.id);
  assert.equal(irKinds.length, 26);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    const q = { lang, locale: lang, s: { ai: {} } };
    for (const k of irKinds) assert.notEqual(ai.aiT(q, 'docKind_' + k), 'docKind_' + k, lang + ' ' + k);
    for (const c of ['disclosure', 'ir', 'financial']) assert.notEqual(ai.aiT(q, 'docCat_' + c), 'docCat_' + c, lang + ' ' + c);
  }
  // The filter finds them by every name of the five markets of the table.
  const first = (q, id) => assert.equal(ai.aiDocSearch(p, q)[0], id, q);
  first('有価証券報告書', 'annual-filing'); first('10-K', 'annual-filing'); first('사업보고서', 'annual-filing');
  first('決算短信', 'earnings-release'); first('业绩快报', 'earnings-release');
  first('Form 6-K', 'timely-disclosure'); first('조회공시', 'timely-disclosure');
  first('权益分派实施公告', 'dividend-notice'); first('Proxy Statement', 'agm-notice'); first('股东会决议公告', 'agm-results');
  first('SOX', 'internal-control'); first('目論見書', 'securities-offering'); first('PDMR', 'major-shareholder');
  first('Transaction in Own Shares', 'buyback'); first('영문공시', 'timely-disclosure'); first('ESGデータブック', 'sustainability-report');
  first('決算補足説明資料', 'earnings-presentation'); first('Notice of Results', 'results-briefing-notice'); first('想定問答集', 'call-script');
  first('Capital Markets Day', 'midterm-plan'); first('資本コストや株価', 'value-plan'); first('互动平台', 'shareholder-materials');
  first('財政状態計算書', 'balance-sheet'); first('利润表', 'income-statement'); first('持分変動計算書', 'equity-statement'); first('管理层讨论与分析', 'mda');
  // 2.30.1: the Strategic Report is part of the British annual report only; the English disclosures are found under what they translate.
  assert.deepEqual(ai.aiDocSearch(p, 'Strategic Report'), ['annual-filing']);
  first('決算短信（英文）', 'earnings-release'); first('株主総会招集通知（英文）', 'agm-notice');
  first('大量保有報告書', 'major-shareholder'); first('Schedule 13G', 'major-shareholder'); first('業績予想の修正', 'timely-disclosure');
  assert.deepEqual(ai.aiDocSearch(p, '財務諸表'), ['balance-sheet', 'income-statement', 'comprehensive-income', 'cash-flow', 'equity-statement', 'fs-notes', 'mda']);
  // The prompt: the market and the accounting standard, a market with no such document, figures only from the material or the sources, a draft.
  for (const k of irKinds) for (const web of [false, true]) {
    const sys = ai.aiDocSystem(k, web);
    assert.match(sys, /Follow the market .*Japan, the United States, the United Kingdom, mainland China, Korea/, k);
    assert.match(sys, /Korean: Korea/, k);
    assert.match(sys, /names no document for that market, the market has no document of this kind/, k);
    assert.match(sys, /never invent, estimate or extrapolate a figure/, k);
    assert.match(sys, /never say that it has been filed, audited or approved/, k);
  }
  for (const k of ['report', 'business-plan', 'press-release', 'novel']) assert.doesNotMatch(ai.aiDocSystem(k, false), /Follow the market/, k);
  assert.match(ai.aiDocSystem('annual-filing', false), /^Write an annual report under securities law \(in Japan 有価証券報告書; in the United States Form 10-K, or Form 20-F.*in Korea 사업보고서\)/);
  assert.match(ai.aiDocSystem('earnings-release', false), /四半期決算短信.*Preliminary Results Announcement.*业绩预告.*연결재무제표기준영업\(잠정\)실적\(공정공시\)/);
  assert.doesNotMatch(ai.aiDocSystem('internal-control', false).split(', in Markdown,')[0], /United Kingdom/);
  assert.match(ai.aiDocSystem('comprehensive-income', false), /mainland China there is no separate statement/);
  assert.match(ai.aiDocSystem('earnings-presentation', false), /Obsidian's slide format.*a line with only ---/);
  assert.match(ai.aiDocSystem('balance-sheet', false), /liabilities and equity, which must be equal/);
  // 2.30.1: no kind of its own for an English disclosure: the language is chosen in the window.
  assert.ok(!ai.AI_DOC_KINDS.includes('english-disclosure'));
  assert.match(ai.aiDocSystem('earnings-release', false, undefined, '', { outLang: 'English' }), /Write the whole document in English/);
  assert.match(ai.aiDocSystem('annual-filing', false), /Write in the same language as the material/);
  // The register: the polite form of filings, notes and lists for slides and tables, set phrases of a notice of convocation.
  const reg = k => ai.aiDocRegister(k);
  for (const k of ['annual-filing', 'earnings-release', 'timely-disclosure', 'dividend-notice', 'integrated-report', 'value-plan', 'fs-notes', 'mda'])
    assert.match(reg(k), /Japanese, write in 敬体 \(です・ます調\), as the filings.*Korean, write in 합쇼체/, k);
  for (const k of ['earnings-presentation', 'balance-sheet', 'cash-flow']) assert.match(reg(k), /体言止め.*개조식/, k);
  assert.match(reg('agm-notice'), /ご通知申し上げます/);
  assert.match(reg('call-script'), /as spoken at a briefing/);
});

test('Make a document: the documents of researchers, engineers and physicians (2.6.14)', () => {
  const p = { lang: 'ja', locale: 'ja', s: { ai: {} }, save() {} };
  const rows = ai.aiDocRows(p, '');
  const group = head => { const i = rows.findIndex(r => r.type === 'head' && r.text === head), out = []; for (const r of rows.slice(i + 1)) { if (r.type === 'head') break; out.push(ai.aiT(p, 'docKind_' + r.id)); } return out; };
  // The rows of the table in its order, out of scope (対象外) left out; 企画書, 要件定義書, リリースノート, プレスリリース and 論文 are the kinds that were already there.
  // 2.30.1: the groups are named by field (研究, 技術・製造, 医療); academic writing and development are listed in them too.
  assert.deepEqual(group('14. 研究'), ['研究計画書', '研究費申請書', '倫理審査申請書', '遺伝子組換え実験計画書', 'データマネジメントプラン', '研究ノート', '実験プロトコル', '論文', 'レビュー論文', '学会抄録', '学会ポスター', '学会発表スライド', '技術報告書', '投稿用カバーレター', '査読への回答書', '査読報告書', '推薦状', '研究成果報告書', '研究進捗報告書', '研究費会計報告書', '発明届出書', '特許明細書', 'プレスリリース', '一般向け解説', '書評', 'ポジションペーパー（見解書）', '百科事典']);
  assert.deepEqual(group('15. 技術・製造'), ['企画書', '要件定義書', '仕様書', 'フィージビリティスタディ報告書', '基本設計書', '詳細設計書', 'インターフェース仕様書', '設計判断記録', '計算書', '部品表', '施工計画書', '作業手順書', '工程表', '試験計画書', '試験仕様書', '試験成績書', '検査記録', 'FMEA', 'FTA', 'リスクアセスメント', 'トレーサビリティマトリクス', '設計レビュー記録', '取扱説明書', '保守マニュアル', '運用手順書', '障害報告書', 'ポストモーテム', '是正処置報告書', '設計変更通知', '見積書', '契約仕様書', '適合宣言書', '認証・許認可申請書', 'README', 'API仕様書', 'リリースノート', 'コードレビュー記録', '技術報告書', '特許明細書']);
  assert.deepEqual(group('16. 医療'), ['診療録（経過記録）', '入院時記録', '手術記録', '麻酔記録', '退院時サマリー', '診療情報提供書（紹介状）', '返書', '説明書・同意書', '入院診療計画書', '症状詳記', 'インシデント・アクシデントレポート', 'M&Mカンファレンス資料', '院内マニュアル', 'クリニカルパス', '臨床研究計画書', '症例報告書（CRF）の様式設計', '有害事象報告書', '症例報告論文']);
  for (const out of ['図面・回路図', '処方箋', '指示書', '訪問看護指示書', '診断書', '死亡診断書・死体検案書', '出生証明書', '主治医意見書', '保険・労災用診断書', '感染症発生届'])
    assert.ok(!ai.AI_DOC_KINDS.some(k => ai.aiT(p, 'docKind_' + k) === out), out);
  // Names in every language, and different from one another.
  const proKinds = ai.AI_DOC_TYPES.filter(t => ['research', 'engineering', 'medical'].includes(t.cat)).map(t => t.id);
  assert.equal(proKinds.length, 72);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    const q = { lang, locale: lang, s: { ai: {} } };
    for (const k of proKinds) assert.notEqual(ai.aiT(q, 'docKind_' + k), 'docKind_' + k, lang + ' ' + k);
    for (const k of ['docCat_research', 'docCat_engineering', 'docCat_medical', 'docTemplateTag']) assert.notEqual(ai.aiT(q, k), k, lang + ' ' + k);
    assert.equal(new Set(ai.AI_DOC_KINDS.map(k => ai.aiT(q, 'docKind_' + k))).size, 162, lang);
  }
  // The filter: the names of the table, its use (用途), and the groups that list a kind that was already there.
  const first = (q, id) => assert.equal(ai.aiDocSearch(p, q)[0], id, q);
  first('研究計画書', 'research-proposal'); first('IRB', 'ethics-application'); first('SOAP', 'progress-note'); first('紹介状', 'referral');
  first('8D', 'capa'); first('ヒヤリハット', 'medical-incident'); first('原著論文', 'paper'); first('要求仕様書', 'requirements'); first('Runbook', 'runbook');
  assert.deepEqual(ai.aiDocSearch(p, '臨床研究'), ['study-protocol', 'crf-design', 'adverse-event', 'case-report']);
  assert.ok(ai.aiDocSearch(p, '研究').includes('paper') && ai.aiDocSearch(p, '技術・製造').includes('release-notes'));
  // 2.30.1: a quotation is found among the planning documents too, and a technical report and a patent among engineering.
  assert.ok(ai.aiDocSearch(p, '企画').includes('quotation') && ai.aiDocSearch(p, '技術・製造').includes('patent'));
  // Templates (雛形): marked, made without web research, blanks for what the note does not give.
  const tpl = ['lab-notebook', 'grant-financial-report', 'calculation', 'bom', 'test-report', 'inspection-record', 'progress-note', 'admission-note', 'operative-report', 'anesthesia-record', 'care-plan', 'claim-note', 'adverse-event'];
  for (const k of proKinds) {
    const sys = ai.aiDocSystem(k, true);
    assert.match(sys, /never invent them.*never say that it has been approved, certified, signed or submitted/, k);
    if (tpl.includes(k)) { assert.match(sys, /template \(雛形\) to fill in/, k); assert.doesNotMatch(sys, /web search/, k); }
    else { assert.doesNotMatch(sys, /雛形/, k); assert.match(sys, /web search/, k); }
  }
  // 2.53.0: a paper keeps to the data of the material too (test/v2530.test.js).
  for (const k of ['plan', 'report']) assert.doesNotMatch(ai.aiDocSystem(k, false), /never invent them/, k);
  // The form (様式) the table names.
  assert.match(ai.aiDocSystem('grant-proposal', false), /usually follows the form of the funding agency \(配分機関様式\).*KAKENHI/);
  assert.match(ai.aiDocSystem('consent', false), /usually follows the form of the hospital \(院内様式\)/);
  assert.match(ai.aiDocSystem('study-protocol', false), /usually follows ICH-GCP/);
  assert.doesNotMatch(ai.aiDocSystem('readme', false), /usually follows/);
  // The register.
  assert.match(ai.aiDocRegister('referral'), /Japanese, write in 敬体 \(です・ます調\);.*합쇼체/);
  assert.match(ai.aiDocRegister('progress-note'), /体言止め.*개조식/);
  assert.match(ai.aiDocRegister('patent'), /を特徴とする/);
});

// ---- 2.15.0: Forms (様式) of Make a document ----
test('Forms: the list, the profiles and what each one rests on', () => {
  const ids = ai.AI_FORM_SITES.map(v => v.id);
  assert.deepEqual(ids.slice(0, 2), ['auto', 'none']);
  assert.equal(ai.AI_FORMS.length, 24);
  for (const f of ai.AI_FORMS) {
    assert.ok(ai.AI_FORM_CATS.includes(f.cat), f.id);
    const profiles = f.like ? ai.AI_FORM_BY.get(f.like).profiles : f.profiles;
    assert.ok(profiles && Object.keys(profiles).length, f.id);
    for (const [k, pr] of Object.entries(profiles)) {
      assert.ok(['gov', 'org', 'internal', 'any'].includes(k), f.id + ' ' + k);
      for (const field of ['name', 'date', 'parts', 'body', 'numbering', 'ending', 'courtesy', 'register']) assert.ok(String(pr[field] || '').trim(), f.id + ' ' + k + ' ' + field);
      assert.ok(pr.basis.length && pr.basis.every(b => b.name && ['law', 'standard', 'rules', 'practice'].includes(b.nature)), f.id + ' ' + k + ' basis');
    }
  }
  // Names in the language of the interface; the basis and its edition under them; unverified ones marked.
  const ja = { lang: 'ja', s: { ai: { ...ai.aiDefaults } } };
  assert.equal(ai.aiSiteName(ja, ai.AI_FORM_SITE_BY.get('jp')), '日本');
  assert.equal(ai.aiSiteName({ lang: 'de' }, ai.AI_FORM_SITE_BY.get('ch')), 'Schweiz');
  assert.match(ai.AI_FORM_SITE_BY.get('cn').aboutText(ja), /GB\/T 9704-2012/);
  assert.match(ai.AI_FORM_SITE_BY.get('ru').aboutText(ja), /ГОСТ Р 7\.0\.97-2025/);
  assert.equal(ai.AI_FORM_SITE_BY.get('no').tag(ja), '未確認');
  assert.equal(ai.AI_FORM_SITE_BY.get('cn').tag(ja), '未確認');
  assert.equal(ai.AI_FORM_SITE_BY.get('de').tag(ja), '');
  // Ireland, Australia and New Zealand use the British profile.
  assert.equal(ai.aiFormProfile(ai.AI_FORM_BY.get('au'), 'business-letter').profile, ai.AI_FORM_BY.get('gb').profiles.org);
});

test('Forms: the row follows the kind of document, the profile follows the kind and the issuer', () => {
  assert.equal(ai.aiFormMode('slides'), 'off');
  assert.equal(ai.aiFormMode('paper'), 'off');
  assert.equal(ai.aiFormMode('business-letter'), 'form');
  assert.equal(ai.aiFormMode('official-document'), 'form');
  assert.equal(ai.aiFormMode('annual-filing'), 'market');
  assert.equal(ai.aiFormMode('research-proposal'), 'pro');
  const jp = ai.AI_FORM_BY.get('jp'), tw = ai.AI_FORM_BY.get('tw'), de = ai.AI_FORM_BY.get('de');
  assert.equal(ai.aiFormProfile(jp, 'approval').key, 'internal');
  assert.equal(ai.aiFormProfile(jp, 'official-document').key, 'gov');
  assert.equal(ai.aiFormProfile(jp, 'business-letter').key, 'org');
  assert.equal(ai.aiFormProfile(jp, 'business-letter', 'gov').key, 'gov');
  assert.equal(ai.aiFormProfile(de, 'official-document', 'gov').closest, false);
  // Taiwan has only the official form: a business letter follows it as the closest one.
  assert.deepEqual([ai.aiFormProfile(tw, 'business-letter').key, ai.aiFormProfile(tw, 'business-letter').closest], ['gov', true]);
  assert.equal(ai.aiFormSplit(jp), true);
  assert.equal(ai.aiFormSplit(de), false);
});

test('Forms: the rules sent with the document', () => {
  const cn = ai.aiFormRule('official-document', { form: 'cn' });
  assert.match(cn, /^Write in Simplified Chinese/);
  assert.match(cn, /GB\/T 9704-2012/);
  assert.match(cn, /一、→（一）→ 1\. →（1）/);
  assert.match(cn, /Never make up a document number/);
  assert.match(cn, /never that it complies with it/);
  assert.equal(ai.aiFormRule('official-document', { form: 'none' }), '');
  assert.equal(ai.aiFormRule('slides', { form: 'cn' }), '');
  // The chosen form sets the language: the general rule of the material's language is left out.
  const sys = ai.aiDocSystem('official-document', false, undefined, '', { form: 'kr' });
  assert.doesNotMatch(sys, /Write in the same language as the material/);
  assert.match(sys, /끝\./);
  assert.match(ai.aiDocSystem('official-document', false, undefined, '', { form: 'none' }), /Write in the same language as the material/);
  // Researchers, engineers and physicians: the regional form only for the language, the calendar and the notation.
  assert.match(ai.aiFormRule('research-proposal', { form: 'jp' }), /only for the language, the calendar and the dates, and the notation/);
  // A template keeps only the order of the parts.
  assert.match(ai.aiFormRule('lab-notebook', { form: 'jp' }), /take only the order of the parts/);
  // IR groups: the market chosen replaces the inference.
  const ir = ai.aiDocSystem('annual-filing', false, undefined, '', { market: 'us' });
  assert.match(ir, /The market is United States: follow it/);
  assert.equal(ai.aiFormRule('annual-filing', { market: 'auto' }), '');
  // Automatic: the profiles of the material's language in full, the others by name.
  const auto = ai.aiFormRule('official-document', { form: 'auto', material: 'これは市役所から住民への通知の下書きです。' });
  assert.match(auto, /公用文（施行文書）/);
  assert.doesNotMatch(auto, /Form: Germany/);
  assert.match(auto, /Germany \(DIN 5008:2020\)/);
  const en = ai.aiFormRule('business-letter', { form: 'auto', material: 'The company and the board of the trust will meet to discuss the terms of the lease and the plan.' });
  assert.match(en, /Form: United States/);
  assert.match(en, /Form: United Kingdom/);
  assert.doesNotMatch(en, /Form: Ireland/);
  assert.equal(ai.aiFormGuessLang('Привіт, це лист від громадської організації. Їхні пропозиції є тут.'), 'uk');
  assert.equal(ai.aiFormGuessLang('สวัสดีครับ นี่คือหนังสือราชการ'), 'th');
  // The citation style of a form, used when the style is Automatic.
  assert.equal(ai.aiFormCite('official-document', { form: 'cn' }), 'gb7714');
  assert.equal(ai.aiFormCite('business-letter', { form: 'tw' }), '');
});

test('Forms: the picker lists Automatic, No form, the default, pins, recent, then every form; search by aliases', () => {
  const p = { lang: 'ja', s: { ai: { ...ai.aiDefaults, formPinned: [], formRecent: [] } }, save() {} };
  let rows = ai.aiSiteItems(p, 'form', '');
  assert.deepEqual(rows.slice(0, 3).map(r => r.id), ['auto', 'none', 'jp']);
  p.s.ai.docForm = 'de'; p.s.ai.formRecent = ['de', 'cn'];
  rows = ai.aiSiteItems(p, 'form', '');
  assert.deepEqual(rows.slice(0, 2).map(r => [r.id, r.section]), [['de', 'default'], ['cn', 'recent']]);
  for (const [q, id] of [['GB/T 9704', 'cn'], ['红头文件', 'cn'], ['Germany', 'de'], ['ドイツ', 'de'], ['Padrão Ofício', 'br'], ['реквизиты', 'ru']]) assert.equal(ai.aiSiteItems(p, 'form', q)[0]?.id, id, q);
  // Up to 10 pins.
  for (const f of ai.AI_FORMS.slice(0, 12)) ai.aiSiteTogglePin(p, 'form', f.id);
  assert.equal(p.s.ai.formPinned.length, 10);
  // Markets: Automatic and the five markets of the IR groups.
  assert.deepEqual(ai.AI_MARKET_SITES.map(v => v.id), ['auto', 'jp', 'us', 'gb', 'cn', 'kr']);
  // The default of the settings is marked on the button.
  assert.ok(ai.aiFormLabel(p, 'de').startsWith('ドイツ') && ai.aiFormLabel(p, 'de').includes('既定'));
  assert.equal(ai.aiFormLabel(p, 'cn'), '中国');
});
