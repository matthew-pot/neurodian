// Tests for the Tasks plugin format, Bases and Canvas (2.17.0). Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class TFile { constructor(path) { this.path = path; this.name = path.split('/').pop(); this.basename = this.name.replace(/\.[^.]+$/, ''); this.extension = this.name.split('.').pop(); } }
class TFolder { constructor(path) { this.path = path; this.children = []; } }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder, TFile, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const main = require('../main.js');
const ai = main.aiInternals;

const valid = c => {
  const ids = new Set(c.nodes.map(n => n.id));
  assert.equal(ids.size + c.edges.length, new Set([...ids, ...c.edges.map(e => e.id)]).size, 'ids are unique');
  for (const e of c.edges) assert.ok(ids.has(e.fromNode) && ids.has(e.toNode), 'edges join nodes');
  for (const n of c.nodes) assert.ok(['text', 'group'].includes(n.type) && [n.x, n.y, n.width, n.height].every(Number.isInteger));
  const t = c.nodes.filter(n => n.type === 'text');
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
    const a = t[i], b = t[j];
    assert.ok(!(a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height), 'no overlap: ' + a.text + ' / ' + b.text);
  }
  JSON.parse(JSON.stringify(c));
};

test('Canvas (2.17.0): a flowchart with chains, &, labels of links, shapes, a cycle and subgraphs', () => {
  const g = ai.cvParse([
    'flowchart LR',
    '  a["Start [draft]"] --> b{"OK?"} -->|yes| c(["Done"])',
    '  b -- "no" --> d[Fix] --> b',
    '  a & d -.-> e((Log))',
    '  subgraph s1["Review"]',
    '    d',
    '    f[/"Notes"/]',
    '  end',
    '  classDef x fill:#f00',
    '  class a x',
    '  c ~~~ f',
  ].join('\n'));
  assert.equal(g.dir, 'LR');
  assert.deepEqual([...g.nodes.values()].map(n => n.label), ['Start [draft]', 'OK?', 'Done', 'Fix', 'Log', 'Notes']);
  assert.deepEqual(g.edges.map(e => e.from + '>' + e.to + (e.label ? ':' + e.label : '')), ['a>b', 'b>c:yes', 'b>d:no', 'd>b', 'a>e', 'd>e']);
  assert.equal(g.groups[0].label, 'Review');
  assert.equal(g.nodes.get('f').group, 's1');
  assert.equal(g.nodes.get('d').group, 's1', 'named again inside the subgraph');
  const c = ai.cvCanvas(g);
  valid(c);
  const group = c.nodes.find(n => n.type === 'group'), notes = c.nodes.find(n => n.text === 'Notes');
  assert.equal(group.label, 'Review');
  assert.ok(notes.x >= group.x && notes.y >= group.y && notes.x + notes.width <= group.x + group.width, 'a node of the subgraph is inside its group');
  assert.ok(c.edges.some(e => e.label === 'yes' && e.fromSide === 'right' && e.toSide === 'left'));
  assert.equal(c.nodes.indexOf(group), 0, 'groups under the nodes');
  // Left to right: the first rank is left of the next.
  const x = t => c.nodes.find(n => n.text === t).x;
  assert.ok(x('Start [draft]') < x('OK?'));
});

