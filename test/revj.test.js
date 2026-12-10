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
  // 2.12.8: one item, Import content (Use OCR or speech recognition since 2.12.13), with both in its submenu; 2.12.14:
  // with Make a document, above Structure the note.
  // 2.22.0: Come up with ideas comes first.
  assert.deepEqual(ids.slice(i + 1, i + 4), ['ai-ideas', 'ai-pdf-markdown', 'ai-structure']);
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

// ---------- A PDF embedded in a note, in reading view or while the note is edited (2.12.2) ----------
function fakeNode(parent, attrs = {}, cls = []) {
  const n = { nodeType: 1, parent, parentElement: parent, attrs, cls,
    getAttribute: k => (k in attrs ? attrs[k] : null),
    closest(sel) {
      for (let x = this; x; x = x.parent) {
        if (sel === '.internal-embed[src]' && x.cls.includes('internal-embed') && 'src' in x.attrs) return x;
        if (sel === '.internal-embed' && x.cls.includes('internal-embed')) return x;
        if (sel === 'img,video' && x.cls.some(c => c === 'img' || c === 'video')) return x;
        if (sel === '[data-page-number]' && 'data-page-number' in x.attrs) return x;
      }
      return null;
    },
    contains(o) { for (let x = o; x; x = x.parent) if (x === this) return true; return false; } };
  return n;
}
function selApp(mode) {
  const note = mkFile('Note.md'), pdf = mkFile('Paper.pdf');
  const container = fakeNode(null);
  const embed = fakeNode(container, { src: 'Paper.pdf#page=2' }, ['internal-embed', 'pdf-embed']);
  const page = fakeNode(embed, { 'data-page-number': '3' });
  const text = fakeNode(page);
  const plain = fakeNode(container);
  const view = { file: note, containerEl: container, getViewType: () => 'markdown', getMode: () => mode };
  const leaf = { view };
  const app = { workspace: { iterateAllLeaves: f => f(leaf) },
    metadataCache: { getFirstLinkpathDest: l => (l === 'Paper.pdf' ? pdf : null) } };
  return { p: { ...plugin(), app }, note, pdf, embed, text, plain, view };
}
test('Selected text in a PDF embedded in a note: in editing view as in reading view', () => {
  for (const mode of ['source', 'preview']) {
    const { p, pdf, embed, text, view } = selApp(mode);
    const at = J.ndSelView(p, text);
    assert.equal(at.kind, 'pdf', mode);
    assert.equal(at.file, pdf, mode);
    assert.equal(at.embed, embed, mode);
    assert.equal(at.view, view, mode);
    const doc = { getSelection: () => ({ isCollapsed: false, toString: () => 'Some text', anchorNode: text }) };
    const s = J.ndSelNow(p, doc);
    assert.deepEqual([s.file, s.viewFile.basename, s.page, s.text], [pdf, 'Note', 3, 'Some text'], mode);
  }
});
test('Selected text in a note: only in reading view, and as the note', () => {
  const ed = selApp('source');
  assert.equal(J.ndSelView(ed.p, ed.plain), null);
  const rd = selApp('preview');
  const at = J.ndSelView(rd.p, rd.plain);
  assert.equal(at.kind, 'md');
  assert.equal(at.file, undefined);
});

