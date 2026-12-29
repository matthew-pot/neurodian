// Tests for Manage tasks (specification rev. P, 5.17; 2.12.16). Run: node --test test/*.test.js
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
const K = main.tasksInternals, ai = main.aiInternals;
const plugin = (tasks = {}, lang = 'en') => ({ s: { ai: { tasks } }, lang, save() {} });
const TODAY = new Date(2026, 11, 8); // a Tuesday
const today = '2026-12-08';
// The clock stands at noon of that day: what is reviewed or carried over takes the date from it.
test.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 8, 12) });

// What AI returns, run through the plugin's checks (5.17.5).
function made(p, id, material, items, extra = {}) {
  const st = K.tkNormalize(p, id, { items: items.map((x, i) => ({ ref: 't' + (i + 1), source: x.text, ...x })), lang: extra.lang || 'en', unsure: extra.unsure || [] }, material, K.tkS(p), TODAY);
  st.today = today;
  return st;
}
const tableOf = (md, n = 0) => {
  const lines = md.split('\n'), blocks = K.tkBlocks(lines);
  return blocks[0].tables[n];
};

// A small editor: the text, the cursor and the selection, and edits as Obsidian's transaction makes them.
class Editor {
  constructor(text, line = 0, sel = null) { this.text = text; this.cur = { line, ch: 0 }; this.sel = sel; this.undo = 0; }
  getValue() { return this.text; }
  getLine(n) { return this.text.split('\n')[n] ?? ''; }
  getCursor() { return this.cur; }
  getSelection() { return this.sel || ''; }
  listSelections() { return [{ anchor: this.cur, head: this.cur }]; }
  posToOffset(pos) { const l = this.text.split('\n'); let o = 0; for (let i = 0; i < pos.line; i++) o += l[i].length + 1; return o + pos.ch; }
  offsetToPos(o) { const before = this.text.slice(0, o).split('\n'); return { line: before.length - 1, ch: before.at(-1).length }; }
  transaction(tx) {
    this.undo++;
    const ch = tx.changes.map(c => ({ a: this.posToOffset(c.from), b: this.posToOffset(c.to || c.from), t: c.text })).sort((x, y) => y.a - x.a);
    for (const c of ch) this.text = this.text.slice(0, c.a) + c.t + this.text.slice(c.b);
  }
}

// ---------- Menu (5.17.1) ----------
test('Menu: right after Structure the note, in the default and in a saved order', () => {
  const p = plugin();
  p.s.ai.menu = undefined;
  const list = ai.aiMenuLayout(p);
  // 2.32.0: Add detail and Tidy up come first, right after Structure the note.
  assert.deepEqual(list.slice(list.indexOf('ai-structure'), list.indexOf('ai-structure') + 4), ['ai-structure', 'ai-elaborate', 'ai-tidy', 'ai-tasks']);
  // A saved order where Structure the note was moved: it follows it there.
  const q = plugin(); q.s.ai.menuMoves = 9;
  q.s.ai.menu = ['ai-structure', 'ai-prompt', '|', 'ai-translate', 'ai-tags-links'];
  const l2 = ai.aiMenuLayout(q);
  assert.deepEqual(l2.slice(l2.indexOf('ai-structure'), l2.indexOf('ai-structure') + 4), ['ai-structure', 'ai-elaborate', 'ai-tidy', 'ai-tasks']);
  const J = main.revjInternals;
  assert.ok(!J.ND_SEL_ACTIONS.includes('ai-tasks'));
  for (const k of Object.keys(J.ND_EMBED_MENU)) assert.ok(!J.ND_EMBED_MENU[k].includes('ai-tasks'), k);
  assert.equal(ai.aiAction('ai-tasks').routable, true);
});

test('Menu: 15 methods in 4 groups, and no trade-marked names anywhere', () => {
  assert.equal(K.TK_IDS.length, 15);
  assert.deepEqual([...new Set(K.TK_METHODS.map(m => m.cat))], ['capture', 'priority', 'plan', 'progress']);
  // MIT is matched in capitals only: the German word “mit” is not the trade mark.
  const bad = { test: s => /\b(GTD|Bullet Journal|BuJo|Agile Results|Kanban Tool|Kanban Method|Eat That Frog)\b/i.test(s) || /\bMITs?\b/.test(s) || /\bPARA\b/.test(s) };
  for (const lang of Object.keys(ai.aiText)) {
    const p = plugin({}, lang);
    for (const id of K.TK_IDS) {
      for (const s of [K.tkName(p, id), K.tkAbout(p, id), K.tkLong(p, id), K.tkBuild(p, K.tkEmptyState(p, id))]) assert.ok(!bad.test(s), lang + ' ' + id + ': ' + s);
    }
  }
  for (const id of K.TK_IDS) assert.ok(!bad.test(id));
});