test('Canvas: mind maps and trees as tidy trees, kanban as columns, timeline as a row; other kinds are not drawn', () => {
  const m = ai.cvParse('mindmap\n  root((Plan))\n    A[Goals]\n      A1(Revenue)\n    B{{Risks}}\n    C\n      ::icon(fa fa-book)\n      C1');
  assert.deepEqual([...m.nodes.values()].map(n => n.label), ['Plan', 'Goals', 'Revenue', 'Risks', 'C', 'C1']);
  const c = ai.cvCanvas(m);valid(c);
  const y = t => { const n = c.nodes.find(z => z.text === t); return n.y + n.height / 2; };
  assert.ok(Math.abs(y('Plan') - (y('Goals') + y('C')) / 2) <= 10, 'the root is centered on its children');
  const k = ai.cvCanvas(ai.cvParse('kanban\n  todo[To do]\n    t1[Write]\n    t2[Test]@{ priority: \'High\' }\n  done[Done]\n    t3[Ship]'));
  valid(k);
  assert.deepEqual(k.nodes.filter(n => n.type === 'group').map(n => n.label), ['To do', 'Done']);
  assert.deepEqual(k.nodes.filter(n => n.type === 'text').map(n => n.text), ['Write', 'Test', 'Ship']);
  const t = ai.cvCanvas(ai.cvParse('timeline\n  title History\n  2020 : Founded : Seed\n       : Office\n  2023 : Product'));
  valid(t);
  assert.equal(t.nodes[0].label, 'History');
  assert.match(t.nodes[1].text, /^\*\*2020\*\*\n\n- Founded\n- Seed\n- Office$/);
  for (const code of ['pie\n  "A" : 1', 'sequenceDiagram\n  A->>B: hi', 'gantt\n  title x', 'xychart\n  bar [1]'])assert.equal(ai.cvParse(code), null);
  assert.equal(ai.cvParse('graph TD; A-->B; B-->C').edges.length, 2);
  assert.equal(ai.cvParse('flowchart TD\n  A["# Heading"] --> B["- item"]').nodes.get('A').label, '# Heading');
  const h = ai.cvCanvas(ai.cvParse('flowchart TD\n  A["# Heading"] --> B["- item"]'));
  assert.deepEqual(h.nodes.map(n => n.text), ['\\# Heading', '\\- item'], 'not read as Markdown headings or lists');
  assert.ok(['flowchart', 'mindmap', 'org-chart', 'kanban', 'timeline', 'wbs', 'decision-tree'].every(id => ai.CV_FORMATS.has(id)));
  assert.ok(!ai.CV_FORMATS.has('pie') && !ai.CV_FORMATS.has('comparison-table'));
});

test('Canvas: the size of a node follows its text, wider for Japanese', () => {
  const en = ai.cvSize('Short'), ja = ai.cvSize('とても長い日本語のラベルがここにあります'), two = ai.cvSize('a\nb');
  assert.equal(en.width, 140);
  assert.ok(ja.width > en.width && ja.width <= 360);
  assert.ok(two.height > en.height);
});

const st = (method, items, extra = {}) => ({ method, items, s: { checkFormat: 'tasks', urgentDays: 3, ...extra }, today: '2026-12-09', lang: 'en' });

test('Tasks plugin (2.17.0): priority by method, dates, and the dependencies of a Gantt chart', () => {
  const E = st('eisenhower', []);
  const lines = items => ai.tkFields(E, items).map(f => ai.tkTaskLine(f, 'tasks'));
  assert.deepEqual(lines([
    { text: 'Fix the bug', important: true, urgentAi: true, due: '2026-12-10' },
    { text: 'Plan', important: true, urgentAi: false },
    { text: 'Mail', important: false, urgentAi: true, done: true },
    { text: 'Tidy', important: false, urgentAi: false },
  ]), ['- [ ] Fix the bug ⏫ 📅 2026-12-10', '- [ ] Plan 🔼', '- [x] Mail 🔽', '- [ ] Tidy ⏬']);
  assert.equal(ai.tkPriority('moscow', { cls: 'must' }, {}), 'high');
  assert.equal(ai.tkPriority('abcde', { cls: 'd' }, {}), 'lowest');
  assert.equal(ai.tkPriority('eat-the-frog', { frog: true }, {}), 'highest');
  assert.equal(ai.tkPriority('brain-dump', { cls: 'x' }, {}), '');
  const G = st('gantt', []);
  const g = ai.tkFields(G, [{ text: 'Design', ref: 'd', s: '2026-12-01', e: '2026-12-05' }, { text: 'Build', ref: 'b-1', s: '2026-12-06', e: '2026-12-20', after: ['d', 'zz'] }]);
  assert.equal(ai.tkTaskLine(g[0], 'tasks'), '- [ ] Design 🆔 nd20261209-d 🛫 2026-12-01 📅 2026-12-05');
  assert.equal(ai.tkTaskLine(g[1], 'tasks'), '- [ ] Build ⛔ nd20261209-d 🛫 2026-12-06 📅 2026-12-20');
  assert.equal(ai.tkTaskLine(g[1], 'dataview'), '- [ ] Build  [dependsOn:: nd20261209-d]  [start:: 2026-12-06]  [due:: 2026-12-20]');
  // The day of the method is the scheduled date; words that are not dates are left out.
  const F = st('eat-the-frog', [], { frogDay: 'tomorrow' });
  assert.equal(ai.tkTaskLine(ai.tkFields(F, [{ text: 'Report', frog: true, due: 'next week' }])[0], 'tasks'), '- [ ] Report 🔺 ⏳ 2026-12-10');
});

