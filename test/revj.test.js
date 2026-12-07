// Tests for rev. J (2.11): notifications, embedded notes, PDF, transcription, chat tabs. Run: node --test test/*.test.js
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
const J = require('../main.js').revjInternals;
const plugin = (extra = {}) => ({ s: { ai: { lang: 'en' }, notify: {}, ...extra }, dead: false });

// ---------- Notifications (6.6) ----------
function fakeWindow(permission = 'granted') {
  const shown = [];
  class N {
    constructor(title, opts) { this.title = title; this.opts = opts; this.closed = false; shown.push(this); }
    close() { this.closed = true; }
  }
  N.permission = permission;
  N.requestPermission = async () => 'granted';
  return { win: { Notification: N, focus() {} }, doc: { hasFocus: () => true }, shown };
}

test('Notification: names and state only, never the content', () => {
  const p = plugin(), env = fakeWindow();
  let t = 0; env.now = () => t;
  assert.equal(J.ndNotify(p, { kind: 'ai', state: 'done', name: 'Summarize', note: 'Meeting', secret: 'the answer text' }, env), true);
  assert.equal(env.shown.length, 1);
  assert.match(env.shown[0].opts.body, /^Summarize · Meeting — done$/);
  assert.ok(!JSON.stringify(env.shown[0].opts).includes('the answer text'));
  assert.equal(env.shown[0].opts.tag, 'neurodian');
});

test('Notification: events within 5 seconds are merged into one', () => {
  const p = plugin(), env = fakeWindow();
  let t = 0; env.now = () => t;
  J.ndNotify(p, { kind: 'chat', state: 'done', name: 'Tab 1' }, env);
  t = 2000; J.ndNotify(p, { kind: 'chat', state: 'done', name: 'Tab 2' }, env);
  t = 3000; J.ndNotify(p, { kind: 'ai', state: 'done', name: 'Translate' }, env);
  assert.equal(env.shown.length, 3);
  assert.ok(env.shown[0].closed && env.shown[1].closed && !env.shown[2].closed);
  assert.match(env.shown[2].opts.body, /^3 tasks are done\n/);
  t = 20000; J.ndNotify(p, { kind: 'chat', state: 'failed', name: 'Tab 3' }, env);
  assert.equal(env.shown[3].opts.body, 'Tab 3 — failed');
});

test('Notification: kinds, quiet in front and silence follow the settings', () => {
  const env = fakeWindow();
  assert.equal(J.ndNotify(plugin(), { kind: 'feed', state: 'done', name: 'x' }, env), false, 'subscriptions off by default');
  assert.equal(J.ndNotify(plugin({ notify: { ai: false } }), { kind: 'ai', state: 'done', name: 'x' }, env), false);
  assert.equal(J.ndNotify(plugin({ notify: { quietFront: true } }), { kind: 'ai', state: 'done', name: 'x' }, env), false);
  assert.equal(J.ndNotify(plugin(), { kind: 'ai', state: 'done', name: 'x' }, env), true, 'shown in front by default');
  J.ndNotify(plugin({ notify: { silent: true } }), { kind: 'chat', state: 'done', name: 'x' }, env);
  assert.equal(env.shown.at(-1).opts.silent, true);
});

// ---------- Embedded notes (5.14) ----------
test('Embeds: wikilinks and Markdown links, headings and blocks', () => {
  assert.deepEqual(J.ndEmbedOf('![[Note]]'), { path: 'Note', sub: '' });
  assert.deepEqual(J.ndEmbedOf('  ![[Folder/Note#Part 2|alias]] '), { path: 'Folder/Note', sub: '#Part 2' });
  assert.deepEqual(J.ndEmbedOf('![[Note#^abc]]'), { path: 'Note', sub: '#^abc' });
  assert.deepEqual(J.ndEmbedOf('![](my%20doc.pdf)'), { path: 'my doc.pdf', sub: '' });
  assert.equal(J.ndEmbedOf('![](https://example.com/a.png)'), null);
  assert.equal(J.ndEmbedOf('text ![[Note]]'), null);
  assert.equal(J.ndExtKind('PDF'), 'pdf');
  assert.equal(J.ndExtKind('md'), 'note');
  assert.equal(J.ndExtKind('png'), 'image');
  assert.equal(J.ndExtKind('mp3'), 'audio');
  assert.equal(J.ndExtKind('mp4'), 'video');
});