// ---------- A right-click on an embed, in editing or reading view (2.12.2) ----------
function embedView(mode, doc, embeds, extra = {}) {
  const note = mkFile('Note.md');
  const files = { 'pic.png': mkFile('pic.png'), 'a.mp3': mkFile('a.mp3'), 'Other.md': mkFile('Other.md'), 'Paper.pdf': mkFile('Paper.pdf') };
  const container = fakeNode(null), sections = [];
  const els = embeds.map(e => {
    const sec = e.section != null ? (sections[e.section] ||= fakeNode(container)) : container;
    return fakeNode(sec, { src: e.src }, ['internal-embed']);
  });
  const all = () => els;
  container.querySelectorAll = all;
  for (const sec of sections) if (sec) sec.querySelectorAll = () => els.filter(x => x.parent === sec);
  const view = { file: note, containerEl: container, getViewType: () => 'markdown', getMode: () => mode,
    editor: { getValue: () => doc, cm: { posAtDOM: el => embeds[els.indexOf(el)].pos } },
    previewMode: { containerEl: container, renderer: {
      getSectionInfo: el => { const e = embeds[els.indexOf(el)]; return e.lines ? { lineStart: e.lines[0], lineEnd: e.lines[1] } : null; },
      getSectionForElement: el => (el.parent !== container ? { el: el.parent } : null) } }, ...extra };
  const app = { workspace: { iterateAllLeaves: f => f({ view }) },
    metadataCache: { getFirstLinkpathDest: l => files[l] || null } };
  return { p: { ...plugin(), app }, view, els, files };
}
test('Right-click on an embed: the file, its kind and the actions offered', () => {
  const { p, els, files, view } = embedView('source', '![[pic.png]]\n', [{ src: 'pic.png', pos: 0 }]);
  const inner = fakeNode(els[0]);
  const e = J.ndEmbedNode(p, inner);
  assert.deepEqual([e.file, e.kind, e.view], [files['pic.png'], 'image', view]);
  for (const [src, kind] of [['a.mp3', 'audio'], ['Other.md', 'note'], ['Paper.pdf', 'pdf']]) {
    const x = embedView('preview', '', [{ src }]);
    assert.equal(J.ndEmbedNode(x.p, x.els[0]).kind, kind);
  }
  assert.ok(J.ND_EMBED_MENU.image.includes('ai-transcribe') && J.ND_EMBED_MENU.image.includes('ai-summarize'));
  assert.ok(J.ND_EMBED_MENU.pdf.includes('ai-pdf-markdown'));
  assert.ok(J.ND_EMBED_MENU.note.includes('ai-proofread') && !J.ND_EMBED_MENU.note.includes('ai-cite'));
  // An embed inside an embedded note belongs to that note: no menu here.
  const nested = fakeNode(els[0], { src: 'a.mp3' }, ['internal-embed']);
  assert.equal(J.ndEmbedNode(p, nested), null);
});
test('Right-click on an embed: its line in editing view, by the position of the widget', () => {
  const doc = 'Intro\n![[pic.png]]\ntext\n![[pic.png]]\n';
  const second = doc.lastIndexOf('![[pic.png]]');
  const { p, els, view, files } = embedView('source', doc, [{ src: 'pic.png', pos: 6 }, { src: 'pic.png', pos: second }]);
  assert.equal(J.ndEmbedLineOf(p, { view, el: els[1], file: files['pic.png'] }, doc), second);
  assert.equal(J.ndEmbedLineOf(p, { view, el: els[0], file: files['pic.png'] }, doc), 6);
});
test('Right-click on an embed: its line in reading view, by its section and its place in it', () => {
  const doc = '# A\n\n![[pic.png]]\n\n# B\n\n![[a.mp3]]\n\n![[pic.png]]\n';
  const second = doc.lastIndexOf('![[pic.png]]');
  const { p, els, view, files } = embedView('preview', doc, [
    { src: 'pic.png', section: 0, lines: [2, 2] }, { src: 'a.mp3', section: 1, lines: [6, 6] }, { src: 'pic.png', section: 2, lines: [8, 8] }]);
  assert.equal(J.ndEmbedLineOf(p, { view, el: els[2], file: files['pic.png'] }, doc), second);
  assert.equal(J.ndEmbedLineOf(p, { view, el: els[0], file: files['pic.png'] }, doc), doc.indexOf('![[pic.png]]'));
  assert.equal(J.ndEmbedLineOf(p, { view, el: els[1], file: files['a.mp3'] }, doc), doc.indexOf('![[a.mp3]]'));
  // Not alone on its line: nothing.
  const x = embedView('preview', 'See ![[pic.png]] here\n', [{ src: 'pic.png', section: 0, lines: [0, 0] }]);
  assert.equal(J.ndEmbedLineOf(x.p, { view: x.view, el: x.els[0], file: x.files['pic.png'] }, 'See ![[pic.png]] here\n'), -1);
});
test('Right-click on an embed: the action works on that line, wherever the cursor is', () => {
  const doc = 'Intro\n![[pic.png]]\n';
  const files = { 'pic.png': mkFile('pic.png') };
  const p = { ...plugin(), app: { metadataCache: { getFirstLinkpathDest: l => files[l] || null } } };
  const editor = { listSelections: () => [{ anchor: 0, head: 0 }], getValue: () => doc, posToOffset: () => 0 };
  const info = { file: mkFile('Note.md') };
  assert.equal(J.ndEmbedAt(p, editor, info), null);
  const at = J.ndEmbedAt(p, editor, info, { atEmbed: true, from: 6 });
  assert.deepEqual([at.kind, at.file, at.from, at.text], ['image', files['pic.png'], 6, '![[pic.png]]']);
});
test('Selected text in a note embedded in a note: the text of that note, in editing view too', () => {
  const note = mkFile('Note.md'), other = mkFile('Other.md');
  const container = fakeNode(null), embed = fakeNode(container, { src: 'Other' }, ['internal-embed', 'markdown-embed']), text = fakeNode(embed);
  const view = { file: note, containerEl: container, getViewType: () => 'markdown', getMode: () => 'source' };
  const app = { workspace: { iterateAllLeaves: f => f({ view }) }, metadataCache: { getFirstLinkpathDest: l => (l === 'Other' ? other : null) } };
  const at = J.ndSelView({ ...plugin(), app }, text);
  assert.deepEqual([at.kind, at.file, at.embed], ['md', other, embed]);
});