test('Bases: the .base file lists the task folder as tables and a board by status', () => {
  const yaml = ai.tkBaseFile({ lang: 'ja', s: { ai: {} } }, 'Work/"Tasks"', ['To do', 'Doing', 'Done']);
  assert.match(yaml, /^filters:\n  and:\n    - "file\.inFolder\(\\"Work\/\\\\\\"Tasks\\\\\\"\\"\)"\n/);
  assert.match(yaml, /  - type: kanban\n    name: "ボード"\n    groupBy:\n      property: note\.status\n/);
  assert.match(yaml, /    groupOrder:\n      - "To do"\n      - "Doing"\n      - "Done"\n/);
  assert.match(yaml, /    filters: "status != \\"Done\\""\n/);
  assert.match(yaml, /  note\.due:\n    displayName: "期日"\n/);
  assert.match(yaml, /properties:\n  file\.name:\n    displayName: "タスク"\n/);
  assert.match(yaml, /  days_left: "if\(due, \(date\(due\) - today\(\)\)\.days, \\"\\"\)"\n/);
  for (const f of ['formula.days_left', 'file.name', 'status', 'priority', 'source'])assert.ok(yaml.includes('      - ' + f + '\n'));
});

test('Bases: each task as a note with its properties, updated (not repeated) the next time', async () => {
  const files = new Map(), fm = new Map();
  const app = {
    vault: {
      getAbstractFileByPath: p => files.get(p) || null,
      createFolder: async p => { files.set(p, new TFolder(p)); },
      create: async (p, body) => { const f = new TFile(p); files.set(p, f); fm.set(f, {}); f.body = body; return f; },
    },
    metadataCache: { fileToLinktext: f => f.basename, getFileCache: f => ({ frontmatter: fm.get(f) }) },
    fileManager: { processFrontMatter: async (f, fn) => { const x = fm.get(f) || {}; fn(x); fm.set(f, x); } },
  };
  const p = { app, lang: 'en', s: { ai: {} } };
  const S = { method: 'moscow', lang: 'en', items: [{ text: 'Login: page?', cls: 'must', on: true, due: '2026-12-20', owner: 'Ana' }, { text: 'Dark mode', cls: 'could', on: true, done: true }],
    s: { checkFormat: 'tasks', bases: true, basesFolder: '', kbStates: [], wip: 3, mustWarn: 60 }, today: '2026-12-09', dropped: 0, bad: [] };
  const src = new TFile('Projects/Plan.md');
  await ai.tkBasesWrite(p, S, src);
  const login = files.get('Tasks/Login page.md');
  assert.ok(login, 'a file name without the characters a name may not have');
  assert.deepEqual(fm.get(login), { status: 'To do', priority: 'high', due: '2026-12-20', method: 'MoSCoW analysis', category: 'Must', owner: 'Ana', source: '[[Plan]]', tags: ['task'] });
  assert.equal(fm.get(files.get('Tasks/Dark mode.md')).status, 'Done');
  assert.ok(files.get('Tasks/Tasks.base'));
  S.items[0].due = '2026-12-24';
  await ai.tkBasesWrite(p, S, src);
  assert.equal(fm.get(login).due, '2026-12-24');
  assert.equal([...files.keys()].filter(k => k.endsWith('.md')).length, 2, 'not written twice');
  // Another method: its category, not the old one; the owner is kept.
  await ai.tkBasesWrite(p, { ...S, method: 'kanban', items: [{ ...S.items[0], owner: '', cls: 'Doing' }] }, src);
  assert.equal(fm.get(login).category, undefined);
  assert.equal(fm.get(login).status, 'Doing');
  assert.equal(fm.get(login).owner, 'Ana');
  // The same name from another note: another note.
  await ai.tkBasesWrite(p, S, new TFile('Other.md'));
  assert.ok(files.get('Tasks/Login page 2.md'));
});

