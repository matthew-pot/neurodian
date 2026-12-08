// Tests for Make a chart from a table or data (2.12.10). Run: node --test test/chart.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, requestUrl: async () => { throw new Error('no network in tests'); } },
  { get: (t, k) => (k in t ? t[k] : Stub) });
const load = Module._load;
Module._load = function (request, ...rest) { return request === 'obsidian' ? obsidian : load.call(this, request, ...rest); };
const main = require('../main.js');
const ai = main.aiInternals, M = main.mathInternals;

test('numbers as written in tables', () => {
  const cases = { '1,234.5': 1234.5, '1.234,5': 1234.5, '12%': 12, '¥1,200': 1200, '−3': -3, '3 kg': 3, '1,5': 1.5, '2024': 2024, '(5)': -5, '3万': 30000, '0.25': 0.25 };
  for (const [s, v] of Object.entries(cases)) assert.equal(ai.dNum(s), v, s);
  for (const s of ['v2', '1月', '2024年', 'abc', '', '3a', '-']) assert.equal(ai.dNum(s), null, s);
});

test('tables are read without AI: Markdown, CSV, TSV, JSON, lists', () => {
  const md = ai.dParse('| 月 | 売上 | 費用 |\n|---|---:|---:|\n| 1月 | 1,200 | 800 |\n| 2月 | 1,500 | 900 |');
  assert.deepEqual(md, { head: ['月', '売上', '費用'], rows: [['1月', '1,200', '800'], ['2月', '1,500', '900']] });
  const m = ai.dModel(md);
  assert.deepEqual([m.x, m.xNumeric, m.ys], [0, false, [1, 2]]);
  assert.equal(ai.dDefaultSpec(m).kind, 'line');  // months: change over time
  assert.deepEqual(ai.dParse('name,"a, b",c\nx,1,2\ny,3,4').head, ['name', 'a, b', 'c']);
  assert.deepEqual(ai.dParse('名前\t点数\n佐藤\t82\n鈴木\t91').rows, [['佐藤', '82'], ['鈴木', '91']]);
  assert.equal(ai.dDefaultSpec(ai.dModel(ai.dParse('名前\t点数\n佐藤\t82\n鈴木\t91'))).kind, 'bar');
  assert.deepEqual(ai.dParse('[{"name":"A","v":3},{"name":"B","v":5}]'), { head: ['name', 'v'], rows: [['A', '3'], ['B', '5']] });
  assert.deepEqual(ai.dParse('{"A": 1, "B": 2}').rows, [['A', '1'], ['B', '2']]);
  assert.deepEqual(ai.dParse('- りんご: 30%\n- みかん: 50%').rows, [['りんご', '30%'], ['みかん', '50%']]);
  // Numbers along x: a line when they increase, points when they do not.
  assert.equal(ai.dDefaultSpec(ai.dModel(ai.dParse('x,y\n0,1\n1,3\n2,2'))).kind, 'line');
  assert.equal(ai.dDefaultSpec(ai.dModel(ai.dParse('身長,体重\n170,60\n160,52\n180,75'))).kind, 'scatter');
  // Not data: AI reads it, where it may.
  assert.equal(ai.dParse('今日は晴れでした。'), null);
  assert.equal(ai.dModel(ai.dParse('a,b\nx,y\nz,w')), null);
});

test('charts: each kind, colours of the graph palette, shapes for every colour vision, the data kept', () => {
  const m = ai.dModel(ai.dParse('| 月 | A | B | C | D | E | F |\n|---|---|---|---|---|---|---|\n| 1月 | 1 | 2 | 3 | 4 | 5 | 6 |\n| 2月 | 2 | 3 | 4 | 5 | 6 | 7 |'));
  const spec = ai.dDefaultSpec(m);
  const line = ai.dChartSvg(m, { ...spec, kind: 'line' });
  M.G_COLORS.forEach(c => assert.ok(line.includes('stroke="' + c + '"'), c));
  const paths = line.match(/<path class="nd-gc\d"[^>]*stroke-width="2.5"[^>]*>/g);
  paths.forEach((p, i) => assert.equal(/stroke-dasharray/.test(p), i >= 3));
  assert.ok(line.includes('.nd-gc0{stroke:#E6A15C}'));
  // A marker of its own for each series.
  for (const tag of ['<circle class="nd-gf0"', '<rect class="nd-gf1"', '<path class="nd-gf2"', '<path class="nd-gf3"', '<path class="nd-gf4"', '<path class="nd-gc5"']) assert.ok(line.includes(tag), tag);
  // Bars 4–6 hatched; the axis from 0.
  const bar = ai.dChartSvg(m, { ...spec, kind: 'bar' });
  assert.equal((bar.match(/fill="url\(#nd-dc-hatch\)"/g) || []).length, 3 * 2 + 3);
  assert.ok(!/>−\d/.test(bar));
  // Pie: one series, labels and shares by the slices; negative values refused.
  const pie = ai.dChartSvg(m, { ...spec, kind: 'pie', ys: [1] });
  assert.match(pie, /1月 33.3%/); assert.match(pie, /2月 66.7%/);
  assert.throws(() => ai.dChartSvg(ai.dModel(ai.dParse('a,v\nx,1\ny,-2')), { kind: 'pie', x: 0, ys: [1] }), /pieNegative/);
  // More than six slices: the smallest are Other.
  const many = ai.dModel(ai.dParse(Array.from({ length: 9 }, (_, i) => 'k' + i + ': ' + (i + 1)).join('\n')));
  const p9 = ai.dChartSvg(many, { kind: 'pie', x: 0, ys: [1], other: 'その他' });
  assert.match(p9, /その他/); assert.equal((p9.match(/<title>/g) || []).length, 6);
  // The data and the choices come back from the file, to edit the chart again.
  assert.deepEqual(ai.dSourceOf(line), { spec: { kind: 'line', x: 0, ys: [1, 2, 3, 4, 5, 6], title: '' }, head: m.head, rows: m.rows });
  assert.equal(ai.dSourceOf('<svg><desc>neurodian-graph {}</desc></svg>'), null);
  // A table to put under the chart.
  assert.equal(ai.dTableMd(ai.dModel(ai.dParse('a,v\nx,1'))), '| a | v |\n| --- | ---: |\n| x | 1 |');
});