test('Menu: every language has every text, and the one-line descriptions fit', () => {
  const en = ai.aiText.en, keys = Object.keys(en).filter(k => k === 'tasks' || k.startsWith('tk'));
  assert.ok(keys.length > 150);
  const cjk = new Set(['ja', 'ko', 'zh-CN', 'zh-TW']);
  for (const [lang, t] of Object.entries(ai.aiText)) {
    for (const k of keys) assert.ok(typeof t[k] === 'string' && t[k].length > 0, lang + ' ' + k);
    const p = plugin({}, lang);
    for (const id of K.TK_IDS) {
      const a = K.tkAbout(p, id);
      assert.ok([...a].length <= (cjk.has(lang) ? 25 : 55), lang + ' ' + id + ' (' + [...a].length + '): ' + a);
    }
    for (const k of keys.filter(k => k.startsWith('tkUAbout_'))) assert.ok([...t[k]].length <= (cjk.has(lang) ? 25 : 55), lang + ' ' + k + ': ' + t[k]);
  }
});

test('Menu: the name and the description, with a hidden separator for native menus', () => {
  const t = K.tkTitle('Ivy Lee method', 'Rank tomorrow');
  assert.equal(t, 'Ivy Lee method — Rank tomorrow');
});

// ---------- Empty tables (5.17.4) ----------
test('Empty tables: columns, rows, heading and comment of every method, in every language', () => {
  const rows = { 'brain-dump': 20, ztd: 10, 'closed-list': 5, abcde: 10, moscow: 12, pareto: 10, 'eat-the-frog': 6, 'top-tasks': 3, 'ivy-lee': 6, 'one-three-five': 9, wbs: 6, gantt: 5, kanban: 5 };
  for (const lang of Object.keys(ai.aiText)) {
    const p = plugin({}, lang);
    for (const id of K.TK_IDS) {
      const md = K.tkBuild(p, K.tkEmptyState(p, id)), lines = md.split('\n');
      assert.match(lines[0], new RegExp('^%% neurodian-tasks:' + id + ':\\d{4}-\\d{2}-\\d{2}( n=\\d+)? %%$'));
      assert.ok(lines[1].startsWith('**' + ai.aiT(p, 'tkM_' + id)), lang + ' ' + id);
      const b = K.tkBlocks(lines)[0];
      assert.equal(b.id, id);
      if (rows[id]) assert.equal(b.tables[0].rows.length, rows[id], lang + ' ' + id);
    }
  }
  const p = plugin();
  assert.match(K.tkBuild(p, K.tkEmptyState(p, 'ivy-lee')), /ivy-lee:\d{4}-\d{2}-\d{2} %%/);
  assert.equal(K.tkBlocks(K.tkBuild(p, K.tkEmptyState(p, 'ztd')).split('\n'))[0].tables.length, 3);
  assert.equal(K.tkBlocks(K.tkBuild(p, K.tkEmptyState(p, 'wbs')).split('\n'))[0].tables[0].rows.map(r => r[0]).join(' '), '1 1.1 1.2 2 2.1 2.2');
});

