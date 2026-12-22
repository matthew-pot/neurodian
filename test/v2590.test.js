// Tests for 2.59.0: Make a schedule (first stage): holidays, the calendar, the checks of the model's answer, the Markdown.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const M = require('../main.js');
const S = M.scheduleInternals, ai = M.aiInternals;
const bundled = S.schHolBundled();
const P = (lang = 'ja', extra = {}) => ({ lang, s: { ai: {} }, save() {}, manifest: { dir: '.obsidian/plugins/note-cli' }, app: { vault: { configDir: '.obsidian', adapter: { read: async () => { throw new Error('none'); }, write: async () => {} }, getAbstractFileByPath: () => null } }, ...extra });
const hol = (o, from, to, fixes) => S.schHolidaysFrom(bundled, { types: ['public'], lang: 'en', ...o }, from, to, fixes);
const opt = o => ({ format: 'calendar', from: '2027-01-01', to: '2027-01-31', ws: 1, country: 'JP', holUse: 'avoid', closed: [0, 6], work: ['09:00', '18:00'], brk: ['12:00', '13:00'], slot: 30, clock: '24', plan: 'forward', ...o });
const cal = (o, h) => S.schCalendarOf(o, h || hol({ country: o.country }, o.from, o.to), { version: bundled.version });

test('2.59.0: holidays from the rules in main.js: substitute holiday, regions, US and Easter', () => {
  const jp = hol({ country: 'JP' }, '2027-03-01', '2027-03-31');
  assert.ok(jp.has('2027-03-21'), 'the vernal equinox, in Japan time');
  assert.equal(jp.get('2027-03-22')[0].type, 'public', 'the substitute holiday of 2027 (the equinox is a Sunday)');
  assert.equal(jp.get('2027-03-22')[0].src, 'bundled');
  assert.equal(jp.get('2027-03-22')[0].version, bundled.version);
  assert.ok(hol({ country: 'DE', state: 'BY' }, '2027-05-27', '2027-05-27').has('2027-05-27'), 'Corpus Christi in Bavaria');
  assert.ok(!hol({ country: 'DE', state: 'BE' }, '2027-05-27', '2027-05-27').has('2027-05-27'), 'not in Berlin');
  assert.ok(hol({ country: 'US' }, '2027-11-01', '2027-11-30').has('2027-11-25'), 'Thanksgiving, fourth Thursday of November');
  const de = hol({ country: 'DE' }, '2027-03-01', '2027-04-30');
  assert.ok(de.has('2027-03-26') && de.has('2027-03-29'), 'Good Friday and Easter Monday, counted from Easter');
  // Names in the language of Obsidian; the country's when the data has none.
  assert.match(S.schHolidaysFrom(bundled, { country: 'JP', types: ['public'], lang: 'ja' }, '2027-01-01', '2027-01-01').get('2027-01-01')[0].name, /元日/);
  assert.match(S.schHolidaysFrom(bundled, { country: 'DE', types: ['public'], lang: 'ja' }, '2027-01-01', '2027-01-01').get('2027-01-01')[0].name, /Neujahr/);
});

test('2.59.0: fetched rules go through the same calculation, and are used only when every check passes', () => {
  const text = d => JSON.stringify(d);
  const newer = { ...bundled, version: '2099-01-01' };
  const ok = S.schHolAccept(text(newer), { bundled });
  assert.equal(ok.ok, true);
  assert.ok(S.schHolidaysFrom(ok.data, { country: 'JP', types: ['public'] }, '2027-03-22', '2027-03-22').has('2027-03-22'));
  assert.equal(S.schHolAccept('{not json', { bundled }).why, 'badJson');
  assert.equal(S.schHolAccept(text({ version: '2099-01-01', holidays: {} }), { bundled }).why, 'badJson');
  assert.equal(S.schHolAccept(text(bundled), { bundled }).why, 'notNewer');
  assert.equal(S.schHolAccept(text(newer), { bundled, current: '2099-02-01' }).why, 'notNewer');
  const few = { ...newer, holidays: Object.fromEntries(Object.entries(bundled.holidays).slice(0, 100)) };
  assert.equal(S.schHolAccept(text(few), { bundled }).why, 'fewCountries');
  const noJp = { ...newer, holidays: { ...bundled.holidays, JP: { ...bundled.holidays.JP, days: {} } } };
  const r = S.schHolAccept(text(noJp), { bundled });
  assert.equal(r.why, 'noPublic');assert.equal(r.country, 'JP');
  assert.equal(S.schHolAccept(text(newer) + ' '.repeat(5 * 1024 * 1024), { bundled }).why, 'tooBig');
});