test('Embeds: the part a heading or block shows', () => {
  const doc = '---\na: 1\n---\nIntro\n\n## Part\nOne\n\n### Sub\nTwo\n\n## Next\nThree ^blk\n';
  const whole = J.ndEmbedSlice(doc, '');
  assert.equal(whole.text, doc.slice(doc.indexOf('Intro')));
  const part = J.ndEmbedSlice(doc, '#Part');
  assert.equal(doc.slice(part.from, part.to), part.text);
  assert.ok(!part.text.includes('## Part'), 'the heading line stays');
  assert.match(part.text, /One[\s\S]*### Sub[\s\S]*Two/);
  assert.ok(!part.text.includes('Three'));
  const blk = J.ndEmbedSlice(doc, '#^blk');
  assert.equal(blk.text.trim(), 'Three');
  assert.equal(J.ndEmbedSlice(doc, '#Missing'), null);
  assert.equal(J.ndEmbedSlice(doc, '#^nope'), null);
});

test('Embeds: the change shown is trimmed to the changed lines', () => {
  const a = 'l1\nl2\nl3\nl4\nl5\nold\nl7\nl8\nl9\nl10', b = a.replace('old', 'new');
  const d = J.ndDiffTrim(a, b, 1);
  assert.equal(d.before, '…\nl5\nold\nl7\n…');
  assert.equal(d.after, '…\nl5\nnew\nl7\n…');
});

test('Embeds: applying a result to the embedded note replaces only that part', () => {
  const data = 'A\n\n## H\nold text\n\n## I\nx\n', text = 'old text\n';
  const from = data.indexOf(text);
  const r = J.aiApplyData(data, { text, from, to: from + text.length, mode: 'replace', action: { applyMode: 'replace' } }, 'new text\n');
  assert.equal(r.outcome, 'ok');
  assert.equal(r.data, 'A\n\n## H\nnew text\n\n## I\nx\n');
});

// ---------- PDF (5.15) ----------
const item = (str, x, y, size = 10, w) => ({ str, x, y, size, w: w ?? str.length * size * 0.5 });

test('PDF: lines from pieces, CJK without spaces', () => {
  const lines = J.ndPdfLines([item('world', 40, 700), item('Hello', 10, 700), item('Next', 10, 686), item('日本', 10, 600), item('語', 20.2, 600)]);
  assert.deepEqual(lines.map(l => l.text), ['Hello world', 'Next', '日本語']);
});

test('PDF: headings by size, paragraphs by spacing, lists, hyphens', () => {
  const lines = J.ndPdfLines([
    item('Title', 10, 800, 20),
    item('First para-', 10, 770), item('graph goes on.', 10, 758),
    item('Second paragraph.', 10, 720),
    item('• one', 10, 700), item('• two', 10, 688),
  ]);
  const layout = J.ndPdfLayout([lines]);
  assert.equal(layout.body, 10);
  const md = J.ndPdfPageMd(lines, layout);
  assert.equal(md, '# Title\n\nFirst paragraph goes on.\n\nSecond paragraph.\n\n- one\n\n- two');
});

test('PDF: parts never split a page and carry page markers', () => {
  const pages = [{ n: 1, text: 'a'.repeat(50) }, { n: 2, text: 'b'.repeat(50) }, { n: 3, text: 'c'.repeat(50) }];
  const parts = J.ndPdfChunks(pages, 130);
  assert.deepEqual(parts.map(p => [p.from, p.to]), [[1, 2], [3, 3]]);
  assert.match(parts[0].text, /^\[p\. 1\]\na+\n\n\[p\. 2\]\nb+$/);
  assert.equal(J.ndPdfChunks([{ n: 5, text: 'x'.repeat(500) }], 100).length, 1);
});

test('PDF to Markdown: retention and numbers the AI added', () => {
  const src = 'The revenue was 1,234 dollars in 2023 and 5.5 percent growth.';
  assert.ok(J.aiRetention(src, src) >= J.ND_PDF_RETENTION);
  assert.ok(J.aiRetention(src, 'Revenue grew.') < J.ND_PDF_RETENTION);
  assert.deepEqual(J.ndNewNumbers(src, 'The revenue was 1234 dollars in 2023, 5,5 percent'), []);
  assert.deepEqual(J.ndNewNumbers(src, 'The revenue was 1,234 dollars in 2024'), ['2024']);
  assert.deepEqual(J.ndNewNumbers('Ｎｏ．１２', 'No. 12'), []);
});

test('PDF to Markdown: the AI output cut at page markers', () => {
  const m = J.ndPdfSplitPages('Lead\n<<<p. 1>>>\nOne\n<<<p. 2>>>\nTwo\n<<<p. 9>>>\nX', [1, 2]);
  assert.equal(m.get(1), 'Lead\n\nOne');
  assert.equal(m.get(2), 'Two');
  assert.equal(m.has(9), false);
  assert.equal(J.ndPdfSplitPages('No markers', [3, 4]).get(3), 'No markers');
});

test('PDF to Markdown: the note made', () => {
  const T = (k, v) => k + (v ? JSON.stringify(v) : '');
  const md = J.ndPdfMdCompose({
    T, pdfLink: '[[a.pdf]]', from: 1, to: 2, created: '2026-12-07', ai: true,
    checked: { ok: 1, warn: [{ from: 2, to: 2, kept: false }] }, aiPages: [2], noText: [], stoppedAt: 0, sep: 'link',
    pageLink: n => '[[a.pdf#page=' + n + '|p. ' + n + ']]', pages: [{ n: 1, md: '# A' }, { n: 2, md: 'B', image: '![[a-2.png]]' }],
  });
  assert.match(md, /^---\nsource: neurodian-pdf\npdf: "\[\[a\.pdf\]\]"\npages: "?1-2"?\ncreated: 2026-12-07\nmethod: ai\n---\n/);
  assert.match(md, /> \[!info\]/);
  assert.match(md, /\[\[a\.pdf#page=1\|p\. 1\]\]\n\n# A\n\n\[\[a\.pdf#page=2\|p\. 2\]\]\n\n!\[\[a-2\.png\]\]\n\nB\n$/);
});

// ---------- Audio (5.16) ----------
test('Audio: time stamps', () => {
  assert.equal(J.ndStamp(0), '[0:00]');
  assert.equal(J.ndStamp(65.9), '[1:05]');
  assert.equal(J.ndStamp(3725), '[1:02:05]');
});

test('Audio: long audio is cut at the quietest point near each part', () => {
  const rate = 100, n = rate * 100, samples = new Float32Array(n).fill(0.5);
  for (let i = 3290; i < 3320; i++) samples[i] = 0; // 0.3 s of quiet at 33 s
  for (let i = 6290; i < 6320; i++) samples[i] = 0; // and 30 s after the first cut
  const pts = J.ndSplitPoints(samples, rate, 30, 5);
  assert.equal(pts[0], 0);
  assert.equal(pts.at(-1), n);
  assert.ok(pts[1] >= 3290 && pts[1] < 3320, 'cut in the quiet ' + pts[1]);
  assert.ok(pts[2] >= 6290 && pts[2] < 6320, 'cut in the quiet ' + pts[2]);
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i] > pts[i - 1]);
  assert.deepEqual(J.ndSplitPoints(new Float32Array(50), rate, 30), [0, 50]);
});

test('Audio: whisper.cpp SRT as timed paragraphs', () => {
  const srt = '1\n00:00:00,000 --> 00:00:04,000\nHello there.\n\n2\n00:00:10,500 --> 00:00:12,000\nSecond\nline.\n\n3\n00:01:05,000 --> 00:01:07,000\nLater.\n';
  const segs = J.ndSrtSegments(srt);
  assert.deepEqual(segs.map(s => s.start), [0, 10.5, 65]);
  assert.equal(segs[1].text, 'Second line.');
  assert.equal(J.ndSegmentsText(segs, 30), '[0:00] Hello there. Second line.\n\n[1:05] Later.');
});

// ---------- Chat tabs (3.7) ----------
test('Tabs: a tab has its own provider, model and note; other settings are shared', () => {
  const P = { _s: { provider: 'claude', models: { claude: 'opus' }, efforts: {}, history: true, time: true } };
  const A = J.ndNewSession(P, null, null), B = J.ndNewSession(P, A, 'note');
  P.S = A;
  B.cfg.provider = 'codex';
  B.cfg.models.claude = 'sonnet';
  assert.equal(A.cfg.provider, 'claude');
  assert.equal(A.models.claude, 'opus');
  assert.equal(B.cfg.provider, 'codex');
  assert.equal(P._s.provider, 'claude', 'a tab not in front leaves the defaults');
  A.cfg.provider = 'openrouter';
  assert.equal(P._s.provider, 'openrouter', 'the tab in front sets the default of new tabs');
  B.cfg.time = false;
  assert.equal(A.cfg.time, false, 'other settings are shared');
  assert.equal(B.target, 'note');
});

test('Tabs: an empty tab follows the open note; one with a conversation keeps its own', () => {
  const S = J.ndNewSession({ _s: { provider: 'claude', models: {}, efforts: {} } }, null, null);
  assert.equal(J.ndTabFollows(S), true);
  S.chats.set('claude', { rows: [{}], messages: [], id: null });
  assert.equal(J.ndTabFollows(S), false);
});

test('Tabs: state of a tab by icon and words', () => {
  const P = { s: { ai: { lang: 'en' } } };
  const S = J.ndNewSession({ _s: { provider: 'claude', models: {}, efforts: {} } }, null, null);
  assert.equal(J.ndTabState(P, S), null);
  S.unread = true; assert.equal(J.ndTabState(P, S).cls, 'is-unread');
  S.controller = {}; assert.equal(J.ndTabState(P, S).cls, 'is-running');
  S.queued = true; assert.equal(J.ndTabState(P, S).cls, 'is-queued');
  S.phase = 'approval'; assert.equal(J.ndTabState(P, S).cls, 'is-approval');
  for (const cls of ['is-unread', 'is-running', 'is-queued', 'is-approval']) assert.ok(cls);
  assert.ok(J.ndTabState(P, S).text.length > 0);
});

test('Tabs: at most the set number run at once, the others wait in order', async () => {
  let limit = 2;
  const q = new J.AIQueue(() => limit), order = [];
  const turn = async (name, ms) => {
    const c = new AbortController();
    await q.acquire(c.signal);
    order.push('start ' + name);
    await new Promise(r => setTimeout(r, ms));
    order.push('end ' + name);
    q.release();
  };
  await Promise.all([turn('a', 30), turn('b', 10), turn('c', 5), turn('d', 5)]);
  assert.deepEqual(order.slice(0, 2), ['start a', 'start b']);
  assert.equal(order.indexOf('start c') > order.indexOf('end b'), true);
  assert.equal(q.running, 0);
  // A waiting tab that is stopped leaves the queue.
  limit = 1;
  const c1 = new AbortController(), c2 = new AbortController();
  await q.acquire(c1.signal);
  const waiting = q.acquire(c2.signal);
  c2.abort();
  await assert.rejects(waiting);
  q.release();
  assert.equal(q.running, 0);
});

test('Tabs: files a request names, to warn when two tabs change the same file', () => {
  assert.deepEqual(J.ndRequestPaths({ file_path: '/v/a.md' }), ['/v/a.md']);
  assert.deepEqual(J.ndRequestPaths({ changes: [{ path: 'x\\y.md' }, { path: 'z.md' }] }), ['x/y.md', 'z.md']);
  assert.deepEqual(J.ndRequestPaths({ changes: { 'k.md': {} } }), ['k.md']);
  assert.deepEqual(J.ndRequestPaths({ command: 'ls' }), []);
});

// ---------- Actions ----------
test('New actions are in the menu after Document, and the model defaults asked for', () => {
  const ids = J.AI_MENU_DEFAULT;
  const i = ids.indexOf('ai-document');
  assert.deepEqual(ids.slice(i + 1, i + 3), ['ai-pdf-markdown', 'ai-transcribe']);
  assert.ok(J.aiAction('ai-pdf-markdown').pdfPicker);
  assert.ok(J.aiAction('ai-transcribe').mediaPicker);
  // The text of images (also scanned PDF pages and video frames) is read with Opus (2.11.2).
  for (const id of ['ai-diagram', 'ai-prompt', 'ai-run-instruction', 'ai-transcribe']) {
    assert.equal(J.aiAction(id).model, 'opus', id);
    assert.equal(J.aiAction(id).codex, 'strong:high', id);
  }
});

test('Selection in a PDF or reading view: only actions that read and add text', () => {
  for (const id of J.ND_SEL_ACTIONS) {
    const a = J.aiAction(id);
    assert.ok(a, id);
    assert.notEqual(a.applyMode === 'replace' && id !== 'ai-translate', true, id + ' would change the text');
  }
  assert.ok(!J.ND_SEL_ACTIONS.includes('ai-proofread'));
});

test('Audio and video: an action reads the transcript without its properties and info', () => {
  const md = '---\nsource: neurodian-transcript\nmedia: "[[a.mp3]]"\n---\n\n> [!info] Transcript\n> - Of: [[a.mp3]]\n\n[0:00] Hello.\n\n[0:30] Bye.\n';
  assert.equal(J.ndTranscriptText(md), '[0:00] Hello.\n\n[0:30] Bye.');
  assert.equal(J.ndTranscriptText('plain'), 'plain');
  assert.match(J.ND_IMAGE_INPUT, /attached image/);
});

// ---------- Read text or transcribe: where it writes (2.12.1) ----------
function vaultWith(files, texts, active) {
  const byPath = new Map(files.map(f => [f.path, f]));
  const resolvedLinks = {};
  for (const f of files) if (f.embeds) for (const e of f.embeds) (resolvedLinks[f.path] ||= {})[e.to] = 1;
  return {
    vault: { getAbstractFileByPath: p => byPath.get(p) || null, cachedRead: async f => texts[f.path] },
    workspace: { getActiveFile: () => active || null },
    metadataCache: {
      resolvedLinks,
      getFileCache: f => ({ embeds: (f.embeds || []).map(e => ({ link: e.link, original: e.original, position: e.position })) }),
      getFirstLinkpathDest: l => [...byPath.values()].find(f => f.name === l || f.path === l || f.basename === l) || null,
    },
  };
}
function mkFile(path, extra = {}) {
  const f = new obsidian.TFile();
  const name = path.split('/').pop();
  Object.assign(f, { path, name, basename: name.replace(/\.[^.]+$/, ''), extension: name.split('.').pop(), stat: { mtime: 0 }, ...extra });
  return f;
}
const tab = (target, talked) => ({ target, controller: null, chats: new Map(talked ? [['a', { rows: [1], id: 'x' }]] : []) });
const T = (k, v) => k + (v && v.name ? ':' + v.name : '');
test('Read text or transcribe: only a note the chat holds, not one it follows', () => {
  const held = mkFile('Held.md'), app = vaultWith([held], {});
  assert.equal(J.ndHeldNote({ ...plugin(), app, S: tab(held, true) }), held);
  // An empty conversation follows the note opened: nothing is held.
  assert.equal(J.ndHeldNote({ ...plugin(), app, S: tab(held, false) }), null);
  assert.equal(J.ndHeldNote({ ...plugin(), app, S: null }), null);
  assert.equal(J.ndHeldNote({ ...plugin(), app, S: tab(mkFile('Gone.md'), true) }), null);
  assert.equal(J.ndHeldNote({ ...plugin({ blocked: ['Private'] }), app: vaultWith([mkFile('Private/H.md')], {}), S: tab(mkFile('Private/H.md'), true) }), null);
});
function embedding() {
  const img = mkFile('pic.png');
  const text = '# A\n\nSee ![[pic.png]] here\nnext\n';
  const at = text.indexOf('![[pic.png]]');
  const host = mkFile('Host.md', { embeds: [{ to: 'pic.png', link: 'pic.png', original: '![[pic.png]]', position: { start: { offset: at }, end: { offset: at + 12 } } }], stat: { mtime: 5 } });
  const other = mkFile('Other.md', { embeds: [{ to: 'pic.png', link: 'pic.png', original: '![[pic.png]]', position: { start: { offset: 0 }, end: { offset: 12 } } }], stat: { mtime: 1 } });
  return { img, host, other, text, texts: { 'Host.md': text, 'Other.md': '![[pic.png]]\n' } };
}
test('Read text or transcribe: the notes that embed the file, below the line of the embed', async () => {
  const { img, host, other, text, texts } = embedding();
  const d = await J.ndEmbedHosts({ ...plugin(), app: vaultWith([img, host, other], texts) }, img);
  assert.deepEqual(d.map(x => x.host), [host, other]);
  assert.deepEqual(d[0].line, { text: 'See ![[pic.png]] here', from: text.indexOf('See'), to: text.indexOf('\nnext') });
  // The note open in front comes first.
  assert.equal((await J.ndEmbedHosts({ ...plugin(), app: vaultWith([img, host, other], texts, other) }, img))[0].host, other);
  assert.deepEqual(await J.ndEmbedHosts({ ...plugin(), app: vaultWith([img], {}) }, img), []);
});
test('Read text or transcribe: the places offered, in order', async () => {
  const { img, host, other, texts } = embedding(), held = mkFile('Held.md');
  const app = vaultWith([img, host, other, held], texts);
  const keys = async (p, at) => (await J.ndMediaDests(p, at)).map(d => d.key + (d.host ? '=' + d.host.basename : ''));
  // From the file menu: the note held, then the notes that embed the file, then a new note.
  assert.deepEqual(await keys({ ...plugin(), app, S: tab(held, true) }, { file: img, host: null }), ['held=Held', 'embed0=Host', 'embed1=Other', 'note']);
  assert.deepEqual(await keys({ ...plugin(), app, S: tab(held, false) }, { file: img, host: null }), ['embed0=Host', 'embed1=Other', 'note']);
  // On an embed: below it first; the held note next, unless it is the same note.
  const at = { file: img, host, text: 'x', from: 0, to: 1 };
  assert.deepEqual(await keys({ ...plugin(), app, S: tab(held, true) }, at), ['here=Host', 'held=Held', 'note']);
  assert.deepEqual(await keys({ ...plugin(), app, S: tab(host, true) }, at), ['here=Host', 'note']);
  assert.deepEqual(await keys({ ...plugin(), app }, { file: mkFile('lone.png'), host: null }), ['note']);
});
test('Read text or transcribe: at the end of a note the callout links to the file; transcripts are marked', () => {
  const p = { ...plugin(), app: { fileManager: { generateMarkdownLink: f => '[[' + f.name + ']]' } } };
  const md = J.ndMediaMarkdown(p, { where: 'end', kind: 'image', file: mkFile('pic.png'), host: mkFile('Held.md') }, [{ title: '', text: 'Hello', ai: true }], 0);
  assert.match(md, /^> \[!quote\] .+ — \[\[pic\.png\]\]\n> Hello$/);
  const below = J.ndMediaMarkdown(p, { where: 'below', kind: 'image', file: mkFile('pic.png'), host: mkFile('Held.md') }, [{ title: '', text: 'Hello', ai: true }], 0);
  assert.ok(!below.includes('[[pic.png]]'));
  const audio = J.ndMediaMarkdown(p, { where: 'below', kind: 'audio', file: mkFile('a.mp3'), host: mkFile('Held.md') }, [{ title: 'Speech', text: '[0:00] Hi.', method: 'Groq' }], 0);
  assert.match(audio, /^> \[!quote\|neurodian-transcript\]- /);
});
test('Audio and video: a transcript written in a note is found again', () => {
  const is = name => l => l === name;
  const below = '![[a.mp3]]\n> [!quote|neurodian-transcript]- Transcript (Groq)\n> [0:00] Hi.\n>\n> [0:30] Bye.\n\nAfter\n';
  assert.equal(J.ndCalloutTranscript(below, is('a.mp3')), '[0:00] Hi.\n\n[0:30] Bye.');
  assert.equal(J.ndCalloutTranscript(below, is('b.mp3')), '');
  // At the end of a note: by the link in its title, not the embed above it.
  const end = '![[b.mp3]]\n\n> [!quote|neurodian-transcript]- Transcript (Groq) — [[a.mp3]]\n> Hello\n';
  assert.equal(J.ndCalloutTranscript(end, is('a.mp3')), 'Hello');
  assert.equal(J.ndCalloutTranscript(end, is('b.mp3')), '');
  assert.equal(J.ndCalloutTranscript('> [!quote] [[a.mp3]]\n> not a transcript\n', is('a.mp3')), '');
  // Markdown links, and the last of two transcripts.
  assert.equal(J.ndCalloutTranscript('![](a%20b.mp3)\n> [!quote|neurodian-transcript]- T\n> One\n\n![](a%20b.mp3)\n> [!quote|neurodian-transcript]- T\n> Two\n', is('a b.mp3')), 'Two');
});