test('Manage tasks: the checklist is on by default and written as the Tasks plugin reads it, or in the Dataview format', () => {
  const K = main.tasksInternals;
  assert.equal(K.TK_DEFAULTS.checklist, true);
  const p = { lang: 'en', s: { ai: {} } }, s = K.tkS(p);
  const state = { method: 'moscow', lang: 'en', items: [{ text: 'Login page', cls: 'must', on: true, due: '2026-12-20' }, { text: 'Dark mode', cls: 'could', on: true }], s, today: '2026-12-09', dropped: 0, bad: [], confirmed: true };
  const md = K.tkBuild(p, state);
  assert.match(md, /\n- \[ \] Login page ⏫ 📅 2026-12-20\n- \[ \] Dark mode 🔽$/);
  assert.equal(state.final.length, 2);
  s.checkFormat = 'dataview';
  assert.match(K.tkBuild(p, { ...state }), /\n- \[ \] Login page  \[priority:: high\]  \[due:: 2026-12-20\]\n/);
  s.checklist = false;
  assert.doesNotMatch(K.tkBuild(p, { ...state }), /- \[ \]/);
});

test('Wispr Flow (2.18.0): base64 16 kHz WAV in JSON, the language as a list, the API’s message on errors', async () => {
  assert.equal(ai.cloudVoice.wispr.label, 'Wispr Flow');
  assert.ok(ai.ND_ENGINES.includes('wispr'));
  assert.ok(ai.ND_VOICE_PART.wispr <= 360, 'parts under the 6-minute limit');
  const saved = obsidian.requestUrl, seen = [];
  global.AudioContext = class { async decodeAudioData() { return { duration: 0.001 }; } async close() {} };
  global.OfflineAudioContext = class { createBufferSource() { return { connect() {}, start() {} }; } get destination() { return {}; } async startRendering() { return { getChannelData: () => new Float32Array(16) }; } };
  obsidian.requestUrl = async o => { seen.push(o); return { status: 200, json: { id: 'x', text: 'テストです', detected_language: 'ja', total_time: 300 } }; };
  try {
    const p = { app: { secretStorage: { getSecret: k => k === 'claude-note-cli-wispr' ? 'fl-KEY' : '' } }, s: { voiceModels: {} } };
    assert.equal(await ai.cloudTranscribe(p, new Blob([new Uint8Array([1, 2])], { type: 'audio/webm' }), 'wispr', 'ja-JP', new AbortController().signal), 'テストです');
    assert.equal(seen[0].url, 'https://platform-api.wisprflow.ai/api/v1/dash/api');
    assert.equal(seen[0].headers.Authorization, 'Bearer fl-KEY');
    assert.equal(seen[0].contentType, 'application/json');
    const body = JSON.parse(seen[0].body), wav = Buffer.from(body.audio, 'base64');
    assert.equal(wav.toString('latin1', 0, 4), 'RIFF');
    assert.equal(wav.readUInt32LE(24), 16000);
    assert.deepEqual(body.language, ['ja']);
    assert.deepEqual(body.context, { app: { name: 'Obsidian', type: 'other' } });
    obsidian.requestUrl = async () => ({ status: 413, json: { detail: 'Audio file size exceeds 25MB limit' } });
    await assert.rejects(ai.cloudTranscribe(p, new Blob([new Uint8Array([1])]), 'wispr', 'en', new AbortController().signal), /Wispr Flow 413: Audio file size exceeds 25MB limit/);
  } finally { obsidian.requestUrl = saved; delete global.AudioContext; delete global.OfflineAudioContext; }
});

test('Superwhisper (2.18.0): the microphone starts and stops the app, which pastes into the input; files use the default method', async () => {
  const cp = require('child_process'), saved = cp.execFile, calls = [];
  cp.execFile = (f, args, cb) => { calls.push([f, ...args]); cb(null); };
  try {
    const P = { repaintAll() {} }, focus = [];
    const view = { voiceEngine: () => 'superwhisper', P, S: {}, input: { focus: () => focus.push(1) }, t: k => k, lang: 'en', s: {} };
    await main.prototype.voice.call(view);
    assert.equal(view.extVoice, 'superwhisper'); assert.equal(view.voicePhase, 'recording');
    await main.prototype.voice.call(view);
    assert.equal(view.extVoice, false); assert.equal(view.voicePhase, null);
    if (process.platform === 'darwin') assert.deepEqual(calls, [['/usr/bin/open', '-g', 'superwhisper://record/start'], ['/usr/bin/open', '-g', 'superwhisper://record/stop']]);
    assert.equal(focus.length, 2, 'the input keeps the cursor');
  } finally { cp.execFile = saved; }
  assert.equal(ai.ndFileEngine({ voiceEngine: () => 'superwhisper', s: {} }), process.platform === 'darwin' ? 'mac' : 'wispr');
  assert.equal(ai.ndFileEngine({ voiceEngine: () => 'wispr' }), 'wispr');
});