test('2.59.0: when fetching fails: the saved rules, then those in main.js', async () => {
  const newer = { ...bundled, version: '2099-01-01' };
  // Saved rules newer than those in main.js are used.
  let p = P('ja', { s: { ai: { schedule: { hol: { version: '2099-01-01' } } } } });
  p.app.vault.adapter.read = async () => JSON.stringify(newer);
  assert.equal((await S.schHolData(p)).src, 'remote');
  // Nothing can be fetched: what was in use stays.
  const r = await S.schHolUpdate(p, { fetch: async () => null });
  assert.equal(r.why, 'fetch');assert.equal((await S.schHolData(p)).src, 'remote');
  // The saved file cannot be read: the rules in main.js.
  p = P('ja', { s: { ai: { schedule: { hol: { version: '2099-01-01' } } } } });
  assert.equal((await S.schHolData(p)).src, 'bundled');
  // jsDelivr fails, unpkg answers with newer rules: they are saved and used.
  p = P('ja');let saved = null;p.app.vault.adapter.write = async (f, t) => { saved = t; };
  const urls = [];
  const u = await S.schHolUpdate(p, { fetch: async url => { urls.push(url); return /unpkg/.test(url) ? JSON.stringify(newer) : null; } });
  assert.equal(u.ok, true);assert.ok(saved);assert.equal((await S.schHolData(p)).version, '2099-01-01');
  assert.deepEqual(urls, ['https://cdn.jsdelivr.net/npm/date-holidays@' + S.SCH_HOL_PKG.major + '/data/holidays.json', 'https://unpkg.com/date-holidays@' + S.SCH_HOL_PKG.major + '/data/holidays.json']);
});

test('2.59.0: the note of corrections comes first: +, -, a country and region, bad lines', () => {
  const f = S.schHolFixes('---\ntags: x\n---\n# notes\n+ 2027-12-29 Year-end\n- 2027-03-22\n+ DE-BY 2027-08-15 Mariä Himmelfahrt\nnot a line\n+ 2027-02-30 no such day\n');
  assert.deepEqual(f.bad, [8, 9]);
  const jp = hol({ country: 'JP' }, '2027-01-01', '2027-12-31', f);
  assert.ok(!jp.has('2027-03-22'));
  assert.equal(jp.get('2027-12-29')[0].src, 'user');
  assert.ok(!jp.has('2027-08-15'), 'a correction for DE-BY only');
  assert.equal(hol({ country: 'DE', state: 'BY' }, '2027-08-15', '2027-08-15', f).get('2027-08-15').at(-1).name, 'Mariä Himmelfahrt');
  assert.ok(!hol({ country: 'DE', state: 'BE' }, '2027-08-15', '2027-08-15', f).has('2027-08-15'));
});