test('Empty tables: written in place of an empty line, below a line with text, and nothing is sent', () => {
  const p = plugin();
  const e = new Editor('# Plan\n\n', 1);
  K.tkWriteEmpty(p, e, 'ivy-lee');
  assert.match(e.text, /^# Plan\n%% neurodian-tasks:ivy-lee/);
  assert.equal(e.undo, 1);
  const f = new Editor('Some text\nmore\n\nnext', 0);
  K.tkWriteEmpty(p, f, 'top-tasks');
  assert.match(f.text, /^Some text\nmore\n\n%% neurodian-tasks:top-tasks[^]*\n\nnext$/);
});

// ---------- Limits (5.17.5) ----------
test('Limits: AI returns more than the method allows; the rest is over the limit', () => {
  const p = plugin(), mat = 'a1 b2 c3 d4 e5 f6 g7 h8';
  const items = mat.split(' ').map(t => ({ text: t }));
  let st = made(p, 'top-tasks', mat, items);
  let md = K.tkBuild(p, st);
  assert.equal(tableOf(md).rows.length, 3);
  assert.match(md, /> \[!note\]- Other tasks\n> - d4\n/);
  st = made(p, 'ivy-lee', mat, items);
  md = K.tkBuild(p, st);
  assert.equal(tableOf(md).rows.length, 6);
  assert.match(md, /\*\*Not on this list\*\*\n- g7\n- h8/);
  // ZTD: the most important tasks of today.
  st = made(p, 'ztd', mat, items.map(x => ({ ...x, class: 'list', pick: 'top' })));
  md = K.tkBuild(p, st);
  assert.equal(K.tkBlocks(md.split('\n'))[0].tables[2].rows.length, 3);
  assert.match(md, /Not among today's most important tasks\*\*\n- d4/);
  // Eat the frog: one frog, even when AI marks more.
  st = made(p, 'eat-the-frog', mat, items.map(x => ({ ...x, frog: true })));
  md = K.tkBuild(p, st);
  assert.equal(tableOf(md).rows.filter(r => r[0] === '🐸').length, 1);
  // 1-3-5: slots of each size; the rest is for another day, empty slots stay empty.
  st = made(p, 'one-three-five', mat, items.map((x, i) => ({ ...x, class: i < 3 ? 'big' : 'small' })));
  md = K.tkBuild(p, st);
  const t = tableOf(md);
  assert.equal(t.rows.length, 9);
  assert.equal(t.rows.filter(r => r[1]).length, 1 + 5);
  assert.match(md, /\*\*Not today\*\*\n- b2\n- c3/);
});

test('Limits: the numbers of the settings, and the heading says they were changed', () => {
  const p = plugin({ ivyN: 7, topN: 1, n135: [2, 2, 2] });
  const mat = 'a1 b2 c3 d4 e5 f6 g7 h8', items = mat.split(' ').map(t => ({ text: t }));
  let md = K.tkBuild(p, made(p, 'ivy-lee', mat, items));
  assert.equal(tableOf(md).rows.length, 7);
  assert.match(md.split('\n')[1], /^\*\*Ivy Lee method \(7 tasks\)\*\* · /);
  md = K.tkBuild(p, made(p, 'top-tasks', mat, items));
  assert.equal(tableOf(md).rows.length, 1);
  md = K.tkBuild(p, K.tkEmptyState(p, 'one-three-five'));
  assert.equal(tableOf(md).rows.length, 6);
  assert.match(md, /\(2-2-2\)/);
  assert.match(K.tkAbout(p, 'ivy-lee'), /7 tasks/);
  const j = plugin({ ivyN: 7 }, 'ja');
  assert.match(K.tkBuild(j, K.tkEmptyState(j, 'ivy-lee')).split('\n')[1], /^\*\*アイビー・リー・メソッド（7件）\*\* · /);
  // Out of range: the default.
  assert.equal(K.tkN({ ivyN: 99 }, 'ivyN'), 10);
  assert.equal(K.tkN({ ivyN: 'x' }, 'ivyN'), 6);
});

// ---------- Checks (5.17.5) ----------
test('Checks: a row whose text is not in the material is left out; proposed rows only in a WBS', () => {
  const p = plugin(), mat = 'Send the quote by Friday\nCall Sam';
  let st = made(p, 'top-tasks', mat, [{ text: 'Send the quote' , source: 'Send the quote by Friday' }, { text: 'Book a flight', source: 'Book a flight' }, { text: 'Hire', source: '', proposed: true }]);
  assert.equal(st.items.length, 1);
  assert.equal(st.dropped, 2);
  st = made(p, 'wbs', mat, [{ text: 'Quote', source: 'Send the quote by Friday' }, { text: 'Review it', source: '', proposed: true, parent: 't1' }]);
  assert.equal(st.items.length, 2);
  const md = K.tkBuild(p, st);
  assert.match(md, /\| 1\.1 \| Review it \(proposed\) \|/);
});

test('Checks: classes other than the method’s are not sorted; dates and numbers only from the material', () => {
  const p = plugin(), mat = 'Fix the bug (2 hours) by tomorrow\nWrite docs';
  const st = made(p, 'moscow', mat, [{ text: 'Fix the bug', class: 'must' }, { text: 'Write docs', class: 'urgent' }]);
  assert.equal(st.items[1].cls, '');
  assert.match(K.tkBuild(p, st), /\*\*Could not be sorted\*\*\n- Write docs/);
  const s2 = made(p, 'gantt', mat, [{ text: 'Fix the bug', dueText: 'tomorrow', durationText: '5 days' }]);
  assert.equal(s2.items[0].due, '2026-12-09');
  assert.equal(s2.items[0].durationText, '', '“5 days” is not in the material');
  const s3 = made(p, 'kanban', mat, [{ text: 'Fix the bug', class: 'Doing' }, { text: 'Write docs', class: 'Waiting' }]);
  assert.deepEqual(s3.items.map(i => i.cls), ['Doing', '']);
  // Eat the frog: the frog is only ever as many as the settings say.
  const s4 = made(plugin({ frogs: 2 }), 'eat-the-frog', 'a b c', ['a', 'b', 'c'].map(t => ({ text: t, frog: true })));
  assert.equal(tableOf(K.tkBuild(plugin({ frogs: 2 }), s4)).rows.filter(r => r[0] === '🐸').length, 2);
});

test('Checks: words of the material missing from a brain dump give a warning', () => {
  const p = plugin(), mat = 'Budget review\nDentist appointment\nCall plumber\nRenew passport';
  const st = made(p, 'brain-dump', mat, [{ text: 'Budget review' }]);
  assert.ok(st.keep < 80);
  assert.match(ai.aiT(p, 'tkKeepLow', { n: st.keep }), /%/);
});

// ---------- Dates, numbers (5.17.4) ----------
test('Gantt: dates from words, starts after the task before, lengths, loops, and the unit of the bars', () => {
  const p = plugin(), today = '2026-12-08';
  const rows = [
    { ref: 'a', text: 'Design', startText: 'tomorrow', durationText: '3 days', after: [] },
    { ref: 'b', text: 'Build', after: ['a'], durationText: '2 days' },
    { ref: 'c', text: 'Test', startText: 'next Friday', dueText: '2026-12-21', after: [] },
    { ref: 'd', text: 'Ship', after: [] },
  ];
  const plan = K.tkGanttPlan(rows, today);
  assert.equal(plan.cycle, null);
  assert.deepEqual([rows[0].s, rows[0].e, rows[0].d], ['2026-12-09', '2026-12-11', 3]);
  assert.deepEqual([rows[1].s, rows[1].e], ['2026-12-12', '2026-12-13']);
  assert.deepEqual([rows[2].s, rows[2].e, rows[2].d], ['2026-12-18', '2026-12-21', 4]);
  assert.equal(rows[3].s, null);
  const g = K.tkGanttCols(rows, today, K.tkS(p));
  assert.equal(g.unit, 'day');
  assert.equal(g.cols.length, 13);
  const loop = [{ ref: 'a', text: 'A', after: ['b'] }, { ref: 'b', text: 'B', after: ['a'] }];
  assert.ok(K.tkGanttPlan(loop, today).cycle);
  // Weeks start on the day of the settings (Monday by default; here Saturday).
  const long = [{ ref: 'x', text: 'X', startText: '2026-12-08', dueText: '2027-02-20', after: [] }];
  K.tkGanttPlan(long, today);
  const s = K.tkS(plugin({ weekStart: 6 }));
  const w = K.tkGanttCols(long, today, s);
  assert.equal(w.unit, 'week');
  assert.equal(w.cols[0].from, '2026-12-05');
  assert.equal(new Date(2026, 11, 5).getDay(), 6);
  assert.match(w.cols[0].label, /^▼/);
  const m = K.tkGanttCols([{ ref: 'y', s: '2026-01-01', e: '2027-06-30' }], today, K.tkS(p));
  assert.equal(m.unit, 'month');
  assert.equal(K.tkWeekOf('2026-12-08', 5), '2026-12-04');
});

test('Gantt: the table with bars, unknown dates under it', () => {
  const p = plugin(), mat = 'Design from tomorrow for 3 days\nBuild after design, 2 days\nShip some day';
  const st = made(p, 'gantt', mat, [
    { text: 'Design', source: 'Design from tomorrow for 3 days', startText: 'tomorrow', durationText: '3 days' },
    { text: 'Build', source: 'Build after design, 2 days', after: ['t1'], durationText: '2 days' },
    { text: 'Ship', source: 'Ship some day' }]);
  const md = K.tkBuild(p, st), t = tableOf(md);
  assert.deepEqual(t.rows[1].slice(3, 7), ['2026-12-12', '2026-12-13', '2', '1']);
  assert.equal(t.rows[0].filter(c => c === '■').length, 3);
  assert.match(md, /\*\*No dates\*\*\n- Ship/);
});

test('Numbers: WBS numbers and totals, Pareto shares and stars, ABC numbers, 1-3-5 sizes from times', () => {
  const p = plugin();
  const items = [
    { ref: 'a', text: 'Site', parent: '', effortText: '' },
    { ref: 'b', text: 'Design', parent: 'a', effortText: '3 days' },
    { ref: 'c', text: 'Build', parent: 'a', effortText: '5 days' },
    { ref: 'd', text: 'Pages', parent: 'c', effortText: '' },
    { ref: 'e', text: 'Deep', parent: 'd', effortText: '' },
    { ref: 'f', text: 'Launch', parent: '', effortText: '' },
  ];
  const rows = K.tkWbsRows(items, 3);
  assert.deepEqual(rows.map(r => r.no), ['1', '1.1', '1.2', '1.2.1', '1.2.2', '2']);
  assert.equal(rows[0].effort, '8 days');
  const mat = 'Ads 500\nSEO 300\nEvents 100\nPrint 60\nRadio 40';
  const st = made(p, 'pareto', mat, mat.split('\n').map(l => ({ text: l.split(' ')[0], source: l, impactText: l.split(' ')[1] })));
  const t = tableOf(K.tkBuild(p, st));
  assert.deepEqual(t.rows.map(r => r[4]), ['50%', '80%', '90%', '96%', '100%']);
  assert.deepEqual(t.rows.map(r => r[5]), ['★', '★', '', '', '']);
  const st2 = made(p, 'pareto', 'a b c d e f g h i j', 'abcdefghij'.split('').map(x => ({ text: x, class: 'medium' })));
  const t2 = tableOf(K.tkBuild(p, st2));
  assert.equal(t2.rows.filter(r => r.at(-1) === '★').length, 2);
  const st3 = made(p, 'abcde', 'w x y z', [{ text: 'w', class: 'b' }, { text: 'x', class: 'a' }, { text: 'y', class: 'a' }, { text: 'z', class: 'c' }]);
  assert.deepEqual(tableOf(K.tkBuild(p, st3)).rows.map(r => r[0]), ['A-1', 'A-2', 'B-1', 'C-1']);
  assert.equal(K.tkMinutes('90分'), 90);
  assert.equal(K.tkMinutes('2 hours'), 120);
  const st4 = made(p, 'one-three-five', 'Report 3h\nEmail 10 min', [{ text: 'Report', source: 'Report 3h', effortText: '3h', class: 'small' }, { text: 'Email', source: 'Email 10 min', effortText: '10 min' }]);
  const t4 = tableOf(K.tkBuild(p, st4));
  assert.equal(t4.rows[0][1], 'Report');
  assert.equal(t4.rows[4][1], 'Email');
});

test('Eisenhower: urgency from the due date; only tasks without one are judged by AI', () => {
  const p = plugin(), mat = 'Pay rent by tomorrow\nPlan trip by 2027-03-01\nRead book\nOdd thing';
  const st = made(p, 'eisenhower', mat, [
    { text: 'Pay rent', source: 'Pay rent by tomorrow', dueText: 'tomorrow', important: true, urgent: false },
    { text: 'Plan trip', source: 'Plan trip by 2027-03-01', dueText: '2027-03-01', important: true, urgent: true },
    { text: 'Read book', important: false, urgent: true },
    { text: 'Odd thing', important: true, urgent: true }], { unsure: ['t4'] });
  const md = K.tkBuild(p, st);
  const t = tableOf(md);
  assert.match(t.rows[0][0], /Pay rent/);
  assert.match(t.rows[0][1], /Plan trip/);
  assert.match(t.rows[2][0], /Read book/);
  assert.match(md, /\*\*Could not be sorted\*\*\n- Odd thing/);
  assert.match(md, /Sorted by AI, not checked\./);
});

test('Cells: | and line breaks are escaped; done is read in many ways', () => {
  const p = plugin(), mat = 'a | b';
  const md = K.tkBuild(p, made(p, 'ivy-lee', mat, [{ text: 'a | b' }]));
  assert.match(md, /\| a \\\| b \|/);
  assert.deepEqual(K.tkCells('| a \\| b | c<br>d |'), ['a | b', 'c\nd']);
});

test('AI marks: without the check, the columns AI sorted say so', () => {
  const p = plugin({ confirm: false }), st = made(p, 'moscow', 'x', [{ text: 'x', class: 'must' }]);
  assert.match(K.tkBuild(p, st), /\| Category \(AI\) \| Item \| Reason \|/);
  assert.doesNotMatch(K.tkBuild(p, { ...st, confirmed: true }), /\(AI\)/);
});

test('Language: the material’s language for the columns', () => {
  const p = plugin();
  const st = made(p, 'ivy-lee', '見積書を送る', [{ text: '見積書を送る' }], { lang: 'ja' });
  assert.match(K.tkBuild(p, st), /\| 順 \| タスク \| 完了 \|/);
});

test('Generate: one call, the prompt names the method, the result is checked before writing', async () => {
  const p = plugin();
  let calls = 0, req = null;
  const call = async r => { calls++; req = r; return { items: [{ ref: 't1', text: 'Send quote', source: 'Send quote', done: false, class: 'a', reason: 'client waits' }], lang: 'en', unsure: [] }; };
  const r = await K.tkGenerate(p, 'abcde', 'Send quote', '', call);
  assert.equal(calls, 1);
  assert.match(req.system, /ABC method/);
  assert.equal(typeof r.confirm, 'function');
  assert.match(r.markdown, /\| A-1 \| A \| Send quote \| client waits \| ☐ \|/);
  const r2 = await K.tkGenerate(plugin({ confirm: false }), 'brain-dump', 'Send quote', '', call);
  assert.equal(r2.confirm, undefined);
  const r3 = await K.tkGenerate(p, 'ivy-lee', 'nothing', '', async () => ({ items: [], lang: '', unsure: [] }));
  assert.equal(r3.kind, 'fail');
  const r4 = await K.tkRouteRun('Send quote', { plugin: p, callCli: call }, { option: 'MIT', text: '' });
  assert.match(r4.markdown, /neurodian-tasks:top-tasks/);
  assert.match(K.TK_ROUTE_HINT, /"tasks"/);
});

// ---------- Updates (5.17.7) ----------
test('Closed list: the selection goes to Tomorrow of the newest closed list, never to today, and stays', () => {
  const p = plugin();
  const old = K.tkBuild(p, made(p, 'closed-list', 'a b', [{ text: 'a' }, { text: 'b' }])).replace(/closed-list:\d{4}-\d{2}-\d{2}/, 'closed-list:2026-12-01');
  const newer = K.tkBuild(p, made(p, 'closed-list', 'c d', [{ text: 'c' }, { text: 'd' }]));
  const note = old + '\n\n' + newer + '\n\nCall the bank\nFix the door\n';
  const e = new Editor(note, note.split('\n').indexOf('Call the bank'), 'Call the bank\n- Fix the door');
  const ops = K.tkUpdateOps(p, e);
  assert.equal(ops[0].id, 'carry');
  ops[0].run();
  const blocks = K.tkBlocks(e.text.split('\n'));
  const nb = blocks.find(b => b.date === today), ob = blocks.find(b => b.date === '2026-12-01');
  assert.deepEqual(nb.tables[0].rows.map(r => r[1]), ['c', 'd']);
  assert.deepEqual(nb.tables[1].rows.slice(0, 2).map(r => r.slice(1)), [['Call the bank', today, '2026-12-09'], ['Fix the door', today, '2026-12-09']]);
  assert.deepEqual(ob.tables[1].rows.map(r => r[1]), ['', '', '']);
  assert.match(e.text, /\nCall the bank\nFix the door\n$/);
  assert.equal(e.undo, 1);
});

test('Closed list: tomorrow’s list from Tomorrow and today’s unfinished tasks', () => {
  const p = plugin();
  let md = K.tkBuild(p, made(p, 'closed-list', 'a b', [{ text: 'a' }, { text: 'b', done: true }]));
  const e = new Editor(md, 3, 'new work');
  e.sel = '';
  K.tkCarry(p, e, 'new work');
  const ops = K.tkUpdateOps(p, new Editor(e.text, 5));
  const op = ops.find(o => o.id === 'closedNext');
  const e2 = new Editor(e.text, 5);
  K.tkClosedNext(p, e2, K.tkBlocks(e2.text.split('\n'))[0]);
  const nb = K.tkBlocks(e2.text.split('\n'))[1];
  assert.equal(nb.date, '2026-12-09');
  assert.deepEqual(nb.tables[0].rows.map(r => r[1]), ['new work', 'a']);
  assert.equal(nb.extra.n, '2');
  assert.ok(op);
});

test('Ivy Lee and most important tasks: unfinished rows on top of tomorrow’s table', () => {
  const p = plugin();
  const md = K.tkBuild(p, made(p, 'ivy-lee', 'a b c', [{ text: 'a', done: true }, { text: 'b' }, { text: 'c' }]));
  const e = new Editor(md + '\n\nAfter\n', 5);
  const ops = K.tkUpdateOps(p, e);
  assert.ok(ops.some(o => o.id === 'ivyNext'));
  ops.find(o => o.id === 'ivyNext').run();
  const b = K.tkBlocks(e.text.split('\n'));
  assert.equal(b.length, 2);
  assert.deepEqual(b[1].tables[0].rows.map(r => r[1]), ['b', 'c', '', '', '', '']);
  assert.deepEqual(b[1].tables[0].rows.map(r => r[0]), ['1', '2', '3', '4', '5', '6']);
  assert.match(e.text, /\n\nAfter\n$/);
});

test('ZTD: reviewed and tomorrow’s most important tasks', () => {
  const p = plugin(), mat = 'old flyer\nreport\nmail';
  const md = K.tkBuild(p, made(p, 'ztd', mat, [{ text: 'old flyer', class: 'trash' }, { text: 'report', class: 'list', pick: 'top' }, { text: 'mail', class: 'list', pick: 'big-rock' }]));
  const e = new Editor(md, 2);
  K.tkReview(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  assert.match(e.text, /\| 1 \| ~~old flyer~~ \| Throw away \|/);
  assert.match(e.text.split('\n')[1], / · Reviewed 2026-12-08$/);
  K.tkReview(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  assert.equal((e.text.match(/Reviewed/g) || []).length, 1);
  K.tkZtdNext(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  const nb = K.tkBlocks(e.text.split('\n'))[1];
  assert.equal(nb.date, '2026-12-09');
  assert.deepEqual(nb.tables.at(-1).rows.map(r => r[1]), ['report', '', '']);
});

test('Kanban: board to list and back, WIP checked again', () => {
  const p = plugin({ wip: 1 }), mat = 'a b c d';
  const md = K.tkBuild(p, made(p, 'kanban', mat, [{ text: 'a', class: 'Doing' }, { text: 'b', class: 'Doing' }, { text: 'c' }, { text: 'd', class: 'Done' }]));
  assert.match(md, /\| To do \| Doing \(WIP 1\) \| Done \|/);
  assert.match(md, /⚠️ WIP — Doing is over the limit by 1 \(2\/1\)\./);
  const e = new Editor(md, 2);
  K.tkKbForm(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  assert.match(e.text, /\| Task \| Status \| Owner \| Due \|\n\| --- \| --- \| --- \| --- \|\n\| c \| To do \|/);
  K.tkKbForm(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  assert.match(e.text, /\| To do \| Doing \(WIP 1\) \| Done \|\n\| --- \| --- \| --- \|\n\| c \| a \| d \|\n\|  \| b \|  \|/);
  // Moved by hand: one card out of Doing; the warning goes.
  e.text = e.text.replace('|  | b |  |', '| b |  |  |');
  K.tkKbWip(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  assert.doesNotMatch(e.text, /WIP —/);
  assert.equal(K.tkCountOf(p, K.tkBlocks(e.text.split('\n'))[0]).n, 1);
});

test('Gantt: bars redrawn after the dates were changed by hand', () => {
  const p = plugin();
  const md = K.tkBuild(p, made(p, 'gantt', 'Design tomorrow 3 days', [{ text: 'Design', source: 'Design tomorrow 3 days', startText: 'tomorrow', durationText: '3 days' }]));
  const e = new Editor(md.replace('| 2026-12-09 | 2026-12-11 | 3 |', '| 2026-12-10 | 2026-12-11 |  |'), 4);
  K.tkRedraw(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  const t = K.tkBlocks(e.text.split('\n'))[0].tables[0];
  assert.deepEqual(t.rows[0].slice(3, 6), ['2026-12-10', '2026-12-11', '2']);
  assert.equal(t.rows[0].filter(c => c === '■').length, 2);
});

test('Count: “Done 4/9” under the table, written again; a table edited by hand in another language', () => {
  const p = plugin();
  const md = K.tkBuild(p, made(p, 'abcde', 'a b c', [{ text: 'a', class: 'a', done: true }, { text: 'b', class: 'b' }, { text: 'c', class: 'c' }]));
  const e = new Editor(md, 3);
  K.tkCount(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  assert.match(e.text, /\n\n✅ Done 1\/3\n/);
  e.text = e.text.replace('| B-1 | B | b | ', '| B-1 | B | b | ').replace(/(\| B-1 \| B \| b \| [^|]*\| )☐/, '$1x');
  K.tkCount(p, e, K.tkBlocks(e.text.split('\n'))[0]);
  assert.equal((e.text.match(/✅ Done/g) || []).length, 1);
  assert.match(e.text, /✅ Done 2\/3/);
  // Japanese columns, read with the English interface.
  const j = plugin({}, 'ja');
  const jm = K.tkBuild(j, made(j, 'ivy-lee', 'a b', [{ text: 'a', done: true }, { text: 'b' }], { lang: 'ja' }));
  const je = new Editor(jm, 3);
  K.tkCount(p, je, K.tkBlocks(je.text.split('\n'))[0]);
  assert.match(je.text, /✅ 完了 1／2/);
  // A method without a done column: the count cannot be made, and says why.
  const mm = K.tkBuild(p, made(p, 'moscow', 'x', [{ text: 'x', class: 'must' }]));
  const op = K.tkUpdateOps(p, new Editor(mm, 3)).find(o => o.id === 'count');
  assert.equal(op.miss, 'done');
});

test('Blocks: a cursor in the table gets its updates; outside it gets none', () => {
  const p = plugin();
  const md = K.tkBuild(p, made(p, 'ivy-lee', 'a', [{ text: 'a' }]));
  const note = 'Intro\n\n' + md + '\n\n## Next\nText';
  assert.ok(K.tkUpdateOps(p, new Editor(note, 5)).length > 0);
  assert.equal(K.tkUpdateOps(p, new Editor(note, 0)).length, 0);
  assert.equal(K.tkUpdateOps(p, new Editor(note, note.split('\n').length - 1)).length, 0);
});

// ---------- 2.57.0: projects, areas, resources, archives ----------
test('Projects and areas: offered under a plain name, in Capture and sort, after the closed list', () => {
  const ids = K.TK_IDS;
  assert.equal(ids[ids.indexOf('closed-list') + 1], 'projects-areas');
  assert.equal(K.TK_METHODS.find(m => m.id === 'projects-areas').cat, 'capture');
  assert.equal(K.tkName(plugin(), 'projects-areas'), 'Projects, areas, resources, archives');
  assert.equal(K.tkName(plugin({}, 'ja'), 'projects-areas'), 'プロジェクト・エリア・リソース・アーカイブ');
});

test('Projects and areas: one table by category, its projects and areas together, then the checklist of what is to do', () => {
  const p = plugin({ checklist: true });
  const material = 'Renew the website by 2026-12-20\nWrite the copy for the website\nBook the yearly health check\nRead about typography\nOld campaign report';
  const st = made(p, 'projects-areas', material, [
    { text: 'Renew the website', class: 'project', group: 'Website', dueText: '2026-12-20' },
    { text: 'Book the yearly health check', class: 'area', group: 'Health' },
    { text: 'Write the copy for the website', class: 'project', group: 'Website' },
    { text: 'Read about typography', class: 'resource', group: 'Design' },
    { text: 'Old campaign report', class: 'archive', group: 'Campaign' }
  ]);
  st.confirmed = true;
  const md = K.tkBuild(p, st), t = tableOf(md);
  assert.deepEqual(t.head, ['Category', 'Project or area', 'Task', 'Due', 'Done']);
  assert.deepEqual(t.rows.map(r => [r[0], r[1], r[2]]), [
    ['Project', 'Website', 'Renew the website'], ['Project', 'Website', 'Write the copy for the website'],
    ['Area', 'Health', 'Book the yearly health check'], ['Resource', 'Design', 'Read about typography'], ['Archive', 'Campaign', 'Old campaign report']]);
  assert.equal(t.rows[0][3], '2026-12-20');
  // Resources and archives are not tasks to do: only projects and areas go to the checklist.
  assert.match(md, /- \[ \] Renew the website/);
  assert.match(md, /- \[ \] Book the yearly health check/);
  assert.doesNotMatch(md, /- \[ \] Read about typography/);
  assert.doesNotMatch(md, /- \[ \] Old campaign report/);
  // The block is found again, and the count of what is done works from its Done column.
  assert.equal(K.tkBlocks(md.split('\n'))[0].id, 'projects-areas');
});

test('Projects and areas: projects with no due date, and tasks that could not be sorted, are listed', () => {
  const p = plugin({ checklist: false });
  const material = 'Plan the move\nPack the books\nSomething vague';
  const st = made(p, 'projects-areas', material, [
    { text: 'Plan the move', class: 'project', group: 'Move' },
    { text: 'Pack the books', class: 'project', group: 'Move' },
    { text: 'Something vague', class: 'area', group: '' }
  ], { unsure: ['t3'] });
  st.confirmed = true;
  const md = K.tkBuild(p, st);
  assert.match(md, /\*\*Projects with no due date yet\*\*\n- Move\n/);
  assert.match(md, /\*\*Could not be sorted\*\*\n- Something vague/);
  // A class the method does not have is not kept.
  const bad = made(p, 'projects-areas', material, [{ text: 'Plan the move', class: 'must', group: 'Move' }]);
  assert.equal(bad.items[0].cls, '');
});

test('Projects and areas: the empty table, and the prompt with no trade-marked name', () => {
  const p = plugin();
  const md = K.tkBuild(p, K.tkEmptyState(p, 'projects-areas')), t = tableOf(md);
  assert.equal(t.rows.length, 12);
  assert.deepEqual([...new Set(t.rows.map(r => r[0]))], ['Project', 'Area', 'Resource', 'Archive']);
  const pr = K.tkPrompt(p, 'projects-areas', K.tkS(p), 'x', '', TODAY);
  // 2.57.1: no trade-marked name in what is sent to AI either, nor among the names an instruction is matched with.
  assert.doesNotMatch(pr.system, /\bPARA\b|Forte/i);
  assert.doesNotMatch(K.TK_ROUTE_HINT, /\bPARA\b/i);
  assert.match(pr.system, /"group"/);
  assert.deepEqual(pr.schema.properties.items.items.properties.class.enum, ['', 'project', 'area', 'resource', 'archive']);
});