test('where the data is: the selection, a table, a code block, a file on the line, a chart made here', async () => {
  const ed = (doc, a, b = a) => ({ getValue: () => doc, listSelections: () => [{ anchor: { ch: a }, head: { ch: b } }], posToOffset: p => p.ch });
  const doc = 'intro\n\n| a | v |\n|---|---|\n| x | 1 |\n\nafter\n```csv\nk,n\np,2\n```\n![[d.csv]]\n![[Graph.svg]]';
  const p = { app: { metadataCache: { getFirstLinkpathDest: path => ({ path, extension: path.split('.').pop() }) }, vault: { cachedRead: async f => f.path === 'd.csv' ? 'k,n\nq,3' : ai.dChartSvg(ai.dModel(ai.dParse('k,n\nq,3')), { kind: 'bar', x: 0, ys: [1] }) } } };
  const info = { file: { path: 'n.md' } };
  const t = await ai.dSourceAt(p, ed(doc, doc.indexOf('| x')), info);
  assert.equal(t.text, '| a | v |\n|---|---|\n| x | 1 |'); assert.equal(t.to, doc.indexOf('| x') + 9);
  const c = await ai.dSourceAt(p, ed(doc, doc.indexOf('p,2')), info);
  assert.equal(c.text, 'k,n\np,2'); assert.equal(c.to, doc.indexOf('```\n![[') + 3);
  assert.equal((await ai.dSourceAt(p, ed(doc, doc.indexOf('![[d.csv') + 2), info)).text, 'k,n\nq,3');
  assert.equal((await ai.dSourceAt(p, ed(doc, doc.indexOf('![[Graph') + 2), info)).chart.src.spec.kind, 'bar');
  assert.equal((await ai.dSourceAt(p, ed(doc, 0, 5), info)).text, 'intro');
  assert.equal(await ai.dSourceAt(p, ed(doc, doc.indexOf('\n\n') + 1), info), null);
});

test('text that is not a table: AI reads it into one, without inventing values', async () => {
  const pr = ai.dAiPrompt('売上は1月が120万円、2月が150万円だった。');
  assert.match(pr.system, /Never invent, estimate or compute a value/);
  assert.match(pr.stdin, /<material>/);
  assert.deepEqual(ai.D_AI_SCHEMA().required, ['title', 'kind', 'head', 'rows', 'found']);
  for (const lang of Object.keys(ai.aiText)) for (const k of ['dataChart', 'dcKind', 'dcK_line', 'dcK_bar', 'dcK_area', 'dcK_scatter', 'dcK_pie', 'dcNoData', 'dcAiCheck', 'dcInsertTable', 'dcReading', 'gTooMany'])
    assert.ok(ai.aiT({ lang }, k) && ai.aiT({ lang }, k) !== k, lang + ' ' + k);
  // A new action label has no "…" (it opens a window, but says what it makes).
  for (const lang of Object.keys(ai.aiText)) assert.doesNotMatch(ai.aiT({ lang }, 'dataChart'), /…$/);
  // In the menu after Write a score, offered at the top level with nothing selected, text selected or in a code block.
  const a = ai.aiAction('ai-data-chart');
  assert.ok(a && a.chartPanel);
  for (const k of ['none', 'text', 'code']) assert.ok(ai.AI_MENU_FITS[k].includes('ai-data-chart'), k);
});