test('2.59.0: periods, the week start and the calendar table', () => {
  assert.deepEqual(S.schPeriod({ unit: 'week', start: '2026-12-31', ws: 1 }), { from: '2026-12-28', to: '2027-01-03' }, 'a week across the year');
  assert.deepEqual(S.schPeriod({ unit: 'month', start: '2028-02-10', months: 1 }), { from: '2028-02-01', to: '2028-02-29' }, 'a leap February');
  assert.deepEqual(S.schPeriod({ unit: 'month', start: '2027-11-05', months: 3 }), { from: '2027-11-01', to: '2028-01-31' });
  assert.deepEqual(S.schPeriod({ unit: 'quarter', start: '2027-05-20' }), { from: '2027-04-01', to: '2027-06-30' });
  assert.equal(S.schPeriod({ unit: 'custom', start: '2027-01-01', end: '2028-01-02' }).error, 'schTooLong');
  assert.equal(S.schPeriod({ unit: 'custom', start: '2027-01-01', end: '2027-12-31' }).to, '2027-12-31');
  assert.equal(S.schPeriod({ unit: 'custom', start: '2027-02-01', end: '2027-01-01' }).error, 'schEndBefore');
  assert.equal(S.schWeekStart({ lang: 'ja' }, 'auto'), 0);
  assert.equal(S.schWeekStart({ lang: 'de' }, 'auto'), 1);
  assert.equal(S.schWeekStart({ lang: 'de' }, '6'), 6);
  // English words with ISO dates: not the week of the United States.
  assert.equal(S.schWeekStart({ lang: 'en', locale: 'en-001-x-iso' }, 'auto'), 1);
  assert.equal(S.schWeekStart({ lang: 'en', locale: 'en' }, 'auto'), 0);
  // The first country of the holidays: none when the language names no country.
  for (const [locale, region] of [['en', 'US'], ['en-GB', 'GB'], ['ja', 'JP'], ['ru-UA', 'UA'], ['en-001', ''], ['en-001-x-iso', '']]) assert.equal(S.schRegionOf({ lang: 'en', locale }), region, locale);
  // November 2026 starts on a Sunday: Monday first, six empty cells before it.
  const o = opt({ from: '2026-11-01', to: '2026-11-30', country: '' });
  const md = S.schCalendarMd(P('ja'), o, cal(o, new Map()), []);
  assert.match(md, /### 2026年11月/);
  assert.match(md, /\| 月 \| 火 \| 水 \| 木 \| 金 \| 土 \| 日 \|/);
  assert.match(md, /\n\|  \|  \|  \|  \|  \|  \| 1 \|\n/);
  // Sunday first: 1 is the first cell.
  const md0 = S.schCalendarMd(P('ja'), { ...o, ws: 0 }, cal(o, new Map()), []);
  assert.match(md0, /\| 日 \| 月 \|/);assert.match(md0, /\n\| 1 \| 2 \|/);
  // Holidays in bold; February 2028 has 29 days.
  const j = opt({ from: '2027-01-01', to: '2027-01-31' });
  assert.match(S.schCalendarMd(P('en'), j, cal(j), []), /11<br>\*\*Coming of Age Day\*\*/);
  const f = opt({ from: '2028-02-01', to: '2028-02-29', country: '' });
  assert.match(S.schCalendarMd(P('en'), f, cal(f, new Map()), []), /\| 29 \|/);
});

test('2.59.0: Markdown: | escaped, more than three items folded, estimated items marked', () => {
  const o = opt({ from: '2027-01-01', to: '2027-01-31', country: '' });
  const items = [1, 2, 3, 4, 5].map(i => ({ id: 't' + i, title: 'A|B ' + i, date: '2027-01-12', endDate: '', estimated: i === 1 }));
  const md = S.schCalendarMd(P('ja'), o, cal(o, new Map()), items);
  assert.match(md, /A\\\|B 1（推定）<br>A\\\|B 2<br>A\\\|B 3<br>他2件/);
  assert.match(md, /\n- 1月12日（火）: A\|B 1（推定）、A\|B 2、A\|B 3、A\|B 4、A\|B 5/);
  assert.equal(S.schCell('a|b\nc'), 'a\\|b c');
  // Sentences of AI are joined as they are, phrases with 、; a reason loses its last 。 inside the parentheses.
  assert.equal(S.schJoin({ lang: 'ja' }, ['Aにした。', 'Bにした', 'C']), 'Aにした。Bにした、C');
  assert.equal(S.schJoin({ lang: 'en' }, ['A.', 'B', 'C']), 'A. B; C');
  assert.equal(S.schReason('繰り返しのため。'), '繰り返しのため');
});

test('2.59.0: Mermaid: names without : # ;, days without work listed one by one, dependencies', () => {
  const o = opt({ format: 'gantt', from: '2027-01-04', to: '2027-01-31' });
  const c = cal(o);
  const items = [
    { id: 't1', title: 'Quote: draft #1; v2', section: 'Prep', date: '2027-01-08', durationDays: 3, dependsOn: [], estimated: true },
    { id: 't2', title: 'Decide', section: 'Prep', date: '', durationDays: 1, dependsOn: ['t1'] }
  ];
  const md = S.schGanttMd(P('ja'), o, c, items, '引っ越し: 準備');
  assert.match(md, /title 引っ越し： 準備/);
  assert.match(md, /Quote： draft ＃1； v2（推定） :t1, 2027-01-08, 3d/);
  assert.match(md, /Decide :t2, after t1, 1d/);
  // 9 and 10 are the weekend, 11 Coming of Age Day; the plan of t1 runs 8, 12, 13, and t2 is on the 14th.
  assert.match(md, /excludes 2027-01-09, 2027-01-10, 2027-01-11\b/);
  assert.doesNotMatch(md, /weekends/);
  const plan = S.schGanttPlan(items, o, c);
  assert.deepEqual(plan.get('t1'), { start: '2027-01-08', end: '2027-01-13' });
  assert.deepEqual(plan.get('t2'), { start: '2027-01-14', end: '2027-01-14' });
  // Back from the deadline (the end of the period): t2 ends on the last work day, t1 before it.
  const back = S.schGanttPlan(items.map(x => ({ ...x, date: '' })), { ...o, plan: 'backward' }, c);
  assert.deepEqual(back.get('t2'), { start: '2027-01-29', end: '2027-01-29' });
  assert.deepEqual(back.get('t1'), { start: '2027-01-26', end: '2027-01-28' });
  assert.match(S.schGanttMd(P('en'), { ...o, plan: 'backward' }, c, items.map(x => ({ ...x, date: '' })), ''), /Decide :t2, 2027-01-29, 1d/);
});

test('2.59.0: each rule of 7.3 is found', () => {
  const o = opt({ format: 'table', from: '2027-01-11', to: '2027-01-15' });
  const c = cal(o);
  const it = x => ({ id: 'x', title: 'X', section: '', date: '2027-01-12', endDate: '', startTime: '10:00', endTime: '11:00', allDay: false, durationDays: 1, dependsOn: [], fixed: false, estimated: false, priority: '', note: '', ...x });
  const codes = items => S.schCheck({ items }, o, c).map(p => p.code);
  assert.deepEqual(codes([it({})]), []);
  assert.deepEqual(codes([it({ date: '2027/01/12' })]), ['shape']);
  assert.deepEqual(codes([it({ startTime: '' })]), ['shape']);
  assert.deepEqual(codes([it({ date: '2027-01-20' })]), ['period']);
  assert.deepEqual(codes([it({ date: '2027-01-11' })]), ['off'], 'Coming of Age Day');
  assert.deepEqual(codes([it({ date: '2027-01-11', fixed: true })]), [], 'a fixed date stays');
  assert.deepEqual(codes([it({ startTime: '12:30', endTime: '13:30' })]), ['hours'], 'the break');
  assert.deepEqual(codes([it({ startTime: '17:30', endTime: '19:00' })]), ['hours']);
  assert.deepEqual(codes([it({}), it({ id: 'y', startTime: '10:30', endTime: '11:30' })]), ['overlap']);
  const both = S.schCheck({ items: [it({ fixed: true }), it({ id: 'y', fixed: true, startTime: '10:30', endTime: '11:30' })] }, o, c);
  assert.equal(both.length, 1);assert.equal(both[0].fixed2, true);
  assert.deepEqual(codes([it({ dependsOn: ['nope'] })]), ['dep']);
  assert.deepEqual(codes([it({ dependsOn: ['y'] }), it({ id: 'y', startTime: '14:00', endTime: '15:00', dependsOn: ['x'] })]).sort(), ['dep', 'dep']);
  assert.deepEqual(S.schCheck({ items: [it({}), it({ id: 'y', startTime: '11:05', endTime: '12:00' })] }, { ...o, gap: 10 }, c).map(p => p.code), ['overlap'], 'the gap between items');
});

test('2.59.0: asked again once with what was wrong; still wrong: set apart to check', async () => {
  const o = opt({ format: 'timeline', from: '2027-01-11', to: '2027-01-15' });
  const c = cal(o);
  const good = { id: 't1', title: 'Good', section: '', date: '2027-01-12', endDate: '', startTime: '09:00', endTime: '10:00', allDay: false, durationDays: 1, dependsOn: [], fixed: false, estimated: true, priority: '', note: '' };
  const bad = { ...good, id: 't2', title: 'On a holiday', date: '2027-01-11' };
  const answer = { title: 'T', items: [good, bad], unscheduled: [{ title: 'Every Monday meeting', reason: 'repeats' }], assumptions: ['Good takes an hour'] };
  let calls = [];
  const r = await S.schAsk(o, c, 'material', async req => { calls.push(req); return answer; }, '2027-01-08');
  assert.equal(calls.length, 2, 'asked once more, and only once');
  assert.match(calls[1].stdin, /<problems>[\s\S]*t2 "On a holiday": it is on a holiday/);
  assert.match(calls[0].stdin, /<workdays>\n2027-01-12 Tue\n/);
  assert.doesNotMatch(calls[0].stdin, /<workdays>[^<]*2027-01-11/);
  assert.match(calls[0].stdin, /2027-01-11 Mon Coming of Age Day \(no work\)/);
  assert.deepEqual(r.items.map(x => x.id), ['t1']);
  assert.deepEqual(r.review.map(x => x.code), ['off']);
  const md = S.schMarkdown(P('ja'), o, c, r);
  assert.match(md, /^> \[!info\] スケジュール\n> 期間: 2027-01-11〜2027-01-15 ／ 休祝日: 日本\n> 推測した内容: Good takes an hour\n> 祝日はルールによる計算/);
  assert.match(md, /### 1月12日（火）\n- 09:00–10:00 Good（推定）/);
  assert.match(md, /#### 未配置\n- Every Monday meeting（repeats）/);
  assert.match(md, /#### 要確認\n- On a holiday（休祝日・定休日）/);
  // Right the first time: one call.
  calls = [];
  await S.schAsk(o, c, 'material', async req => { calls.push(req); return { ...answer, items: [good] }; }, '2027-01-08');
  assert.equal(calls.length, 1);
});

test('2.59.0: the schedule table and the timeline', () => {
  const o = opt({ format: 'table', from: '2027-01-11', to: '2027-01-12', work: ['09:00', '11:00'] });
  const c = cal(o);
  const items = [{ id: 'a', title: '見積書', date: '2027-01-12', startTime: '09:00', endTime: '10:30', estimated: false }];
  const md = S.schTableMd(P('ja'), o, c, items);
  assert.match(md, /\| 時刻 \| 1\/11（月） Coming of Age Day \| 1\/12（火） \|/);
  assert.match(md, /\| 09:00 \|  \| 見積書 \|\n\| 09:30 \|  \| ↓ \|\n\| 10:00 \|  \| ↓ \|\n\| 10:30 \|  \|  \|/);
  assert.match(S.schTableMd(P('en'), { ...o, clock: '12' }, c, items), /\| 9:00 AM \|/);
});

test('2.59.0: the action, its menu entry, emoji, and what each format shows', () => {
  const a = ai.aiAction('ai-schedule');
  assert.ok(a && a.schedulePicker && a.execute);
  assert.equal(ai.AI_MENU_EMOJI['ai-schedule'], '📅');
  assert.ok(ai.AI_MENU_DEFAULT.includes('ai-schedule'));
  assert.equal(ai.aiTuneInWindow(a), true);
  assert.deepEqual(S.SCH_FORMATS, ['calendar', 'table', 'gantt', 'timeline']);
  assert.deepEqual(S.SCH_SHOWS.work, ['table', 'timeline']);
  assert.deepEqual(S.SCH_SHOWS.slot, ['table']);
  assert.ok(!S.SCH_SHOWS.weekStart.includes('timeline'));
  // Labels have no trailing ellipsis; every language has every text.
  const t = require('../tools/text/aiTextSchedule.json');
  assert.ok(!/…$/.test(t.ja.schedule));
  for (const [lang, v] of Object.entries(t)) assert.deepEqual(Object.keys(v), Object.keys(t.en), lang);
  for (const [lang, v] of Object.entries(t)) for (const [k, s] of Object.entries(t.en)) for (const ph of s.match(/\{\w+\}/g) || []) assert.ok(v[k].includes(ph), lang + ' ' + k + ' ' + ph);
  // No rokuyō anywhere.
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  assert.doesNotMatch(src.slice(src.indexOf('// ---- Make a schedule')), /rokuyo|六曜.*(?:先勝|大安)/i);
});

test('2.59.0: a whole run, the model mocked: Markdown at the cursor', async () => {
  const p = P('ja');
  const ctx = { plugin: p, file: { path: 'a.md' }, callCli: async () => ({ title: 'T', items: [{ id: 't1', title: '準備', section: '', date: '2027-01-12', endDate: '', startTime: '', endTime: '', allDay: true, durationDays: 1, dependsOn: [], fixed: false, estimated: false, priority: '', note: '' }], unscheduled: [], assumptions: [] }) };
  const r = await S.schExecute('', ctx, { ...opt({}), source: 'sel', input: '1/12 準備', out: 'cursor' });
  assert.equal(r.kind, 'write');
  assert.match(r.markdown, /### 2027年1月/);
  assert.match(r.markdown, /12<br>準備/);
  assert.match(r.markdown, /祝日データ: date-holidays \d{4}-\d\d-\d\d（CC BY-SA 4\.0）/);
});