// ---------- Add readings (ruby, 2.12.2) ----------
test('Ruby: put around the words of the text, one after the other, the text unchanged', () => {
  const r = J.aiRubyApply('漢字を読み、漢字を書く。', [{ t: '漢字', r: 'かんじ' }, { t: '読', r: 'よ' }, { t: '漢字', r: 'かんじ' }, { t: '書', r: 'か' }]);
  assert.equal(r.text, '<ruby>漢字<rt>かんじ</rt></ruby>を<ruby>読<rt>よ</rt></ruby>み、<ruby>漢字<rt>かんじ</rt></ruby>を<ruby>書<rt>か</rt></ruby>く。');
  assert.equal(r.n, 4);
  assert.equal(r.text.replace(/<rt>[^<]*<\/rt>|<\/?ruby>/g, ''), '漢字を読み、漢字を書く。');
  // Latin letters over other scripts.
  assert.equal(J.aiRubyApply('Привет, мир', [{ t: 'Привет', r: 'privet' }, { t: 'мир', r: 'mir' }]).text, '<ruby>Привет<rt>privet</rt></ruby>, <ruby>мир<rt>mir</rt></ruby>');
  assert.equal(J.aiRubyApply('السلام', [{ t: 'السلام', r: 'as-salām' }]).text, '<ruby>السلام<rt>as-salām</rt></ruby>');
});
test('Ruby: words not found, empty or the same are skipped; the reading is escaped', () => {
  const r = J.aiRubyApply('東京', [{ t: '大阪', r: 'おおさか' }, { t: '東京', r: '' }, { t: '東京', r: '東京' }, { t: '東京', r: '<b>' }]);
  assert.equal(r.text, '<ruby>東京<rt>&lt;b&gt;</rt></ruby>');
  assert.equal(J.aiRubyApply('かな', []).n, 0);
});
test('Ruby: never in code, formulas, links, URLs, tags, HTML or ruby already there', () => {
  const text = '`漢字` $漢字$ [[漢字]] [漢字](漢字.md) https://x.jp/漢字 #漢字 <ruby>漢字<rt>かんじ</rt></ruby> 漢字';
  const r = J.aiRubyApply(text, [{ t: '漢字', r: 'かんじ' }]);
  assert.equal(r.n, 1);
  // Only the link text and the last word could take it: the first free place is the text of the Markdown link.
  assert.ok(r.text.includes('[<ruby>漢字<rt>かんじ</rt></ruby>](漢字.md)'));
  const fenced = '```\n漢字\n```\n漢字';
  assert.equal(J.aiRubyApply(fenced, [{ t: '漢字', r: 'かんじ' }]).text, '```\n漢字\n```\n<ruby>漢字<rt>かんじ</rt></ruby>');
});
test('Ruby: Latin first, then hiragana; the prompt says which', () => {
  assert.match(J.aiRubySystem('latin'), /Hepburn romaji.*Hanyu Pinyin/);
  assert.match(J.aiRubySystem('kana'), /hiragana/);
  assert.ok(J.AI_RUBY.rubyMenu && J.AI_RUBY.applyMode === 'replace');
});
test('Ruby (2.12.15): kana by default in Japanese, once for a Japanese interface still on Latin; kana for other languages', () => {
  const pl = (lang, ai = {}) => ({ lang, s: { ai: { ...ai } }, saved: 0, save() { this.saved++; } });
  // No mode chosen: kana in Japanese, Latin in other languages.
  assert.equal(J.aiRubyMode(pl('ja')), 'kana');
  assert.equal(J.aiRubyMode(pl('en')), 'latin');
  assert.equal(J.aiRubyMode(pl('ko')), 'latin');
  // Latin, the old default, in Japanese: kana, once; chosen again afterwards, kept.
  const p = pl('ja', { rubyMode: 'latin' });
  assert.equal(J.aiRubyMode(p), 'kana'); assert.equal(p.s.ai.rubyKanaDefault, true); assert.equal(p.saved, 1);
  p.s.ai.rubyMode = 'latin';
  assert.equal(J.aiRubyMode(p), 'latin');
  assert.equal(J.aiRubyMode(pl('en', { rubyMode: 'latin' })), 'latin');
  assert.equal(J.aiRubyMode(pl('en', { rubyMode: 'kana' })), 'kana');
  // Kana: hiragana for Japanese kanji, katakana for the words of other scripts.
  const k = J.aiRubySystem('kana');
  assert.match(k, /hiragana/); assert.match(k, /katakana/);
  // Hiragana for Japanese and Korean, katakana for the other languages; Chinese: its pinyin in katakana.
  assert.match(k, /Korean \(2\.12\.15\): its pronunciation in hiragana \(안녕하세요 あんにょんはせよ/);
  assert.match(k, /Hanja in Korean text get their Korean reading in hiragana/);
  assert.match(k, /Thai.*in katakana.*สวัสดี サワッディー/s);
  assert.match(k, /Chinese: its Hanyu Pinyin, the reading the Latin mode gives, written in katakana syllable by syllable/);
  assert.match(k, /你好 nǐ hǎo: ニーハオ/);
  assert.doesNotMatch(k, /アンニョンハセヨ|にーはお/);
  assert.match(J.aiRubySystem('latin'), /Chinese in Hanyu Pinyin with tone marks/);
  assert.doesNotMatch(k, /text that is not Japanese gets none/);
  assert.match(J.aiRubySystem(undefined), /katakana/);
});

// ---------- Read text or transcribe on a PDF or a note embed (2.12.3) ----------
test('Right-click on a PDF or a note embed: Read text or transcribe is offered', () => {
  assert.ok(J.ND_EMBED_MENU.pdf.includes('ai-transcribe'));
  assert.ok(J.ND_EMBED_MENU.note.includes('ai-transcribe'));
});
test('A note embed: the images, audio and video it embeds, each once, in order', () => {
  const files = { 'a.png': mkFile('a.png'), 'b.mp3': mkFile('b.mp3'), 'c.mp4': mkFile('c.mp4'), 'd.md': mkFile('d.md'), 'e.pdf': mkFile('e.pdf') };
  const note = mkFile('Note.md');
  const embeds = ['b.mp3', 'a.png', 'd.md', 'b.mp3', 'c.mp4#t=10', 'e.pdf', 'missing.png'].map(link => ({ link }));
  const p = { ...plugin(), app: { metadataCache: { getFileCache: () => ({ embeds }), getFirstLinkpathDest: l => files[l] || null } } };
  assert.deepEqual(J.ndNoteMedia(p, note).map(x => x.file.name + ':' + x.kind), ['b.mp3:audio', 'a.png:image', 'c.mp4:video']);
});
test('Stop ends the wait for a page drawn while the window is hidden', async () => {
  const c = new AbortController();
  const never = new Promise(() => {});
  const w = J.ndAbortable(never, c.signal);
  c.abort();
  await assert.rejects(w, e => e.kind === 'cancelled');
  assert.equal(await J.ndAbortable(Promise.resolve(5), new AbortController().signal), 5);
});

// ---------- Web videos (2.12.4) ----------
test('A web video: the page of its player or link, for yt-dlp', () => {
  const u = J.ndWebVideoUrl;
  assert.equal(u('https://www.youtube-nocookie.com/embed/jNQXAC9IVRw'), 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  assert.equal(u('https://youtu.be/jNQXAC9IVRw?t=3'), 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  assert.equal(u('https://releases.obsidian.md/youtube?v=jNQXAC9IVRw'), 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  assert.equal(u('https://player.vimeo.com/video/76979871'), 'https://vimeo.com/76979871');
  assert.equal(u('https://www.tiktok.com/player/v1/7300000000000000000'), 'https://www.tiktok.com/embed/7300000000000000000');
  assert.equal(u('https://player.bilibili.com/player.html?bvid=BV1xx411c7mD&amp;autoplay=0'), 'https://www.bilibili.com/video/BV1xx411c7mD');
  assert.equal(u('https://www.dailymotion.com/embed/video/x8abc12'), 'https://www.dailymotion.com/video/x8abc12');
  assert.equal(u('https://maps.google.com/maps?q=x&output=embed'), null);
  assert.equal(u('https://example.com/video.mp4'), null);
  assert.equal(u('file:///etc/passwd'), null);
});
test('A web video line: an iframe or ![](URL) on its own line', () => {
  const o = J.ndWebVideoOf;
  assert.equal(o('<iframe src="https://www.youtube-nocookie.com/embed/jNQXAC9IVRw" style="width:100%" allowfullscreen></iframe>').url, 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  assert.equal(o('![](https://www.youtube.com/watch?v=jNQXAC9IVRw)').url, 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  assert.equal(o('![](https://vimeo.com/76979871)').url, 'https://vimeo.com/76979871');
  assert.equal(o('see ![](https://vimeo.com/76979871)'), null);
  assert.equal(o('[link](https://vimeo.com/76979871)'), null);
  assert.equal(o('![[clip.mp4]]'), null);
});
test('A web video as the file of a transcript: a safe name, links to its address', () => {
  const f = J.ndWebFile('https://vimeo.com/1', 'A/B: "C" #1 [x]', { parent: { path: 'Notes' } });
  assert.equal(f.basename, 'A B C 1 x');
  assert.equal(f.url, 'https://vimeo.com/1');
  assert.equal(f.parent.path, 'Notes');
  assert.ok(J.ND_EMBED_MENU.web.includes('ai-transcribe') && J.ND_EMBED_MENU.web.includes('ai-summarize-media') && !J.ND_EMBED_MENU.web.includes('ai-summarize'));
});
test('yt-dlp errors: its last ERROR line', () => {
  assert.equal(J.ndYtdlpError('WARNING: x\nERROR: [youtube] abc: Video unavailable\n'), '[youtube] abc: Video unavailable');
  assert.equal(J.ndYtdlpError('', new Error('spawn ENOENT')), 'spawn ENOENT');
});
test('yt-dlp is found by its file in the PATH, without running it', async () => {
  const fs = require('fs'), os = require('os'), path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-ytdlp-'));
  const name = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
  const old = process.env.PATH;
  try {
    // The PATH first; the usual folders (Homebrew, ~/.local/bin) are added after it.
    process.env.PATH = dir;
    fs.writeFileSync(path.join(dir, 'yt-dlp-not-it'), '');
    fs.writeFileSync(path.join(dir, name), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    assert.equal((await J.ndYtdlp({})).bin, path.join(dir, name));
  } finally { process.env.PATH = old; fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---------- Long audio, a part at a time (2.12.8) ----------
test('Cuts of long audio: about every part, at the quietest place, the same as cutting all at once', async () => {
  const rate = 100, n = rate * 3600, s = new Float32Array(n).fill(0.5);
  for (let t = 595; t < 3600; t += 600) s.fill(0, t * rate, t * rate + 20);   // a short silence near each 600 s
  const src = J.ndPcmMemory(s, rate);
  const cuts = [0];
  while (cuts[cuts.length - 1] < n) cuts.push(await J.ndNextCut(src, cuts[cuts.length - 1], 600));
  assert.equal(cuts[cuts.length - 1], n);
  assert.equal(cuts.length - 1, 7);   // cut at 595, 1195 … 3595, then the end
  for (const c of cuts.slice(1, -1)) assert.ok(Math.abs((c / rate) % 600 - 595) < 1, 'cut at a silence: ' + c / rate);
  // A short audio is one part.
  assert.equal(await J.ndNextCut(J.ndPcmMemory(new Float32Array(rate * 30), rate), 0, 600), rate * 30);
});
test('A WAV written by afconvert: its samples found after the chunks before them', async () => {
  const fs = require('fs'), os = require('os'), path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-wav-'));
  try {
    const fllr = Buffer.alloc(8 + 30); fllr.write('FLLR', 0); fllr.writeUInt32LE(30, 4);
    const fmt = Buffer.alloc(8 + 16); fmt.write('fmt ', 0); fmt.writeUInt32LE(16, 4);
    const data = Buffer.alloc(8 + 8); data.write('data', 0); data.writeUInt32LE(8, 4); data.writeInt16LE(16384, 8); data.writeInt16LE(-32768, 10);
    const head = Buffer.alloc(12); head.write('RIFF', 0); head.writeUInt32LE(4 + fmt.length + fllr.length + data.length, 4); head.write('WAVE', 8);
    const f = path.join(dir, 'a.wav'); fs.writeFileSync(f, Buffer.concat([head, fmt, fllr, data]));
    const h = await J.ndWavData(f);
    assert.equal(h.offset, 12 + fmt.length + fllr.length + 8);
    assert.equal(h.length, 4);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('The WAV of long audio: afconvert on macOS, ffmpeg elsewhere, 16 kHz mono 16-bit', () => {
  const [a, aa] = J.ndPcmCommand('afconvert', '/v/in.m4a', '/t/out.wav');
  assert.equal(a, '/usr/bin/afconvert');
  assert.deepEqual(aa, ['-f', 'WAVE', '-d', 'LEI16@16000', '-c', '1', '/v/in.m4a', '/t/out.wav']);
  const [f, fa] = J.ndPcmCommand('C:\\ffmpeg\\bin\\ffmpeg.exe', 'C:\\v\\in.webm', 'C:\\t\\out.wav');
  assert.equal(f, 'C:\\ffmpeg\\bin\\ffmpeg.exe');
  for (const x of ['-vn', '-ac', '1', '-ar', '16000', 'pcm_s16le', 'wav']) assert.ok(fa.includes(x), x);
  assert.equal(fa[fa.indexOf('-i') + 1], 'C:\\v\\in.webm');
  assert.equal(fa[fa.length - 1], 'C:\\t\\out.wav');
});
