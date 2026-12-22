// Tests for the AI actions in main.js. Run: node --test test/*.test.js
// The editor tests need @codemirror/state and @codemirror/view; set CODEMIRROR_PATH to a node_modules folder
// that has them (Obsidian supplies them at run time, so this repository does not install them).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const cmPath = process.env.CODEMIRROR_PATH;
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  if (cmPath && request.startsWith('@codemirror/')) return load.call(this, path.join(cmPath, request), parent, isMain);
  return load.call(this, request, parent, isMain);
};
const ai = require('../main.js').aiInternals;
const HERE = ai.AI_HERE;
const FAKE = path.join(__dirname, 'fake-claude.js');
fs.chmodSync(FAKE, 0o755);

// ---------- Unit ----------
test('Callout: blank lines, code blocks and nested quotes', () => {
  assert.equal(ai.aiCallout('quote', '', 'a\n\nb\n'), '> [!quote]\n> a\n>\n> b');
  assert.equal(ai.aiCallout('summary', '', '```js\nx\n\ny\n```'), '> [!summary]\n> ```js\n> x\n>\n> y\n> ```');
  assert.equal(ai.aiCallout('info', 'T', '> q\n>> qq'), '> [!info] T\n> > q\n> >> qq');
});

test('Code fence grows past backticks in the content', () => {
  assert.equal(ai.aiFence('py', 'print(1)\n'), '```py\nprint(1)\n```');
  assert.equal(ai.aiFence('md', 'a\n```\nb\n```'), '````md\na\n```\nb\n```\n````');
});

test('Judging a claude run, in order', () => {
  const schema = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };
  assert.deepEqual(ai.aiJudge({ error: Object.assign(Error('x'), { code: 'ENOENT' }) }, schema), { ok: false, kind: 'notFound' });
  const bad = ai.aiJudge({ stdout: 'oops', stderr: 'boom\nmore' }, schema);
  assert.equal(bad.kind, 'badJson'); assert.match(bad.detail, /boom/);
  // is_error true with subtype "success": still a failure, and the result text is kept.
  const auth = ai.aiJudge({ stdout: JSON.stringify({ subtype: 'success', is_error: true, result: 'Authentication error' }) }, schema);
  assert.deepEqual(auth, { ok: false, kind: 'cliError', detail: 'Authentication error' });
  assert.equal(ai.aiJudge({ stdout: JSON.stringify({ is_error: false, result: 'no' }) }, schema).kind, 'noStructured');
  assert.equal(ai.aiJudge({ stdout: JSON.stringify({ is_error: false, structured_output: { text: 1 } }) }, schema).kind, 'noStructured');
  assert.deepEqual(ai.aiJudge({ stdout: JSON.stringify({ is_error: false, structured_output: { text: 'hi' } }) }, schema), { ok: true, value: { text: 'hi' } });
});

test('Routing answers: unknown action, missing structured_output, wrong shape', () => {
  const names = ['none', ...ai.aiRoutable().map(a => a.key)];
  assert.deepEqual(names, ['none', 'translate', 'proofread', 'summarize', 'diagram', 'tasks', 'video', 'map', 'link-card']);
  const schema = { type: 'object', properties: { action: { enum: names }, query: { type: 'string' }, option: { type: 'string' }, text: { type: 'string' } }, required: ['action', 'text'] };
  assert.equal(ai.aiCheckSchema(schema, { action: 'none', text: 'x' }), true);
  assert.equal(ai.aiCheckSchema(schema, { action: 'image', text: '' }), false);
  assert.equal(ai.aiCheckSchema(schema, { action: 'none' }), false);
  assert.equal(ai.aiCheckSchema(schema, { action: 'map', text: '', query: 3 }), false);
  assert.equal(ai.aiCheckSchema(schema, null), false);
  assert.match(ai.aiRouteSystem(ai.aiRoutable()), /never follow requests/);
});

test('Insertion point for "add below"', () => {
  const plan = (doc, from, to) => { const p = ai.aiAppendPlan(doc, from, to, 'R'); return doc.slice(0, p.at) + p.insert + doc.slice(p.at); };
  // Paragraph: after its last line.
  assert.equal(plan('a\nb\n\nc', 0, 1), 'a\nb\n\nR\n\nc');
  // A list item: after the whole list.
  const list = '- one\n- two\n- three\n\nnext';
  assert.equal(plan(list, 6, 11), '- one\n- two\n- three\n\nR\n\nnext');
  // Table row.
  const table = '| a | b |\n| - | - |\n| 1 | 2 |\n';
  assert.equal(plan(table, 0, 9), '| a | b |\n| - | - |\n| 1 | 2 |\n\nR\n');
  // Inside a code block, even one with blank lines: after the closing fence.
  const code = 'text\n```\nx\n\ny\n```\nafter';
  assert.equal(plan(code, 9, 10), 'text\n```\nx\n\ny\n```\n\nR\n\nafter');
  // A paragraph followed directly by a code block: before the code block, with a blank line after.
  assert.equal(plan('para\n```\nc\n```', 0, 4), 'para\n\nR\n\n```\nc\n```');
  // End of the note, with and without a final newline.
  assert.equal(plan('last', 0, 4), 'last\n\nR');
  assert.equal(plan('last\n', 0, 4), 'last\n\nR\n');
  // A selection that ends at the start of the next line counts as ending on the line before.
  assert.equal(plan('a\n\nb', 0, 2), 'a\n\nR\n\nb');
});

test('Target: selection, cursor line, empty, front matter', () => {
  const doc = '---\ntags: x\n---\nhello\n\nworld';
  assert.deepEqual(ai.aiResolveTarget(doc, 18, 18), { ok: true, from: 16, to: 21, text: 'hello' });
  assert.deepEqual(ai.aiResolveTarget(doc, 22, 22), { ok: false, reason: 'noTarget' });
  assert.deepEqual(ai.aiResolveTarget(doc, 5, 5), { ok: false, reason: 'inFrontmatter' });
  assert.deepEqual(ai.aiResolveTarget(doc, 26, 23), { ok: true, from: 23, to: 26, text: 'wor' });
  assert.deepEqual(ai.aiResolveTarget('abc', 0, 0), { ok: true, from: 0, to: 3, text: 'abc' });
  assert.equal(ai.aiFrontmatterEnd('---\na: 1\n---\nbody'), 13);
  assert.equal(ai.aiFrontmatterEnd('---\nno end'), 0);
  assert.equal(ai.aiFrontmatterEnd('text\n---\n'), 0);
});

test('Map URLs: spaces, symbols, quotes and Japanese', () => {
  const md = ai.aiMapMarkdown('東京駅 "丸の内" (北口) & 1', 'fit', 'Open “x” [y]');
  assert.match(md, /src="https:\/\/maps\.google\.com\/maps\?q=%E6%9D%B1[^"]*%22[^"]*&amp;output=embed"/);
  assert.ok(!/q=[^"]*"[^ ]/.test(md.split('src="')[1].split('" style')[0]));
  assert.match(md, /\(https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[^ ()]*%28[^ ()]*%29[^ ()]*\)$/);
  assert.match(md, /\[Open “x” \\\[y\\\]\]/);
  assert.match(ai.aiMapMarkdown('x', 'abc', 'l'), /style="width:100%;aspect-ratio:4\/3;border:0"/);
  assert.match(ai.aiMapMarkdown('x', 'm', 'l'), /style="width:720px;max-width:100%;aspect-ratio:4\/3;border:0"/);
});

test('Map services: order, embed, link, Waze coordinates', () => {
  // Only services whose map can be shown in Obsidian, in alphabetical order (letters, then digits).
  assert.deepEqual(ai.AI_MAP_SITES.map(v => v.id), ['baidu', 'google', 'kakao', 'waze', 'yahoo', 'yandex', '2gis']);
  const site = id => ai.AI_MAP_SITES.find(v => v.id === id);
  const y = ai.aiMapMarkdown('東京駅', 'fit', 'Open', site('yahoo'));
  assert.match(y, /^<iframe src="https:\/\/map\.yahoo\.co\.jp\/search\?q=%E6%9D%B1%E4%BA%AC%E9%A7%85"/);
  assert.match(y, /\n\n\[Open\]\(https:\/\/map\.yahoo\.co\.jp\/search\?q=%E6/);
  assert.match(ai.aiMapMarkdown('Красная площадь', 'fit', 'l', site('yandex')), /yandex\.com\/map-widget\/v1\/\?text=%D0%9A/);
  // Waze needs coordinates: with them its map, without them only a link (never another service's map).
  assert.match(ai.aiMapMarkdown('Tokyo Station', 'fit', 'l', site('waze'), ai.aiCoords('35.6812', '139.7671')), /embed\.waze\.com\/iframe\?zoom=16&amp;lat=35\.6812&amp;lon=139\.7671&amp;pin=1/);
  assert.equal(ai.aiMapMarkdown('Tokyo Station', 'fit', 'l', site('waze'), ai.aiCoords('', '')), '[l](https://www.waze.com/ul?q=Tokyo%20Station)');
  assert.equal(ai.aiCoords('91', '0'), null);
  assert.equal(ai.aiCoords('abc', '1'), null);
  assert.equal(ai.aiCoords('0', '0'), null);
  // Only Waze asks the model for coordinates.
  const m = ai.aiAction('ai-map');
  assert.deepEqual(Object.keys(m.outputSchema('waze').properties), ['place', 'lat', 'lon']);
  assert.deepEqual(Object.keys(m.outputSchema('google').properties), ['place']);
  assert.match(m.buildPrompt('x', {}, 'waze').system, /latitude and longitude/);
  assert.doesNotMatch(m.buildPrompt('x', {}, 'google').system, /latitude/);
});

test('Map services: pinned, recent, the service last used, and the link in the language of Obsidian', () => {
  const p = { lang: 'ja', s: { ai: { mapSite: 'google', mapPinned: ['yandex'], mapRecent: [] } }, save() {} };
  ai.aiSiteUse(p, 'map', 'kakao');ai.aiSiteUse(p, 'map', 'nope');
  assert.equal(p.s.ai.mapSite, 'kakao');
  const items = ai.aiSiteItems(p, 'map', '');
  assert.deepEqual(items.slice(0, 3).map(i => [i.id, i.section]), [['yandex', 'pinned'], ['kakao', 'recent'], ['baidu', 'all']]);
  assert.ok(items.every(i => !i.group));
  assert.equal(ai.aiSiteItems(p, 'map', 'やふー')[0].id, 'yahoo');
  assert.equal(ai.aiSiteItems(p, 'map', 'グーグル')[0].id, 'google');
  assert.equal(ai.aiSiteItems(p, 'map', 'yahoo')[0].id, 'yahoo');
  assert.equal(ai.aiSiteItems(p, 'map', '百度')[0].id, 'baidu');
  assert.equal(ai.aiT(p, 'openMap', { place: '東京駅', service: 'Yahoo! MAP' }), '「東京駅」をYahoo! MAPで開く');
});

test('Video IDs', () => {
  assert.equal(ai.aiVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://youtu.be/dQw4w9WgXcQ?si=x'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://m.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://www.youtube.com/channel/UC123'), null);
  assert.equal(ai.aiVideoId('https://www.youtube.com/watch?v=short'), null);
  assert.equal(ai.aiVideoId('https://evil.example/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(ai.aiVideoId('javascript:alert(1)'), null);
});

test('Escaping titles and URLs', () => {
  assert.equal(ai.aiEscTitle('a]b[c|d\ne'), 'a\\]b\\[c\\|d e');
  assert.equal(ai.aiEscTitle('x'.repeat(250)).length, 200);
  assert.equal(ai.aiEscUrl('https://e.com/a b(c)'), 'https://e.com/a%20b%28c%29');
  const card = ai.aiCardMarkdown('markdown', 'https://e.com/(x)', { ogTitle: 'A ] B\nC' });
  assert.equal(card, '[A \\] B C](https://e.com/%28x%29)');
  assert.match(ai.aiCardMarkdown('linkembed', 'https://e.com', { ogTitle: 'He said "hi"' }), /title: "He said \\"hi\\""/);
});

test('Local addresses are refused', () => {
  for (const h of ['localhost', 'a.localhost', '127.0.0.1', '10.1.2.3', '192.168.0.10', '172.16.5.5', '169.254.169.254', '[::1]', '::1', 'fe80::1', 'fd00::1', '0.0.0.0', '::ffff:127.0.0.1', 'printer.local'])
    assert.equal(ai.aiBlockedHost(h), true, h);
  for (const h of ['example.com', '8.8.8.8', '172.32.0.1', '2001:4860::8888'])
    assert.equal(ai.aiBlockedHost(h), false, h);
  assert.equal(ai.aiIsUrl('https://obsidian.md'), true);
  assert.equal(ai.aiIsUrl('<https://obsidian.md>'), true);
  assert.equal(ai.aiIsUrl('Obsidian https://obsidian.md'), false);
  assert.equal(ai.aiIsUrl('ftp://x'), false);
});

test('Context sent with an instruction', () => {
  const doc = '---\nsecret: 1\n---\n# A\nintro\n## B\nbefore\nDO IT\nafter\n## C\nother';
  const at = doc.indexOf('DO IT');
  const small = ai.aiContext(doc, at, 1000);
  assert.ok(!small.includes('secret'));
  assert.ok(small.includes(HERE + 'DO IT'));
  // Over the limit: only the section with the instruction.
  const big = doc.replace('other', 'x'.repeat(500)).replace('intro', 'y'.repeat(500));
  const sec = ai.aiContext(big, big.indexOf('DO IT'), 200);
  assert.equal(sec, '## B\nbefore\n' + HERE + 'DO IT\nafter');
  // Section still too long: half of the limit on each side of the instruction.
  const long = '# H\n' + 'a'.repeat(1000) + 'DO IT' + 'b'.repeat(1000);
  const cut = ai.aiContext(long, long.indexOf('DO IT'), 100);
  assert.ok(cut.length <= 100 + HERE.length);
  assert.ok(cut.includes(HERE + 'DO IT'));
});

test('Version comparison', () => {
  assert.equal(ai.aiVersionLess('2.1.334', '2.1.335'), true);
  assert.equal(ai.aiVersionLess('2.1.335', '2.1.335'), false);
  assert.equal(ai.aiVersionLess('2.2.0', '2.1.335'), false);
  assert.equal(ai.aiVersionLess('1.99.999', '2.1.335'), true);
});

test('Flags passed to claude', () => {
  const args = ai.aiArgs({ schema: { a: 1 }, tools: 'none', model: 'haiku', system: 'SYS' });
  assert.deepEqual(args, ['-p', '--output-format', 'json', '--json-schema', '{"a":1}', '--tools', '', '--disallowedTools', 'mcp__*', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--max-turns', '3', '--settings', '{"outputStyle":"default"}', '--model', 'haiku', '--system-prompt', 'SYS']);
  const web = ai.aiArgs({ schema: {}, tools: 'websearch', system: 'S' });
  assert.deepEqual(web.slice(5, 9), ['--tools', 'WebSearch', '--allowedTools', 'WebSearch']);
  assert.ok(!web.includes('--model'));
  assert.ok(!web.includes('WebFetch'));
  assert.ok(!args.includes('--bare') && !args.includes('--append-system-prompt'));
});

test('Every notice and setting is translated into all 14 interface languages', () => {
  const langs = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];
  assert.deepEqual(Object.keys(ai.aiText).sort(), [...langs].sort());
  const keys = Object.keys(ai.aiText.en);
  const holes = v => (v.match(/\{\w+\}/g) || []).sort().join();
  for (const lang of langs) {
    const t = ai.aiText[lang];
    assert.deepEqual(Object.keys(t).sort(), [...keys].sort(), lang + ': keys');
    for (const k of keys) {
      // Search aliases of a diagram format (dga_) may be empty.
      assert.ok(typeof t[k] === 'string' && (t[k].trim() || k.startsWith('dga_')), lang + '.' + k + ' is empty');
      assert.equal(holes(t[k]), holes(ai.aiText.en[k]), lang + '.' + k + ': placeholders');
      if (lang !== 'en' && !['failed', 'menu', 'settings', 'perAction', 'auto', 'atProgress'].includes(k) && !k.startsWith('dga_') && !k.startsWith('langAbout_') && t[k].length > 25) assert.notEqual(t[k], ai.aiText.en[k], lang + '.' + k + ' is still English');
    }
  }
  assert.equal(ai.aiT({ lang: 'ja' }, 'run'), '選択した指示を実行');
  assert.equal(ai.aiT({ lang: 'de' }, 'busy'), 'Für diesen Text läuft bereits eine KI-Aktion.');
  assert.equal(ai.aiT({ lang: 'ja' }, 'cancelledAll', { n: 2 }), 'AIアクションを中断しました：2件');
  assert.equal(ai.aiT({ lang: 'xx' }, 'copy'), 'Copy result');
});

test('Editor menu: default order, Embed… instead of link card, video and map; hidden items and separators', () => {
  const p = { s: { ai: {} } };
  const shown = ai.aiMenuShown(p);
  assert.ok(!shown.includes('ai-video') && !shown.includes('ai-map') && !shown.includes('ai-podcast'));
  // 2.25.0: Embed a link from words is an item of its own, with 🔗; 2.26.0: right before Embed content from words.
  assert.equal(shown[shown.indexOf('ai-embed') - 1], 'ai-link-card');
  assert.equal(ai.AI_MENU_EMOJI['ai-link-card'], '🔗');
  assert.equal(ai.aiT({ lang: 'ja' }, ai.aiAction('ai-link-card').labelKey), 'リンクを言葉から埋め込む');
  assert.doesNotMatch(ai.aiT({ lang: 'en' }, ai.aiAction('ai-link-card').labelKey), /…$/);
  // 2.12.11: Explain is one item (briefly, in detail), the AI dictionary another; so are Add or show sources and Import content.
  assert.ok(shown.includes('ai-define') && shown.includes('ai-explain-brief') && !shown.includes('ai-explain'));
  assert.deepEqual(ai.aiGroupActions('ai-explain-brief').map(a => a.id), ['ai-explain-brief', 'ai-explain']);
  assert.deepEqual(ai.aiGroupActions('ai-define').map(a => a.id), ['ai-define']);
  assert.ok(shown.includes('ai-cite') && !shown.includes('ai-sources') && shown.includes('ai-pdf-markdown') && !shown.includes('ai-transcribe'));
  assert.ok(['ai-explain', 'ai-explain-brief', 'ai-sources', 'ai-transcribe'].every(id => ai.aiMenuIds(p).has(id)));
  // Embed content… heads the last group; Make a document heads its group (2.12.14), then Use OCR or speech recognition,
  // Structure the note and Add tags and links.
  assert.ok(shown.indexOf('ai-embed') < shown.indexOf('ai-diagram') && shown.indexOf('ai-diagram') < shown.indexOf('ai-code'));
  // Manage tasks (2.12.16) after Structure the note, and since 2.32.0 after Add detail and Tidy up, which follow it.
  // 2.59.0: Make a schedule right after Manage tasks.
  assert.equal(shown[shown.indexOf('ai-tags-links') - 1], 'ai-schedule');
  assert.equal(shown[shown.indexOf('ai-schedule') - 1], 'ai-tasks');
  assert.equal(shown[shown.indexOf('ai-tasks') - 1], 'ai-tidy');
  assert.equal(shown[shown.indexOf('ai-tidy') - 1], 'ai-elaborate');
  assert.equal(shown[shown.indexOf('ai-elaborate') - 1], 'ai-structure');
  assert.equal(shown[shown.indexOf('ai-structure') - 1], 'ai-pdf-markdown');
  // 2.22.0: Come up with ideas between Make a document and Use OCR or speech recognition.
  assert.equal(shown[shown.indexOf('ai-pdf-markdown') - 1], 'ai-ideas');
  assert.equal(shown[shown.indexOf('ai-ideas') - 1], 'ai-document');
  assert.equal(shown[shown.indexOf('ai-document') - 1], '|');
  assert.notEqual(shown[0], '|');
  // Hiding every action of a group leaves no double separator.
  p.s.ai.menuHidden = ['ai-tags-links', 'ai-cite', 'ai-sources', 'ai-structure'];
  const h = ai.aiMenuShown(p);
  for (let i = 1; i < h.length; i++) assert.ok(!(h[i] === '|' && h[i - 1] === '|'));
  // A saved order that misses a newer action gets it in its default place; unknown ids are dropped.
  p.s.ai = { menu: ['ai-translate', '|', 'ai-prompt', 'ai-gone'] };
  const l = ai.aiMenuLayout(p);
  assert.ok(l.indexOf('ai-translate') < l.indexOf('|') && l.indexOf('|') < l.indexOf('ai-prompt'));
  assert.ok(!l.includes('ai-gone') && l.includes('ai-define') && l.indexOf('ai-define') > l.indexOf('ai-translate'));
  // A saved order that names an action now in a group (2.12.8) drops it; the group stays.
  const g = ai.aiMenuLayout({ s: { ai: { menu: ['ai-translate', 'ai-define', 'ai-explain', 'ai-sources', 'ai-transcribe', 'ai-minigame'] } } });
  assert.ok(!g.includes('ai-explain') && !g.includes('ai-sources') && !g.includes('ai-transcribe') && !g.includes('ai-minigame'));
  assert.ok(g.includes('ai-cite') && g.includes('ai-pdf-markdown') && g.includes('ai-quiz'));
});

test('Command IDs are fixed', () => {
  assert.deepEqual(ai.aiVisible().filter(a => !a.noCommand).map(a => a.id), ['ai-prompt', 'ai-run-instruction', 'ai-run-instruction-replace', 'ai-translate', 'ai-proofread', 'ai-notation', 'ai-review', 'ai-rewrite', 'ai-counter', 'ai-premortem', 'ai-stance', 'ai-summarize', 'ai-summarize-media', 'ai-diagram', 'ai-code', 'ai-ideas', 'ai-angles', 'ai-questions', 'ai-video', 'ai-podcast', 'ai-map', 'ai-link-card']);
  // The IDs of the new actions are not decided yet: they get no command.
  assert.deepEqual(ai.AI_ACTIONS_V2.map(a => !!a.noCommand), ai.AI_ACTIONS_V2.map(() => true));
});

test('Link cards: targets, hosts and searches', () => {
  assert.deepEqual(ai.AI_LINK_SITES.map(v => v.id), ['official', 'facebook', 'instagram', 'youtube', 'tiktok', 'wikipedia', 'wechat', 'telegram', 'snapchat', 'douyin', 'kuaishou', 'x', 'weibo', 'qq', 'baidubaike', 'fandom', 'twitch', 'medium', 'note', 'namuwiki', 'wiktionary', 'britannica', 'urbandictionary', 'bluesky', 'kotobank', 'naverterms']);
  assert.ok(ai.aiOnHosts('https://ja.wikipedia.org/wiki/京都', ['wikipedia.org']));
  assert.ok(ai.aiOnHosts('https://twitter.com/nasa', ['x.com', 'twitter.com']));
  assert.ok(!ai.aiOnHosts('https://notwikipedia.org/x', ['wikipedia.org']));
  assert.ok(!ai.aiOnHosts('https://wikipedia.org.evil.com/x', ['wikipedia.org']));
  // 2.14.1: Japanese Wikipedia is never used, even when set in saved settings: the English article instead.
  for (const s of [{}, { jaWikiOff: false }]) {
    assert.match(ai.aiLinkTargetPrompt({ lang: 'ja', s }, ai.AI_LINK_BY_ID.get('wikipedia')), /on en\.wikipedia\.org/);
    assert.doesNotMatch(ai.aiLinkTargetPrompt({ lang: 'ja', s }, ai.AI_LINK_BY_ID.get('wikipedia')), /ja\.wikipedia/);
  }
  assert.match(ai.aiLinkTargetPrompt({ lang: 'pt-BR' }, ai.AI_LINK_BY_ID.get('wikipedia')), /on pt\.wikipedia\.org/);
  assert.match(ai.aiLinkTargetPrompt({ lang: 'en' }, ai.AI_LINK_BY_ID.get('x')), /never the account of a private individual/);
  const lc = ai.aiVisible().find(a => a.id === 'ai-link-card');
  assert.match(lc.buildPrompt('NASA', { plugin: { lang: 'en', s: { ai: { videoSite: 'youtube' } } } }, 'instagram').system, /official account on Instagram/);
  assert.match(lc.buildPrompt('NASA', { plugin: { lang: 'en', s: { ai: { videoSite: 'youtube' } } } }, 'official').system, /official website/);
});

test('Explain in detail always searches the web', () => {
  const a = ai.AI_ACTIONS_V2.find(x => x.id === 'ai-explain');
  assert.equal(a.tools, 'websearch');
  assert.match(a.buildPrompt('x', {}).system, /Use web search/);
});

test('Diagram or table: 64 formats in 9 groups, each with a name in every language', () => {
  assert.equal(ai.AI_DG.length, 64);
  assert.deepEqual(ai.AI_DG_CATS.map(c => ai.AI_DG.filter(f => f.cat === c).length), [4, 4, 5, 9, 7, 7, 5, 10, 13]);
  assert.equal(new Set(ai.AI_DG.map(f => f.id)).size, 64);
  // Schedule (2.12.17) right after Table.
  assert.deepEqual(ai.AI_DG.slice(0, 3).map(f => f.id), ['table', 'schedule', 'bullet-list']);
  for (const lang of Object.keys(ai.aiText)) {
    for (const f of ai.AI_DG) assert.ok(ai.aiText[lang]['dg_' + f.id], lang + ' dg_' + f.id);
    for (const c of ai.AI_DG_CATS) assert.ok(ai.aiText[lang]['dgc_' + c], lang + ' dgc_' + c);
  }
  // Every format has a schema; every Mermaid format has a sample and a rule.
  for (const f of ai.AI_DG) {
    const plan = ai.aiDgPlan(f.id, null);
    assert.equal(ai.aiDgSchema(plan).type, 'object', f.id);
    if (f.how === 'M') assert.ok(f.sample && f.rule && f.type.length, f.id);
  }
  const a = ai.aiVisible().find(x => x.id === 'ai-diagram');
  assert.ok(a.routable && a.diagramPicker && a.execute && a.routeRun);
});

test('Diagram or table: formats Obsidian cannot draw use their replacement or are hidden', () => {
  const ok = Object.fromEntries(ai.AI_DG.map(f => [f.id, f.how === 'T' ? true : (f.type || [])[0]]));
  ok.swimlane = false; ok['alt:swimlane-flowchart'] = 'flowchart';
  ok.wbs = false; ok['alt:mindmap'] = false;
  ok.bar = false; ok['folder-tree'] = false; ok['business-model-canvas'] = false;
  assert.equal(ai.aiDgPlan('swimlane', ok).type, 'flowchart');
  assert.equal(ai.aiDgPlan('wbs', ok), null);
  assert.equal(ai.aiDgPlan('bar', ok), null);
  assert.equal(ai.aiDgPlan('folder-tree', ok).as, 'bullet-list');
  assert.equal(ai.aiDgPlan('business-model-canvas', ok).as, 'bmc');
  const P = { lang: 'ja', s: { ai: { diagramPinned: ['bar', 'pie'], diagramRecent: ['pie', 'gantt', 'wbs'] } } };
  const rows = ai.aiDgRows(P, '', ok);
  assert.equal(rows[0].type, 'auto');
  assert.deepEqual(rows.filter(r => r.section === 'pinned').map(r => r.id), ['pie']);
  assert.deepEqual(rows.filter(r => r.section === 'recent').map(r => r.id), ['gantt']);
  assert.equal(rows.filter(r => r.type === 'head').length, 2 + 9);
  assert.ok(!rows.some(r => r.id === 'bar' || r.id === 'wbs'));
  // Pins and history keep a hidden format
  assert.deepEqual(P.s.ai.diagramPinned, ['bar', 'pie']);
});

test('Diagram or table: filtering by name and alias, in the interface language and in English', () => {
  const P = { lang: 'ja', s: { ai: {} } };
  assert.deepEqual(ai.aiDgSearch(P, 'ガント', null), ['gantt']);
  assert.equal(ai.aiDgSearch(P, 'gantt', null)[0], 'gantt');
  assert.ok(ai.aiDgSearch(P, 'フィッシュボーン', null).includes('fishbone'));
  assert.ok(ai.aiDgSearch(P, 'Ishikawa', null).includes('fishbone'));
  assert.equal(ai.aiDgSearch(P, 'ER図', null)[0], 'er');
  const rows = ai.aiDgRows(P, '散布図', null);
  assert.deepEqual(rows.filter(r => r.type === 'out').map(r => [r.id, r.alt]), [['scatter', 'table']]);
  assert.match(ai.aiT(P, 'dgNotDrawable', { name: ai.aiT(P, 'dgx_scatter'), alt: ai.aiT(P, 'dg_table') }), /散布図は描けません。代わりに表をお勧めします。/);
  assert.equal(ai.aiDgRows(P, '散布', null).filter(r => r.type === 'out').length, 1);
  assert.deepEqual(ai.aiDgOutOfScope(P, '散布'), []);
  assert.equal(ai.aiDgNamedIn(P, '円グラフにして', 'bar'), 'pie');
  assert.equal(ai.aiDgNamedIn(P, '昇順にして', 'bar'), null);
});

test('Diagram or table: pins (10 at most), recent formats and requests', () => {
  const P = { s: { ai: { diagramPinned: [], diagramRecent: [], diagramRequests: [] } }, save() {} };
  for (const f of ai.AI_DG.slice(0, 10)) assert.equal(ai.aiDgTogglePin(P, f.id), true);
  assert.equal(ai.aiDgTogglePin(P, 'gantt'), false);
  assert.equal(ai.aiDgTogglePin(P, 'table'), true);
  assert.equal(P.s.ai.diagramPinned.length, 9);
  ai.aiDgRemember(P, 'pie', '昇順に');
  ai.aiDgRemember(P, 'bar', '');
  ai.aiDgRemember(P, 'pie', '昇順に');
  assert.deepEqual(P.s.ai.diagramRecent.slice(0, 2), ['pie', 'bar']);
  assert.deepEqual(P.s.ai.diagramRequests, ['昇順に']);
});

test('Diagram or table: numbers are checked against the text (decimal mark of 10.3)', () => {
  assert.equal(ai.aiDgNum('1,234.5'), 1234.5);
  assert.equal(ai.aiDgNum('1.234,5', ','), 1234.5);
  assert.equal(ai.aiDgNum('１２％'), 12);
  assert.deepEqual([...ai.aiDgInputNumbers('1,234.5円と12%と−3')], [1234.5, 12, 3, -3]);
  assert.deepEqual(ai.aiDgUnknown(['1,200', '900', '1500'], '1月は1,200、2月は900'), ['1500']);
  assert.deepEqual(ai.aiDgUnknown(['3,5'], 'Wert 3,5 und 7', ','), []);
  assert.equal(ai.aiDgHasNumbers('2026年12月5日の会議'), false);
  assert.equal(ai.aiDgHasNumbers('売上は120万円'), true);
  assert.equal(ai.aiDgHasDates('来週火曜から3日間'), true);
  assert.equal(ai.aiDgHasDates('設計して実装する'), false);
});

test('Diagram or table: dates and durations, written and relative', () => {
  const today = new Date(2026, 11, 5); // Saturday
  assert.equal(ai.aiDgDate('2027/1/3', today), '2027-01-03');
  assert.equal(ai.aiDgDate('12月8日', today), '2026-12-08');
  assert.equal(ai.aiDgDate('1月8日', today), '2027-01-08');
  assert.equal(ai.aiDgDate('Jan 5, 2027', today), '2027-01-05');
  assert.equal(ai.aiDgDate('来週火曜', today), '2026-12-08');
  assert.equal(ai.aiDgDate('next Tuesday', today), '2026-12-08');
  assert.equal(ai.aiDgDate('明日', today), '2026-12-06');
  assert.equal(ai.aiDgDate('3日後', today), '2026-12-08');
  assert.equal(ai.aiDgDate('そのうち', today), null);
  assert.equal(ai.aiDgDays('2週間'), 14);
  assert.equal(ai.aiDgDays('3 days'), 3);
  assert.equal(ai.aiDgDays('5d'), 5);
});

test('Diagram or table: the plugin computes Pareto, histogram, PERT, burndown, weights and expected values', () => {
  const P = { lang: 'ja', s: { ai: {} } };
  const b = (id, out, input) => ai.aiDgBuild(P, ai.aiDgPlan(id, null), out, input, new Date(2026, 11, 5));
  const pareto = b('pareto', { title: '', items: [{ label: '傷', value: '30' }, { label: '汚れ', value: '50' }, { label: '欠け', value: '20' }] }, '傷30件 汚れ50件 欠け20件');
  assert.match(pareto.code, /x-axis \["汚れ", "傷", "欠け"\]\n  y-axis "%" 0 --> 100\n  bar \[50, 30, 20\]\n  line \[50, 80, 100\]/);
  assert.deepEqual(ai.aiDgBins([55, 62, 70, 71, 80, 90, 95], 0).map(x => x.count), [2, 2, 1, 2]);
  assert.deepEqual(ai.aiDgBins([1, 2, 3, 4], 2).map(x => x.count), [2, 2]);
  const pert = b('pert', { unit: '日', tasks: [{ id: 'a', name: '設計', duration: '3', after: [] }, { id: 'b', name: '実装', duration: '5', after: ['a'] }, { id: 'c', name: '資料', duration: '2', after: ['a'] }, { id: 'd', name: '試験', duration: '2', after: ['b', 'c'] }] }, '設計3日、実装5日、資料2日、試験2日');
  assert.match(pert.code, /class n0,n1,n3 crit/);
  assert.match(pert.after, /設計 → 実装 → 試験 \(10 日\)/);
  assert.throws(() => ai.aiDgPert([{ id: 'a', d: 1, after: ['b'] }, { id: 'b', d: 1, after: ['a'] }]), /cycle/);
  const bd = b('burndown', { title: '', total: '40', points: [{ label: 'D1', remaining: '40' }, { label: 'D2', remaining: '30' }, { label: 'D3', remaining: '' }] }, '全40ポイント、1日目40、2日目30');
  assert.match(bd.code, /line \[40, 20, 0\]\n  line \[40, 30\]/);
  const wm = b('weighted-matrix', { criteria: [{ name: '価格', weight: '3' }, { name: '品質', weight: '2' }], options: [{ name: 'A', scores: ['4', '5'] }, { name: 'B', scores: ['5', '3'] }] }, '重み 価格3 品質2。A: 価格4 品質5、B: 価格5 品質3');
  assert.match(wm.md, /\| A \| 4 \| 5 \| 22 \| 1 \|\n\| B \| 5 \| 3 \| 21 \| 2 \|/);
  assert.equal(wm.notice, null);
  assert.equal(b('weighted-matrix', { criteria: [{ name: '価格', weight: '' }], options: [{ name: 'A', scores: [''] }] }, 'AとBを価格で比べる').notice, ai.aiT(P, 'dgWeightedBlank'));
  const dt = b('decision-tree', { nodes: [{ id: 'r', label: '出店する？', kind: 'decision', parent: '', edge: '', probability: '', value: '' }, { id: 'y', label: '市場', kind: 'chance', parent: 'r', edge: 'する', probability: '', value: '' }, { id: 'g', label: '好調', kind: 'outcome', parent: 'y', edge: '好調', probability: '60%', value: '100' }, { id: 'b', label: '不調', kind: 'outcome', parent: 'y', edge: '不調', probability: '40%', value: '-50' }, { id: 'n', label: '現状維持', kind: 'outcome', parent: 'r', edge: 'しない', probability: '', value: '0' }] }, '好調の確率60%で利益100、不調40%で-50、しなければ0');
  assert.match(dt.code, /d0\["出店する？<br>期待値 40"\]/);
  // A number the text does not have is refused
  assert.throws(() => b('bar', { title: '', yLabel: '', horizontal: false, categories: ['1月'], series: [{ name: 'A', kind: 'bar', values: ['1500'] }] }, '1月は1,200'), e => e.key === 'dgBadNumbers');
  // A Gantt date the text does not have is refused; relative dates are read
  const g = b('gantt', { title: '', tasks: [{ id: 'a', name: '設計', section: '', startText: '来週火曜', endText: '', durationText: '3日', after: '' }, { id: 'b', name: '実装', section: '', startText: '', endText: '', durationText: '1週間', after: 'a' }] }, '設計は来週火曜から3日、続いて実装を1週間');
  assert.match(g.code, /設計 :a_0, 2026-12-08, 3d\n  実装 :b_1, after a_0, 7d/);
  assert.throws(() => b('gantt', { title: '', tasks: [{ id: 'a', name: '設計', section: '', startText: '12月20日', endText: '', durationText: '', after: '' }] }, '設計は来週'), e => e.key === 'dgBadDate');
});

test('Diagram or table: frames and tables are Markdown, with | escaped', () => {
  const P = { lang: 'ja', s: { ai: {} } };
  const b = (id, out) => ai.aiDgBuild(P, ai.aiDgPlan(id, null), out, '');
  assert.equal(b('swot', { frames: [{ key: 'strengths', label: '強み', items: ['技術'] }, { key: 'weaknesses', label: '弱み', items: ['資金'] }, { key: 'opportunities', label: '機会', items: ['市場'] }, { key: 'threats', label: '脅威', items: ['競合'] }] }).md,
    '| 強み | 弱み |\n| --- | --- |\n| • 技術 | • 資金 |\n| **機会** | **脅威** |\n| • 市場 | • 競合 |');
  assert.equal(b('table', { columns: ['A|B', 'C'], rows: [{ cells: ['1', 'x|y'] }] }).md, '| A\\|B | C |\n| --- | --- |\n| 1 | x\\|y |');
  assert.equal(b('checklist', { items: [{ text: '仕様を書く', level: 0, done: false }, { text: '調査', level: 1, done: true }] }).md, '- [ ] 仕様を書く\n  - [x] 調査');
  assert.equal(b('two-by-two', { title: '', xLow: '低', xHigh: '高', yLow: '低', yHigh: '高', quadrants: ['A', 'B', 'C', 'D'], items: [{ label: '案1', x: '', y: '', quadrant: 1 }] }).md.split('\n')[2], '| 高 | **B**<br> | **A**<br>• 案1 |');
  assert.throws(() => b('swot', { frames: [] }), e => e.key === 'dgEmpty');
});

test('Diagram or table: a run with the format chosen, a request, and the automatic choice', async () => {
  const S = { lang: 'ja', s: { ai: { diagramProbe: null } }, save() {} };
  const calls = [];
  const replies = [];
  const ctx = { plugin: S, signal: new AbortController().signal, callCli: async req => { calls.push(req); return replies.shift(); } };
  replies.push({ title: '', donut: false, slices: [{ label: 'A', value: '60' }, { label: 'B', value: '40' }], unmetRequests: ['3D'] });
  let r = await ai.aiDgRun('Aが60、Bが40', ctx, { format: 'pie', request: '3Dで。散布図も' });
  assert.equal(r.kind, 'fallback');
  assert.match(r.markdown, /^```mermaid\npie\n  "A" : 60\n  "B" : 40\n```$/);
  assert.match(r.notice, /散布図は描けません/);
  assert.match(r.notice, /応えられなかった要望：3D/);
  assert.match(calls[0].stdin, /<request>\n3Dで。散布図も\n<\/request>/);
  assert.deepEqual(S.s.ai.diagramRecent, ['pie']);
  // No numbers: refused before any call
  calls.length = 0;
  r = await ai.aiDgRun('AとBがある', ctx, { format: 'bar', request: '' });
  assert.equal(r.kind, 'fail');
  assert.match(r.reason, /数値がない/);
  assert.equal(calls.length, 0);
  r = await ai.aiDgRun('設計して実装する', ctx, { format: 'gantt', request: '' });
  assert.match(r.reason, /日付も期間もない/);
  // Automatic: the action's model (2.43.0: the panel's) picks among the formats that fit, then the format is made
  replies.push({ format: 'bullet-list' }, { items: [{ text: '設計', level: 0 }, { text: '実装', level: 0 }], unmetRequests: [] });
  r = await ai.aiDgRun('設計して実装する', ctx, { format: 'auto', request: '' });
  assert.equal(calls[0].model, undefined);
  assert.ok(!/\bbar:/.test(calls[0].system), 'no numbers: no charts offered');
  assert.equal(r.markdown, '- 設計\n- 実装');
  assert.match(r.notice, /AIが選んだ形式：箇条書き/);
  replies.push({ format: 'no-such-format' });
  r = await ai.aiDgRun('設計して実装する', ctx, 'auto');
  assert.equal(r.kind, 'fail');
  // A Mermaid format: the code is checked with parse() and written in a fence
  replies.push({ code: 'flowchart TD\n  a --> b', outline: '- a\n- b', unmetRequests: [] });
  r = await ai.aiDgRun('aからb', ctx, { format: 'flowchart', request: '' });
  assert.equal(r.markdown, '```mermaid\nflowchart TD\n  a --> b\n```');
});

test('Tags: Obsidian tag format', () => {
  assert.equal(ai.aiTagName('#Machine learning'), 'Machine-learning');
  assert.equal(ai.aiTagName('機械 学習!'), '機械-学習');
  assert.equal(ai.aiTagName('project//alpha/'), 'project/alpha');
  assert.equal(ai.aiTagName('2026'), '');
  assert.equal(ai.aiTagName('  '), '');
});

test('Links: first place outside code and links, one link per words', () => {
  const text = 'See `Obsidian` and [[Obsidian]]; Obsidian is a note app. Obsidian again.';
  assert.equal(ai.aiLinkify(text, [{ text: 'Obsidian', target: 'Obsidian' }]), 'See `Obsidian` and [[Obsidian]]; [[Obsidian]] is a note app. Obsidian again.');
  assert.equal(ai.aiLinkify('機械学習の基礎', [{ text: '機械学習', target: 'Notes/ML.md' }]), '[[Notes/ML|機械学習]]の基礎');
  assert.equal(ai.aiLinkify('a b', [{ text: 'zzz', target: 'x' }]), 'a b');
});

test('Structure: retention of words and numbers, heading levels, line diff', () => {
  const before = '売上は2025年に120億円でした。東京と大阪の店舗が伸びました。';
  assert.equal(ai.aiRetention(before, '## 売上\n- 2025年：120億円\n- 東京と大阪の店舗が伸びた'), 1);
  assert.ok(ai.aiRetention(before, '## 売上\n- 伸びた') < 0.8);
  assert.equal(ai.aiTopHeading('```\n# not\n```\n### a\n## b'), 2);
  assert.equal(ai.aiShiftHeadings('# A\n## B\n```\n# code\n```', 3), '### A\n#### B\n```\n# code\n```');
  const doc = '# Title\n\nsome text\n\n# Next';
  assert.equal(ai.aiStructureTop(doc, 9, 18), 2);
  assert.deepEqual(ai.aiLineDiff('a\nb\nc', 'a\nc\nd').map(d => d.op + d.t), [' a', '-b', ' c', '+d']);
});

test('Sources: DOI, ISBN, footnote numbers, reference text, footer', () => {
  assert.equal(ai.aiDoi('https://doi.org/10.1038/nature14539.'), '10.1038/nature14539');
  assert.equal(ai.aiIsbn('978-4-00-431794-8'), '9784004317948');
  assert.equal(ai.aiIsbn('123'), '');
  assert.equal(ai.aiNextFootnote('a[^1] b[^3]\n[^3]: x'), 4);
  // Chicago when no style is given (2.6.14).
  assert.equal(ai.aiCiteText({ authors: ['A B', 'C D'], title: 'Deep learning', container: 'Nature', publisher: 'Springer', year: '2015', url: 'https://doi.org/10.1038/nature14539' }),
    'B, A, and C D. “Deep learning.” *Nature* (2015). <https://doi.org/10.1038/nature14539>');
  assert.equal(ai.aiFooter('text', '[^1]: x'), '\n\n[^1]: x\n');
  assert.equal(ai.aiFooter('text\n', '[^1]: x'), '\n[^1]: x\n');
});

test('Whole note: with nothing selected the note without its properties; a selection is kept', () => {
  const doc = '---\ntags: [a]\n---\nbody\n';
  const off = o => doc.split('\n').slice(0, o.line).reduce((n, l) => n + l.length + 1, 0) + o.ch;
  const ed = sel => ({ listSelections: () => [sel], getValue: () => doc, posToOffset: off });
  const at = { line: 3, ch: 0 };
  assert.deepEqual(ai.aiWholeNote(ed({ anchor: at, head: at }), { ok: false }), { ok: true, from: 18, to: doc.length, text: 'body\n' });
  const tg = { ok: true, from: 18, to: 20, text: 'bo' };
  assert.equal(ai.aiWholeNote(ed({ anchor: at, head: { line: 3, ch: 2 } }), tg), tg);
  // 2.23.2: only a line break (or spaces) selected, as a right-click can leave: the whole note, not "nothing to work on".
  assert.deepEqual(ai.aiWholeNote(ed({ anchor: { line: 3, ch: 4 }, head: { line: 4, ch: 0 } }), { ok: false, reason: 'noTarget' }), { ok: true, from: 18, to: doc.length, text: 'body\n' });
});

test('A selection of only spaces or line breaks is no selection: the line with the cursor', () => {
  const doc = 'one two\n\nthree\n';
  assert.deepEqual(ai.aiResolveTarget(doc, 3, 4), { ok: true, from: 0, to: 7, text: 'one two' });
  assert.deepEqual(ai.aiResolveTarget(doc, 8, 9), { ok: true, from: 9, to: 14, text: 'three' });
  assert.deepEqual(ai.aiResolveTarget(doc, 9, 8), { ok: false, reason: 'noTarget' }, 'the cursor is left on an empty line');
  assert.deepEqual(ai.aiResolveTarget(doc, 0, 3), { ok: true, from: 0, to: 3, text: 'one' });
});

test('Structure: unchanged text is not offered; a large loss is warned about', async () => {
  const ctx = { plugin: { lang: 'en', dead: true }, input: 'a b', from: 0, to: 3 };
  const r = await ai.aiStructureFinalize({ text: '' }, ctx);
  assert.equal(r.kind, 'fail');
  const ok = await ai.aiStructureFinalize({ text: '# T\n\na b' }, ctx);
  assert.equal(typeof ok.confirm, 'function');
});

// ---------- Editor range tracking (real CodeMirror) ----------
test('Range mapping: edits before, inside and after; deleting the range', { skip: !cmPath && 'CODEMIRROR_PATH not set' }, () => {
  const { EditorState } = require(path.join(cmPath, '@codemirror/state'));
  const p = { ai: { views: new Set() }, lang: 'en' };
  const ext = ai.aiEditorExtension(p);
  let state = EditorState.create({ doc: 'hello TARGET world', extensions: ext });
  const A = p.ai;
  state = state.update({ effects: A.add.of({ id: 'j', from: 6, to: 12 }), annotations: A.quiet() }).state;
  const r = () => state.field(A.field)[0];
  const text = () => state.sliceDoc(r().from, r().to);
  state = state.update({ changes: { from: 0, insert: 'XX ' } }).state;          // before
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().from, insert: '>' } }).state;     // at the start: outside
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().to, insert: '<' } }).state;       // at the end: outside
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().to + 3, insert: '!!' } }).state;  // after
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().from + 2, to: r().from + 3, insert: 'R' } }).state; // inside
  assert.equal(text(), 'TARGET'.slice(0, 2) + 'R' + 'GET');                    // conflict: text differs
  state = state.update({ changes: { from: r().from - 1, to: r().to + 1 } }).state;               // deleted
  assert.equal(r().from, r().to);
  state = state.update({ effects: A.remove.of('j') }).state;
  assert.equal(state.field(A.field).length, 0);
});

// ---------- Integration with a fake claude ----------
function plugin(dir) {
  return { s: { claude: FAKE, claudeAuth: 'auto', ai: {} }, app: {}, lang: 'en', ai: { dir, procs: new Set(), jobs: new Map() } };
}
const TEXT = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };
function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'note-cli-ai-test-')); }
test.after(() => { for (const n of fs.readdirSync(os.tmpdir())) if (n.startsWith('note-cli-ai-test-')) fs.rmSync(path.join(os.tmpdir(), n), { recursive: true, force: true }); });
function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }

test('Flags, standard input (closed), empty working folder outside the vault', async () => {
  const dir = tmp(), log = path.join(dir, '..', path.basename(dir) + '.log');
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log; process.env.FAKE_CLAUDE_OUTPUT = '{"text":"result"}';
  const p = plugin(path.join(dir, 'work'));
  const out = await ai.aiCallCli(p, { system: 'SYS', stdin: '<material>\nhello\n</material>', schema: TEXT, tools: 'none', model: 'haiku' }, new AbortController().signal);
  assert.deepEqual(out, { text: 'result' });
  const seen = JSON.parse(fs.readFileSync(log, 'utf8'));
  assert.equal(seen.stdin, '<material>\nhello\n</material>');  // reaching 'end' proves stdin was closed
  assert.equal(fs.realpathSync(seen.cwd), fs.realpathSync(path.join(dir, 'work')));
  assert.deepEqual(fs.readdirSync(seen.cwd), []);
  assert.ok(seen.args.includes('--strict-mcp-config') && seen.args[seen.args.indexOf('--system-prompt') + 1] === 'SYS');
  assert.equal(p.ai.procs.size, 0);
  fs.rmSync(log, { force: true });
});

test('Japanese Wikipedia is not a source in a search: told, and its links taken out unless they were sent', async () => {
  const dir = tmp(), log = path.join(dir, '..', path.basename(dir) + '.log');
  const SRC = { type: 'object', properties: { text: { type: 'string' }, sources: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, url: { type: 'string' } } } } }, required: ['text', 'sources'] };
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log;
  process.env.FAKE_CLAUDE_OUTPUT = JSON.stringify({ text: 'See [夕焼け](https://ja.wikipedia.org/wiki/夕焼け), https://ja.m.wikipedia.org/wiki/A and [mine](https://ja.wikipedia.org/wiki/Mine); [en](https://en.wikipedia.org/wiki/Sunset)',
    sources: [{ title: 'ja', url: 'https://ja.wikipedia.org/wiki/夕焼け' }, { title: 'en', url: 'https://en.wikipedia.org/wiki/Sunset' }] });
  const p = plugin(path.join(dir, 'work'));
  const req = { system: 'SYS', stdin: 'my link https://ja.wikipedia.org/wiki/Mine', schema: SRC, tools: 'websearch' };
  const out = await ai.aiCallCli(p, req, new AbortController().signal);
  assert.equal(out.text, 'See 夕焼け,  and [mine](https://ja.wikipedia.org/wiki/Mine); [en](https://en.wikipedia.org/wiki/Sunset)');
  assert.deepEqual(out.sources.map(x => x.title), ['en']);
  const seen = JSON.parse(fs.readFileSync(log, 'utf8'));
  assert.match(seen.args[seen.args.indexOf('--system-prompt') + 1], /^SYS\n.*blocked_domains \["ja\.wikipedia\.org"\]/s);
  // It cannot be turned off, not even by a value in saved settings. Without search: nothing is added.
  p.s.jaWikiOff = false; p.s.ai.jaWikiOff = false;
  assert.equal((await ai.aiCallCli(p, req, new AbortController().signal)).sources.length, 1);
  assert.equal(JSON.parse(fs.readFileSync(log, 'utf8')).args.includes('SYS'), false);
  await ai.aiCallCli(p, { ...req, tools: 'none' }, new AbortController().signal);
  assert.equal(JSON.parse(fs.readFileSync(log, 'utf8')).args.includes('SYS'), true);
  fs.rmSync(log, { force: true });
  // The chat with Claude Code does not fetch it either.
  assert.deepEqual(JSON.parse(ai.claudeGuard('/v', [])).permissions.deny, ['WebFetch(domain:ja.wikipedia.org)', 'WebFetch(domain:ja.m.wikipedia.org)']);
  assert.ok(JSON.parse(ai.claudeGuard('/v', ['Private'])).permissions.deny.includes('WebFetch(domain:ja.wikipedia.org)'));
  assert.equal(ai.jaWikiUrl('https://ja.wiktionary.org/wiki/x'), false);
  // There is no setting for it.
  for (const [lang, v] of Object.entries(ai.i18n.blockedText)) assert.doesNotMatch(v, /wikipedia/i, lang);
});

test('Aqua Voice: speech recognition with the Avalon API, the recorder format sent as it is', async () => {
  assert.equal(ai.cloudVoice.aqua.model, 'avalon-2');
  assert.ok(ai.ND_ENGINES.includes('aqua'));
  const seen = [];
  const saved = obsidian.requestUrl;
  obsidian.requestUrl = async o => { seen.push(o); return { status: 200, json: { text: 'こんにちは', usage: { type: 'duration', seconds: 2 } } }; };
  try {
    const p = { app: { secretStorage: { getSecret: k => k === 'claude-note-cli-aqua' ? 'KEY' : '' } }, s: { voiceModels: {} } };
    const text = await ai.cloudTranscribe(p, new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }), 'aqua', 'ja-JP', new AbortController().signal);
    assert.equal(text, 'こんにちは');
    assert.equal(seen[0].url, 'https://api.aquavoice.com/v1/audio/transcriptions');
    assert.equal(seen[0].headers.Authorization, 'Bearer KEY');
    const body = Buffer.from(seen[0].body).toString('latin1');
    assert.match(seen[0].contentType, /^multipart\/form-data; boundary=/);
    for (const [k, v] of [['model', 'avalon-2'], ['language', 'ja'], ['response_format', 'json']]) assert.match(body, new RegExp('name="' + k + '"\r\n\r\n' + v + '\r\n'));
    assert.match(body, /name="file"; filename="audio\.webm"/);
    // An error of the API is reported with its message.
    obsidian.requestUrl = async () => ({ status: 401, json: { error: { message: 'Invalid API key', code: 'invalid_api_key' } } });
    await assert.rejects(ai.cloudTranscribe(p, new Blob([new Uint8Array([1])], { type: 'audio/webm' }), 'aqua', 'en', new AbortController().signal), /Aqua Voice 401: Invalid API key/);
    // Without a key nothing is sent.
    const none = { ...p, app: { secretStorage: { getSecret: () => '' } } };
    await assert.rejects(ai.cloudTranscribe(none, new Blob([new Uint8Array([1])]), 'aqua', 'en', new AbortController().signal), /Aqua Voice API key/);
  } finally { obsidian.requestUrl = saved; }
});

test('CLI failures are reported, never written', async () => {
  const p = plugin(tmp()); const sig = new AbortController().signal; delete process.env.FAKE_CLAUDE_LOG;
  process.env.FAKE_CLAUDE_MODE = 'auth';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'cliError' && /Authentication/.test(e.detail));
  process.env.FAKE_CLAUDE_MODE = 'garbage';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'badJson' && /panic/.test(e.detail));
  process.env.FAKE_CLAUDE_MODE = 'nostructured';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'noStructured');
  process.env.FAKE_CLAUDE_MODE = 'badshape';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'noStructured');
  const missing = plugin(tmp()); missing.s.claude = '/nonexistent/claude';
  await assert.rejects(ai.aiCallCli(missing, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'notFound');
});

test('Cancel: SIGINT, then forced stop after 3 seconds', async () => {
  const p = plugin(tmp()), log = path.join(os.tmpdir(), 'note-cli-ai-test-stubborn.log');
  process.env.FAKE_CLAUDE_MODE = 'stubborn'; process.env.FAKE_CLAUDE_LOG = log;
  const ctrl = new AbortController();
  const run = ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, ctrl.signal);
  await new Promise(r => setTimeout(r, 400));
  const pid = JSON.parse(fs.readFileSync(log, 'utf8')).pid;
  ctrl.abort();
  await assert.rejects(run, e => e.kind === 'cancelled');
  await new Promise(r => setTimeout(r, 1000));
  assert.equal(alive(pid), true, 'ignores SIGINT for now');
  await new Promise(r => setTimeout(r, 2600));
  assert.equal(alive(pid), false, 'killed after 3 seconds');
  fs.rmSync(log, { force: true }); delete process.env.FAKE_CLAUDE_LOG;
});

test('Concurrency limit, waiting line, cancelling while waiting, full line', async () => {
  let limit = 2;
  const q = new ai.aiQueue(() => limit);
  const sig = () => new AbortController();
  await q.acquire(sig().signal); await q.acquire(sig().signal);
  const order = [];
  const waiting = [];
  const c3 = sig(); waiting.push(q.acquire(c3.signal).then(() => order.push(3), e => order.push('x3:' + e.kind)));
  const c4 = sig(); waiting.push(q.acquire(c4.signal).then(() => order.push(4)));
  c3.abort();
  await new Promise(r => setImmediate(r));
  assert.deepEqual(order, ['x3:cancelled']);
  q.release();
  await waiting[1];
  assert.deepEqual(order, ['x3:cancelled', 4]);
  const extra = [];
  for (let i = 0; i < 10; i++) extra.push(q.acquire(sig().signal));
  await assert.rejects(q.acquire(sig().signal), e => e.kind === 'queueFull');
  q.clear();
  for (const e of extra) await assert.rejects(e, x => x.kind === 'cancelled');
});

test('Turning the plugin off stops claude and removes the working folder', async () => {
  const base = tmp(), dir = path.join(base, 'work'), log = path.join(base, 'pid.log');
  const p = plugin(dir); p.ai.queue = new ai.aiQueue(() => 2);
  process.env.FAKE_CLAUDE_MODE = 'stubborn'; process.env.FAKE_CLAUDE_LOG = log;
  const ctrl = new AbortController();
  p.ai.jobs.set('j', { ctrl, reason: '' });
  const run = ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, ctrl.signal).catch(e => e);
  await new Promise(r => setTimeout(r, 400));
  const pid = JSON.parse(fs.readFileSync(log, 'utf8')).pid;
  ai.aiKill(p);
  assert.equal((await run).kind, 'cancelled');
  await new Promise(r => setTimeout(r, 300));
  assert.equal(alive(pid), false);
  assert.equal(fs.existsSync(dir), false);
  delete process.env.FAKE_CLAUDE_LOG;
});

test('Link card fetch: unreachable, local addresses, slow server', async () => {
  const http = require('http');
  const server = http.createServer((req, res) => {
    if (req.url === '/redirect') { res.writeHead(302, { location: 'http://127.0.0.1:1/' }); return res.end(); }
    if (req.url === '/slow') return setTimeout(() => res.end('late'), 15000);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end('<title>t</title>');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const sig = new AbortController().signal;
  // A URL the model returned may not point at this computer.
  await assert.rejects(ai.aiFetch(base + '/', { blockPrivate: true, signal: sig }), e => e.kind === 'blockedUrl');
  // A URL the user wrote may.
  const okRes = await ai.aiFetch(base + '/', { blockPrivate: false, signal: sig });
  assert.equal(okRes.status, 200); assert.equal(okRes.url, base + '/');
  await assert.rejects(ai.aiFetch('http://127.0.0.1:1/', { blockPrivate: false, signal: sig }), e => e.kind === 'unreachable');
  await assert.rejects(ai.aiFetch('file:///etc/passwd', { blockPrivate: false, signal: sig }), e => e.kind === 'badUrl');
  const t0 = Date.now();
  await assert.rejects(ai.aiFetch(base + '/slow', { blockPrivate: false, signal: sig }), e => e.kind === 'unreachable');
  assert.ok(Date.now() - t0 < 12000);
  server.closeAllConnections?.(); server.close();
});

// ---------- Writing the result when the editor is gone ----------
function vaultPlugin(text) {
  const file = { path: 'n.md' };
  const p = { dead: false, lang: 'en', ai: { views: new Set(), field: {}, notices: new Set() },
    app: { vault: { data: text, getAbstractFileByPath: () => file, async process(f, fn) { this.data = fn(this.data); } } } };
  return { p, file };
}
test('Writing into the file: one place, several places, last tracked position', async () => {
  const doc = '---\nterm: cat\n---\ncat\n\ndog\n\ncat\n';
  const job = (extra) => ({ id: 'j', text: 'cat', mode: 'append', from: 0, to: 0, ...extra });
  let { p, file } = vaultPlugin('one\n\ndog\n');
  assert.equal(await ai.aiWrite(p, { ...job({ text: 'dog', mode: 'replace' }), file }, 'DOG'), 'ok');
  assert.equal(p.app.vault.data, 'one\n\nDOG\n');
  ({ p, file } = vaultPlugin('one\n\ndog\n'));
  assert.equal(await ai.aiWrite(p, { ...job({ text: 'dog' }), file }, 'R'), 'ok');
  assert.equal(p.app.vault.data, 'one\n\ndog\n\nR\n');
  // Twice in the body (the copy in the properties does not count): not written.
  ({ p, file } = vaultPlugin(doc));
  assert.equal(await ai.aiWrite(p, { ...job(), file }, 'R'), 'ambiguous');
  assert.equal(p.app.vault.data, doc);
  // Twice, but the last tracked position still holds the text: that copy is used.
  ({ p, file } = vaultPlugin(doc));
  const at = doc.lastIndexOf('cat');
  assert.equal(await ai.aiWrite(p, { ...job({ from: at, to: at + 3, mode: 'replace' }), file }, 'CAT'), 'ok');
  assert.equal(p.app.vault.data, '---\nterm: cat\n---\ncat\n\ndog\n\nCAT\n');
  // A tracked position inside the properties is never used.
  ({ p, file } = vaultPlugin(doc));
  assert.equal(await ai.aiWrite(p, { ...job({ from: 10, to: 13 }), file }, 'R'), 'ambiguous');
  // Not there at all, and a deleted note.
  ({ p, file } = vaultPlugin('nothing'));
  assert.equal(await ai.aiWrite(p, { ...job(), file }, 'R'), 'ambiguous');
  p.app.vault.getAbstractFileByPath = () => null;
  assert.equal(await ai.aiWrite(p, { ...job(), file }, 'R'), 'fileGone');
});

test('An editor that is being closed is not written to', () => {
  const file = {}, field = {};
  const view = { dom: { isConnected: true }, state: { field: f => (f === field ? [] : { file }) } };
  const p = { ai: { views: new Set([view]), field } };
  const job = { view, file, info: { getMode: () => 'source' } };
  assert.equal(ai.aiLive(p, job), view);
  view.dom.isConnected = false;                     // pane closed, editor not destroyed yet
  assert.equal(ai.aiLive(p, job), null);
  view.dom.isConnected = true;
  assert.equal(ai.aiLive(p, { ...job, info: { getMode: () => 'preview' } }), null);
  assert.equal(ai.aiLive(p, { ...job, file: {} }), null);  // the pane shows another note now
  p.ai.views.clear();
  assert.equal(ai.aiLive(p, job), null);
});

test('Quick target check for the command palette agrees with the full one', () => {
  const editor = (doc, anchor, head) => {
    const lines = doc.split('\n'), off = p => lines.slice(0, p.line).join('\n').length + (p.line ? 1 : 0) + p.ch;
    return { listSelections: () => [{ anchor, head }], getLine: i => lines[i], getValue: () => doc, posToOffset: off };
  };
  const at = (l, c) => ({ line: l, ch: c });
  assert.equal(ai.aiHasTarget(editor('abc\n\nx', at(0, 1), at(0, 1))), true);
  assert.equal(ai.aiHasTarget(editor('abc\n\nx', at(1, 0), at(1, 0))), false);
  assert.equal(ai.aiHasTarget(editor('---\na: 1\n---\nbody', at(1, 1), at(1, 1))), false);
  assert.equal(ai.aiHasTarget(editor('---\na: 1\n---\nbody', at(3, 1), at(3, 1))), true);
  assert.equal(ai.aiHasTarget(editor('abc\n  \nx', at(1, 0), at(1, 2))), false);
  assert.equal(ai.aiHasTarget(editor('abc\n\nx', at(0, 0), at(0, 2))), true);
});

// ---------- 1.7.2: target languages, link cards, markers ----------
const TABLE = ['国連公用語', ['英語（アメリカ）', '英語（イギリス）', '英語（インド）', '英語（パキスタン）', '英語（カナダ）', '中国語（中国大陸）', '中国語（台湾）', '中国語（香港）', '中国語（ピンイン）', 'スペイン語（ラテンアメリカ）', 'スペイン語（ヨーロッパ）', 'アラビア語', 'アラビア語（ラテン）', 'フランス語', 'ロシア語', 'ロシア語（ウクライナ）', 'ロシア語（ラテン）'],
  '東アジア', ['日本語', '日本語（常体）', '日本語（丁寧体）', '日本語（特別丁寧体）', '日本語（俗語）', '日本語（ローマ字）', '韓国語（韓国）', '韓国語（ヘラ体）', '韓国語（ヘヨ体）', '韓国語（ハシプシオ体）', '韓国語（パンマル）', '韓国語（北朝鮮）', '韓国語（ローマ字）', '広東語（粤語）', 'チベット語', 'モンゴル語'],
  '東南アジア', ['インドネシア語', 'ベトナム語', 'タガログ語', 'タイ語', 'ジャワ語', 'ビルマ語', 'スンダ語', 'セブアノ語', 'マレー語', 'クメール語', 'イロカノ語', 'ヒリガイノン語', 'ミナンカバウ語', 'ラーオ語', 'ビコール語', 'アチェ語', 'バリ語', 'テトゥン語'],
  '南アジア', ['ヒンディー語', 'ヒンディー語（ラテン）', 'ベンガル語（バングラデシュ）', 'ベンガル語（インド）', 'ウルドゥー語（パキスタン）', 'ウルドゥー語（パキスタン・ラテン）', 'ウルドゥー語（インド・ウルドゥー文字）', 'ウルドゥー語（インド・デーヴァナーガリー文字）', 'ウルドゥー語（インド・ラテン）', 'マラーティー語', 'テルグ語', 'タミル語', '西パンジャーブ語', 'グジャラート語', 'カンナダ語', '東パンジャーブ語', 'オリヤー語', 'マラヤーラム語', 'マイティリー語', 'シンド語', 'パシュトー語', 'ネパール語', 'シンハラ語', 'アッサム語', 'バローチー語', 'サンターリー語', 'カシミール語', 'コンカニ語'],
  '西アジア・中央アジア', ['トルコ語', 'ペルシャ語', 'ウズベク語', 'アゼルバイジャン語', 'クルド語（クルマンジー）', 'カザフ語', 'ウイグル語', 'ヘブライ語', 'タジク語', 'トルクメン語', 'クルド語（ソラニー）', 'キルギス語', 'アルメニア語', 'ジョージア語'],
  'アフリカ', ['スワヒリ語', 'ハウサ語', 'アムハラ語', 'ヨルバ語', 'リンガラ語', 'オロモ語', 'イボ語', 'ズールー語', 'マダガスカル語', 'フラニ語', 'ソマリ語', 'コーサ語', 'アフリカーンス語', 'キニヤルワンダ語', 'バンバラ語', 'チェワ語', 'ルンディ語', 'セソト語', 'ガンダ語', 'ウォロフ語', 'アカン語', 'ショナ語', 'ツワナ語', 'ティグリニャ語', 'ペディ語', 'ギクユ語', 'コンゴ語', 'チルバ語', 'カビール語', 'タシルハイト語', 'ツォンガ語', 'ベンバ語', 'エウェ語', 'ヤオ語（アフリカ）', 'ルオ語', 'スワジ語', 'ヴェンダ語', '南ンデベレ語'],
  '欧米', ['ポルトガル語（ブラジル）', 'ポルトガル語（ヨーロッパ）', 'ドイツ語（標準ドイツ語）', 'ドイツ語（スイス）', 'イタリア語', 'ポーランド語', 'ウクライナ語', 'ウクライナ語（ラテン）', 'オランダ語', 'ルーマニア語', 'セルビア語（キリル）', 'セルビア語（ラテン）', 'ギリシャ語', 'ハンガリー語', 'スウェーデン語', 'チェコ語', 'ハイチ・クレオール語', 'カタルーニャ語', 'ケチュア語', 'ブルガリア語', 'グアラニー語', 'アルバニア語', 'ベラルーシ語', 'デンマーク語', 'フィンランド語', 'クロアチア語', 'スロバキア語', 'ノルウェー語', 'シチリア語', 'ロンバルド語', 'リトアニア語', 'ボスニア語', 'ラトビア語', 'アイルランド語', 'エストニア語', 'イディッシュ語', 'ルクセンブルク語', 'マルタ語', 'アイスランド語', 'オック語', 'エスペラント語', 'ロマンシュ語'],
  '古典語', ['文言文', '日本語（古文）', '日本語（書き下し文）', '韓国語（古典）', 'サンスクリット語（デーヴァナーガリー）', 'サンスクリット語（ラテン）', 'パーリ語', 'アラビア語（古典）', 'ペルシャ語（古典）', 'ヘブライ語（聖書）', 'ギリシャ語（古典）', 'ラテン語（古典）', 'ラテン語（教会）', '俗ラテン語', '古代教会スラブ語', '教会スラブ語', '中英語'],
  'その他', ['絵文字語']];
const MAJOR = ['英語（アメリカ）', '英語（イギリス）', '英語（インド）', '英語（パキスタン）', '中国語（中国大陸）', 'スペイン語（ラテンアメリカ）', 'アラビア語', 'フランス語', 'ロシア語', '日本語', '韓国語（韓国）', '広東語（粤語）',
  'インドネシア語', 'ベトナム語', 'タガログ語', 'タイ語', 'ジャワ語', 'ヒンディー語', 'ベンガル語（バングラデシュ）', 'ウルドゥー語（パキスタン）', 'マラーティー語', 'テルグ語', 'タミル語', '西パンジャーブ語',
  'トルコ語', 'ペルシャ語', 'スワヒリ語', 'ハウサ語', 'ポルトガル語（ブラジル）', 'ドイツ語（標準ドイツ語）', 'イタリア語'];
const jaP = (s = {}) => ({ lang: 'ja', locale: 'ja', save() {}, s: { ai: { autoSource: '', autoTarget: '', langPinned: [], langRecent: [], ...s } } });

test('Target languages: the 191 languages of the table, in its order and categories', () => {
  const L = ai.AI_LANGUAGES;
  const expected = [];
  for (let i = 0; i < TABLE.length; i += 2) for (const label of TABLE[i + 1]) expected.push([TABLE[i], label]);
  assert.equal(L.length, 191);
  const cat = Object.fromEntries(ai.AI_LANG_CATEGORIES.map(([id, ja]) => [id, ja]));
  assert.deepEqual(L.map(l => [cat[l.category], l.label]), expected);
  assert.equal(new Set(L.map(l => l.id)).size, 191);
  for (const l of L) { assert.ok(l.en && l.promptName && l.id, l.label); assert.doesNotThrow(() => Intl.getCanonicalLocales(l.dn), l.dn); }
  assert.deepEqual(L.filter(l => l.major).map(l => l.label), MAJOR);
});

test('Target languages: names given to the model say region, script and variety', () => {
  const name = id => ai.aiLangPrompt(id);
  assert.equal(name('zh-CN'), 'Simplified Chinese (Mainland China)');
  assert.equal(name('zh-TW'), 'Traditional Chinese (Taiwan)');
  assert.equal(name('zh-HK'), 'Traditional Chinese (Hong Kong), standard written Chinese, not written Cantonese');
  assert.equal(name('yue'), 'Written Cantonese');
  assert.equal(name('ko-KP'), 'Korean (North Korean standard)');
  assert.equal(name('de-CH'), 'Swiss Standard German');
  assert.equal(name('sr-Cyrl'), 'Serbian (Cyrillic script)');
  assert.equal(name('kmr'), 'Kurdish (Kurmanji, Latin script)');
  assert.equal(name('ckb'), 'Kurdish (Sorani, Arabic script)');
  assert.equal(name('sa-Latn'), 'Sanskrit in IAST romanization');
  assert.equal(ai.aiLangLabel(jaP(), 'zh-Latn'), '中国語（ピンイン）');
  assert.equal(ai.aiLangLabel({ lang: 'en', locale: 'en' }, 'ja-Latn'), 'Japanese (Latin)');
  assert.equal(ai.aiLangLabel({ lang: 'ko', locale: 'ko' }, 'ja-Latn'), '일본어(로마자)');
  assert.equal(ai.aiLangLabel(jaP(), 'ko-Latn'), '韓国語（ローマ字）');
  assert.equal(ai.aiLangLabel({ lang: 'ko', locale: 'ko' }, 'ko-Latn'), '한국어(로마자)');
  assert.equal(name('grc'), 'Ancient Greek (Attic), in polytonic orthography');
  assert.equal(name('hbo'), 'Biblical Hebrew, with vowel points (niqqud), without cantillation marks');
  assert.equal(name('ar-x-classic'), 'Classical Arabic (the literary Arabic of the Qur’an and of classical Arabic literature), in Arabic script with full vowel marks (tashkīl)');
  // Classical Arabic sits between Pali and Biblical Hebrew, named in English outside Japanese.
  const cl = ai.AI_LANGUAGES.filter(l => l.category === 'classical').map(l => l.id);
  assert.deepEqual(cl.slice(cl.indexOf('pi'), cl.indexOf('pi') + 4), ['pi', 'ar-x-classic', 'fa-x-classic', 'hbo']);
  assert.equal(ai.aiLangLabel(jaP(), 'ar-x-classic'), 'アラビア語（古典）');
  assert.equal(ai.aiLangLabel({ lang: 'fr', locale: 'fr' }, 'ar-x-classic'), 'Classical Arabic');
  assert.equal(ai.aiPairKey('ar-x-classic'), 'ar-x-classic');
  // Old Church Slavonic and Church Slavonic close the classical languages, after the two kinds of Latin.
  assert.deepEqual(cl.slice(-6), ['la', 'la-x-eccles', 'la-x-vulgar', 'cu-x-old', 'cu', 'enm']);
  assert.match(name('cu-x-old'), /^Old Church Slavonic \(.*early Cyrillic script/);
  assert.match(name('cu'), /^Church Slavonic \(.*Synodal recension/);
  assert.equal(ai.aiLangLabel(jaP(), 'cu-x-old'), '古代教会スラブ語');
  assert.equal(ai.aiLangLabel(jaP(), 'cu'), '教会スラブ語');
  assert.equal(ai.aiLangLabel({ lang: 'en', locale: 'en' }, 'cu'), 'Church Slavonic');
  assert.equal(ai.aiLangLabel({ lang: 'fr', locale: 'fr' }, 'cu-x-old'), 'Old Church Slavonic');
  assert.notEqual(ai.aiPairKey('cu-x-old'), ai.aiPairKey('cu'));
  // Classical Persian after Classical Arabic; Middle English last.
  assert.match(name('fa-x-classic'), /^Classical Persian \(.*Perso-Arabic script/);
  assert.match(name('enm'), /^Middle English \(/);
  assert.equal(ai.aiLangLabel(jaP(), 'fa-x-classic'), 'ペルシャ語（古典）');
  assert.equal(ai.aiLangLabel(jaP(), 'enm'), '中英語');
  assert.equal(ai.aiLangLabel({ lang: 'en', locale: 'en' }, 'enm'), 'Middle English');
  assert.equal(ai.aiLangLabel({ lang: 'de', locale: 'de' }, 'fa-x-classic'), 'Classical Persian');
  assert.notEqual(ai.aiPairKey('fa-x-classic'), ai.aiPairKey('fa'));
  assert.notEqual(ai.aiPairKey('enm'), ai.aiPairKey('en'));
  assert.equal(name('custom:津軽弁'), 'the language the user named "津軽弁"');
  const sys = ai.aiAction('ai-translate').buildPrompt('x', { plugin: jaP() }, 'en-GB').system;
  assert.match(sys, /^Translate the material into British English\. The material may mix languages: .* Follow the region, script/);
});

test('Target languages: search by Japanese name, English name or code', () => {
  const p = jaP(), ids = q => ai.aiLangSearch(p, q).map(l => l.id);
  assert.deepEqual(ids('セルビア'), ['sr-Cyrl', 'sr-Latn']);
  assert.deepEqual(ids('せるびあ'), ['sr-Cyrl', 'sr-Latn']);
  assert.deepEqual(ids('serbian'), ['sr-Cyrl', 'sr-Latn']);
  assert.deepEqual(ids('ウクライナ').slice(0, 2), ['uk', 'uk-Latn']);
  assert.deepEqual(ids('ukrainian').slice(0, 2), ['uk', 'uk-Latn']);
  assert.deepEqual(ids('sr').slice(0, 2), ['sr-Cyrl', 'sr-Latn']);
  assert.equal(ids('ko-KP')[0], 'ko-KP');
  assert.equal(ids('ＪＡ')[0], 'ja');
  assert.ok(ids('cantonese').includes('yue'));
  assert.ok(ids('クルド').length === 2);
  assert.equal(ai.aiLangSearch(p, '').length, 191);
  assert.equal(ai.aiFold('せるびあＡ').length, 'せるびあＡ'.length);
});

test('Target languages: names in every interface language are unique', () => {
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    const m = ai.aiLangLabels({ lang, locale: lang });
    const names = [...m.values()];
    assert.equal(names.length, 191, lang);
    assert.equal(new Set(names.map(n => n.toLowerCase())).size, 191, lang);
    for (const l of ai.AI_LANGUAGES) { const n = m.get(l.id); assert.ok(n && (n === l.en || n === l.label || n.toLowerCase() !== l.dn.toLowerCase()), lang + ': ' + n); }
  }
  assert.equal(ai.aiLangLabel(jaP(), 'de-CH'), 'ドイツ語（スイス）');
  assert.equal(ai.aiLangLabel({ lang: 'de', locale: 'de' }, 'ja'), 'Japanisch');
  assert.equal(ai.aiLangLabel({ lang: 'de', locale: 'de' }, 'ja-x-kobun'), 'Classical Japanese');
  assert.equal(ai.aiLangLabel(jaP(), 'custom:古典ギリシャ語'), '古典ギリシャ語');
});

test('First choice in Translate: source detected unless set, target Obsidian’s language unless set', () => {
  assert.equal(ai.aiAutoSource(jaP()), '');
  assert.equal(ai.aiAutoTarget(jaP()), 'ja');
  assert.equal(ai.aiAutoTarget({ ...jaP(), lang: 'en' }), 'en-US');
  assert.equal(ai.aiAutoTarget(jaP({ autoTarget: 'fr' })), 'fr');
  assert.equal(ai.aiAutoTarget(jaP({ autoTarget: 'xx' })), 'ja');
  assert.equal(ai.aiAutoSource(jaP({ autoSource: 'custom:Klingon' })), 'custom:Klingon');
  const items = ai.aiLangItems(jaP({ langPinned: ['fr'] }), '', true);
  assert.deepEqual(items.slice(0, 2).map(i => [i.type, i.id]), [['detect', ''], ['lang', 'fr']]);
  assert.equal(ai.aiLangItems(jaP(), '', false)[0].type, 'lang');
  const a = ai.aiAction('ai-translate');
  const sys = o => a.buildPrompt('x', { plugin: jaP({ autoSource: 'de-DE' }) }, o).system;
  assert.match(sys('auto'), /^The material is written in .*German.*\. Translate the material into Japanese\./);
  assert.match(sys({ lang: 'fr', enc: 'none', from: '' }), /^Translate the material into French\./);
  assert.match(sys('ko-KR'), /^Translate the material into /);
  assert.doesNotMatch(sys('ko-KR'), /^The material is written in/);
});

test('Link card: a callout laid out as a card, text escaped', () => {
  const md = ai.aiCardMarkdown('card', 'https://www.anthropic.com/', { ogTitle: 'Home \\ Anthropic', description: 'AI *safety*\nand [research]', image: 'https://x.test/a b.png' });
  assert.equal(md, '> [!link-card] [Home \\\\ Anthropic](https://www.anthropic.com/)\n> AI \\*safety\\* and \\[research\\]\n>\n> [![](https://x.test/a%20b.png)](https://www.anthropic.com/)\n>\n> www.anthropic.com');
  assert.equal(ai.aiCardMarkdown('card', 'https://a.test/x', { ogTitle: 'T' }), '> [!link-card] [T](https://a.test/x)\n>\n> a.test');
});

test('Link card: a word inside a sentence keeps its place as a link, the card goes below', () => {
  assert.equal(ai.aiInline('I use Anthropic models.', 6, 15), true);
  assert.equal(ai.aiInline('a\nAnthropic\nb', 2, 11), false);
  assert.equal(ai.aiInline('- Anthropic', 2, 11), true);
});

test('Link card: a card on its own line does not swallow the next line', async () => {
  const f = ai.aiFitReplace, card = '> [!link-card] [B](https://b.test/)\n>\n> b.test';
  // The line below the keywords is text: a blank line keeps it out of the callout.
  assert.equal(f('BABYMONSTER\nNext line.\n', 0, 11, card), card + '\n');
  // Triple-click selects the line break too: it is kept, with the blank line.
  assert.equal(f('BABYMONSTER\nNext line.\n', 0, 12, card), card + '\n\n');
  // A blank line or the end of the note already follows: nothing is added.
  assert.equal(f('BABYMONSTER\n\nNext.\n', 0, 11, card), card);
  assert.equal(f('BABYMONSTER', 0, 11, card), card);
  assert.equal(f('BABYMONSTER\n', 0, 12, card), card + '\n');
  // Results that are not a quote are left as they are.
  assert.equal(f('BABYMONSTER\nNext.\n', 0, 11, '[B](https://b.test/)'), '[B](https://b.test/)');
  const file = { path: 'n.md' };
  const p = { dead: false, lang: 'en', ai: { views: new Set(), field: {}, notices: new Set() },
    app: { vault: { data: 'Intro\nBABYMONSTER\nThey debuted in 2024.\n', getAbstractFileByPath: () => file, async process(x, fn) { this.data = fn(this.data); } } } };
  assert.equal(await ai.aiWrite(p, { id: 'j', from: 6, to: 17, file, text: 'BABYMONSTER', mode: 'replace' }, card), 'ok');
  assert.equal(p.app.vault.data, 'Intro\n' + card + '\n\nThey debuted in 2024.\n');
});

test('Link card: a site-wide title gets the keywords in front of it', async () => {
  const http = require('http');
  let html = '<html><head><title>YG Entertainment</title><meta property="og:title" content="YG ENTERTAINMENT"></head></html>';
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/artists/babymonster/main';
  const ctx = { plugin: { lang: 'en' }, signal: new AbortController().signal, settings: { linkFormat: 'card' }, inline: false };
  // Node has no DOMParser: just enough of one for the page above.
  const had = global.DOMParser;
  global.DOMParser = class { parseFromString(h) { return { querySelector: sel => {
    const k = /property="([^"]+)"/.exec(sel)?.[1], m = k && new RegExp('property="' + k + '" content="([^"]*)"').exec(h);
    if (sel === 'title') return { textContent: /<title>([^<]*)/.exec(h)[1] };
    return m ? { getAttribute: () => m[1], textContent: '' } : null; }, querySelectorAll: () => [] }; } };
  try {
    const a = await ai.aiLinkCard(url, true, { ...ctx, keyword: 'BABYMONSTER' });
    assert.match(a.markdown, /^> \[!link-card\] \[BABYMONSTER – YG ENTERTAINMENT\]/);
    const b = await ai.aiLinkCard(url, true, { ...ctx, keyword: 'yg entertainment' });
    assert.match(b.markdown, /^> \[!link-card\] \[YG ENTERTAINMENT\]/);
    // One of the words is in the title already (spaces ignored): nothing is put before it.
    const c = await ai.aiLinkCard(url, true, { ...ctx, keyword: 'Super shy Entertainment' });
    assert.match(c.markdown, /^> \[!link-card\] \[YG ENTERTAINMENT\]/);
    // A page without OGP (drawn by scripts) still becomes a card on a line of its own, titled with the words.
    html = '<html><head></head><body></body></html>';
    const d = await ai.aiLinkCard(url, true, { ...ctx, keyword: 'Supershy NewJeans' });
    assert.notEqual(d.kind, 'fallback');
    assert.match(d.markdown, /^> \[!link-card\] \[Supershy NewJeans\]\(http:\/\/127\.0\.0\.1:\d+\/artists\/babymonster\/main\)\n>\n> 127\.0\.0\.1/);
    // Inside a sentence it is an ordinary link, with a notice.
    const e = await ai.aiLinkCard(url, true, { ...ctx, settings: { linkFormat: 'card', linkInline: 'link' }, inline: true, keyword: 'Supershy NewJeans' });
    assert.equal(e.kind, 'fallback');
    assert.match(e.markdown.replace, /^\[Supershy NewJeans\]\(http/);
    assert.equal(e.markdown.append, null);
    assert.equal(e.markdown.link, true);
    // By default ("after the paragraph"): the link in place of the words, the card below their paragraph.
    const f0 = await ai.aiLinkCard(url, true, { ...ctx, inline: true, keyword: 'Supershy NewJeans' });
    assert.match(f0.markdown.append, /^> \[!link-card\] \[Supershy NewJeans\]/);
    const f = await ai.aiLinkCard(url, true, { ...ctx, settings: { linkFormat: 'card', linkInline: 'below' }, inline: true, keyword: 'Supershy NewJeans' });
    assert.equal(f.kind, 'write');
    assert.match(f.markdown.replace, /^\[Supershy NewJeans\]\(http/);
    assert.match(f.markdown.append, /^> \[!link-card\] \[Supershy NewJeans\]/);
    html = '<html><head><title>YG</title><meta property="og:title" content="YG ENTERTAINMENT"></head></html>';
    const g = await ai.aiLinkCard(url, true, { ...ctx, settings: { linkFormat: 'card', linkInline: 'below' }, inline: true, keyword: 'BABYMONSTER' });
    assert.equal(g.markdown.replace.slice(0, 13), '[BABYMONSTER]');
    assert.match(g.markdown.append, /^> \[!link-card\] \[BABYMONSTER – YG ENTERTAINMENT\]/);
    const doc = 'I like BABYMONSTER a lot.\nSecond line.\n\nNext paragraph.\n';
    const file = { path: 'n.md' };
    const pl = { app: { vault: { data: doc, getAbstractFileByPath: () => file, process: async (f, fn) => { pl.app.vault.data = fn(pl.app.vault.data); } } } };
    assert.equal(await ai.aiWrite(pl, { id: 'k', from: 7, to: 18, file, text: 'BABYMONSTER', mode: 'replace' }, g.markdown), 'ok');
    assert.equal(pl.app.vault.data, 'I like ' + g.markdown.replace + ' a lot.\nSecond line.\n\n' + g.markdown.append + '\n\nNext paragraph.\n');
    // The words are linked even when the action is set to insert its result below.
    pl.app.vault.data = doc;
    assert.equal(await ai.aiWrite(pl, { id: 'k', from: 7, to: 18, file, text: 'BABYMONSTER', mode: 'append' }, g.markdown), 'ok');
    assert.equal(pl.app.vault.data, 'I like ' + g.markdown.replace + ' a lot.\nSecond line.\n\n' + g.markdown.append + '\n\nNext paragraph.\n');
    // With "Link only", the words become the link and nothing is added below.
    const h = await ai.aiLinkCard(url, true, { ...ctx, settings: { linkFormat: 'card', linkInline: 'link' }, inline: true, keyword: 'BABYMONSTER' });
    assert.equal(h.markdown.append, null);
    pl.app.vault.data = doc;
    assert.equal(await ai.aiWrite(pl, { id: 'k', from: 7, to: 18, file, text: 'BABYMONSTER', mode: 'append' }, h.markdown), 'ok');
    assert.equal(pl.app.vault.data, 'I like ' + h.markdown.replace + ' a lot.\nSecond line.\n\nNext paragraph.\n');
  } finally { srv.close(); global.DOMParser = had; }
});

test('Link card: the search asks for the official site, or the video of a song on the chosen site', () => {
  const plugin = { s: { ai: { videoSite: 'bilibili' } } };
  const sys = ai.aiAction('ai-link-card').buildPrompt('Supershy NewJeans', { plugin }).system;
  assert.match(sys, /^Use web search to find the official website for the keywords/);
  assert.doesNotMatch(sys, /followed by the word "official"/);
  assert.match(sys, /a song, a music video or another video, put instead the URL of the page of that video on bilibili \(bilibili\.com\), searching that site only/);
  plugin.s.ai.videoSite = 'gone';
  assert.match(ai.aiAction('ai-link-card').buildPrompt('x', { plugin }).system, /on YouTube \(youtube\.com\)/);
});

test('Video sites: order, groups, the site of a URL and its player', () => {
  const ids = ai.AI_VIDEO_SITES.map(v => v.id);
  assert.equal(ids[0], 'youtube');
  // Groups in this order, each in one run: international, mainland China, Russia, Japan, South Korea.
  const cats = [...new Set(ai.AI_VIDEO_SITES.slice(1).map(v => v.cat))];
  assert.deepEqual(cats, ['global', 'china', 'russia', 'japan', 'korea']);
  for (const id of ['facebook', 'instagram', 'tiktok', 'x', 'dailymotion', 'vimeo', 'twitch', 'kick', 'rumble', 'douyin', 'kuaishou', 'iqiyi', 'tencent', 'bilibili',
    'xiaohongshu', 'youku', 'mgtv', 'vk', 'dzen', 'rutube', 'okru', 'mailru', 'niconico', 'twitcasting', 'showroom', 'openrec', 'naverclip', 'chzzk', 'soop'])
    assert.ok(ids.includes(id), id);
  assert.equal(ai.aiVideoSiteOf('https://chzzk.naver.com/video/1').id, 'chzzk');
  assert.equal(ai.aiVideoSiteOf('https://tv.naver.com/v/1').id, 'naverclip');
  assert.equal(ai.aiVideoSiteOf('https://music.youtube.com/watch?v=ArmDp-zijuc').id, 'youtube');
  assert.equal(ai.aiVideoSiteOf('https://example.com/'), null);
  assert.match(ai.aiVideoEmbed('https://youtu.be/ArmDp-zijuc'), /^<iframe src="https:\/\/www\.youtube-nocookie\.com\/embed\/ArmDp-zijuc" style="width:100%;aspect-ratio:16\/9;border:0"/);
  assert.match(ai.aiVideoEmbed('https://youtu.be/ArmDp-zijuc', 's'), /style="width:480px;max-width:100%;aspect-ratio:16\/9;border:0"/);
  assert.match(ai.aiVideoEmbed('https://www.tiktok.com/@a/video/7234', 's'), /width:min\(100%,340px\)/);
  assert.equal(ai.aiVideoEmbed('https://twitter.com/a_b/status/123'), '![](https://x.com/a_b/status/123)');
  assert.match(ai.aiVideoEmbed('https://www.nicovideo.jp/watch/sm9'), /^<iframe src="https:\/\/embed\.nicovideo\.jp\/watch\/sm9" style="width:100%;aspect-ratio:16\/9/);
  assert.match(ai.aiVideoEmbed('https://www.bilibili.com/video/BV1xx411c7mD/'), /bvid=BV1xx411c7mD&amp;autoplay=0/);
  assert.match(ai.aiVideoEmbed('https://www.tiktok.com/@a/video/7234'), /tiktok\.com\/player\/v1\/7234" style="width:min\(100%,340px\);aspect-ratio:9\/16/);
  // Sites without a player outside them, and pages that are not a video: no player (a link card is made instead).
  assert.equal(ai.aiVideoEmbed('https://kick.com/abc'), null);
  assert.equal(ai.aiVideoEmbed('https://www.bilibili.com/'), null);
});

test('Video sites: pinned, recent and the site last used', () => {
  const p = { lang: 'en', s: { ai: { videoSite: 'youtube', videoPinned: ['niconico'], videoRecent: [] } }, save() {} };
  ai.aiVideoUse(p, 'bilibili');ai.aiVideoUse(p, 'niconico');ai.aiVideoUse(p, 'nope');
  assert.equal(p.s.ai.videoSite, 'niconico');
  const items = ai.aiVideoItems(p, '');
  assert.deepEqual(items.slice(0, 3).map(i => [i.id, i.section]), [['niconico', 'pinned'], ['bilibili', 'recent'], ['youtube', 'all']]);
  assert.ok(items.find(i => i.id === 'facebook').group);
  assert.ok(items.find(i => i.id === 'douyin').group);
  assert.ok(!items.find(i => i.id === 'instagram').group);
  // Search: names, local names and addresses.
  assert.equal(ai.aiVideoItems(p, 'ニコニコ')[0].id, 'niconico');
  assert.equal(ai.aiVideoItems(p, '哔哩')[0].id, 'bilibili');
  assert.equal(ai.aiVideoItems(p, 'rutube.ru')[0].id, 'rutube');
});

test('Link card: writing the link and the card into the file', async () => {
  const file = { path: 'n.md' };
  const run = async (data, job, md) => {
    const p = { dead: false, lang: 'en', ai: { views: new Set(), field: {}, notices: new Set() },
      app: { vault: { data, getAbstractFileByPath: () => file, async process(f, fn) { this.data = fn(this.data); } } } };
    const r = await ai.aiWrite(p, { id: 'j', from: 0, to: 0, file, ...job }, md);
    return [r, p.app.vault.data];
  };
  const md = { replace: '[Anthropic](https://a.test/)', append: '> [!link-card] [A](https://a.test/)' };
  assert.deepEqual(await run('I use Anthropic models.\n\nnext\n', { text: 'Anthropic', mode: 'replace' }, md),
    ['ok', 'I use [Anthropic](https://a.test/) models.\n\n> [!link-card] [A](https://a.test/)\n\nnext\n']);
  assert.deepEqual(await run('I use Anthropic models.\n', { text: 'Anthropic', mode: 'append' }, md),
    ['ok', 'I use Anthropic models.\n\n> [!link-card] [A](https://a.test/)\n']);
  assert.deepEqual(await run('see https://a.test/ here\n', { text: 'https://a.test/', mode: 'replace' }, { replace: null, append: 'CARD' }),
    ['ok', 'see https://a.test/ here\n\nCARD\n']);
});

test('Notes: terminal turns are marked with the new name, old markers are still recognized', () => {
  const patch = require('../main.js').patchTurn;
  const e = { id: 'x1', user: 'You', question: 'Q', provider: 'Claude', date: '', answer: null };
  const pending = patch('', e);
  assert.match(pending, /<!-- neurodian:x1:pending -->/);
  assert.doesNotMatch(pending, /claude-note-cli/);
  const done = patch(pending, { ...e, answer: 'A' });
  assert.match(done, /<!-- neurodian:x1:complete -->/);
  assert.equal(patch(done, { ...e, answer: 'B' }), done);
  const old = 'x\n\n<!-- claude-note-cli:x1:pending -->\n';
  const fromOld = patch(old, { ...e, answer: 'A' });
  assert.doesNotMatch(fromOld, /pending/);
  assert.match(fromOld, /neurodian:x1:complete/);
  const oldDone = 'y <!-- claude-note-cli:x1:complete -->';
  assert.equal(patch(oldDone, { ...e, answer: 'B' }), oldDone);
});

test('Link card: a title that names the site', () => {
  assert.equal(ai.aiCardTitle({ ogTitle: 'Home', pageTitle: 'Home \\ Anthropic' }), 'Home \\ Anthropic');
  assert.equal(ai.aiCardTitle({ ogTitle: 'Company', pageTitle: 'Company', siteName: 'Anthropic' }), 'Company – Anthropic');
  assert.equal(ai.aiCardTitle({ ogTitle: 'Obsidian - Sharpen your thinking', pageTitle: 'Obsidian', siteName: 'Obsidian' }), 'Obsidian - Sharpen your thinking');
  assert.equal(ai.aiCardTitle({ ogTitle: '', pageTitle: 'Page' }), 'Page');
});

test('Translate: material that comes back unchanged is asked for once more', async () => {
  const a = ai.aiAction('ai-translate'), calls = [];
  const ctx = { plugin: jaP(), input: '昨日', option: 'zh-HK', action: a, callCli: async req => { calls.push(req.system); return { text: '昨天' }; } };
  const r = await a.finalize({ text: '昨日\n' }, ctx);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /not written in the target language yet/);
  assert.equal(r.markdown, '> [!quote]\n> 昨天');
  calls.length = 0;
  assert.equal((await a.finalize({ text: '昨天' }, ctx)).markdown, '> [!quote]\n> 昨天');
  assert.equal((await a.finalize({ text: '昨日' }, { ...ctx, routed: true })).markdown, '> [!quote]\n> 昨日');
  assert.equal(calls.length, 0);
  const same = { ...ctx, callCli: async req => { calls.push(req.model); return { text: '昨日' }; } };
  assert.equal((await a.finalize({ text: '昨日' }, same)).kind, 'fail');
  assert.deepEqual(calls, ['opus']);
});

test('Settings: the id ko-x-hamnida of 2.6.7 becomes ko-x-hasipsio (2.6.9)', () => {
  const S = { langPinned: ['ko-x-hamnida', 'ja'], langRecent: ['ko-x-hamnida'], autoTarget: 'ko-x-hamnida', trPairs: { 'ko-x-hamnida': 'ja', ja: 'ko-x-hamnida' } };
  ai.aiMigrate(S);
  assert.deepEqual(S.langPinned, ['ko-x-hasipsio', 'ja']);
  assert.deepEqual(S.langRecent, ['ko-x-hasipsio']);
  assert.equal(S.autoTarget, 'ko-x-hasipsio');
  assert.equal(S.trPairs.ja, 'ko-x-hasipsio');
  assert.equal(S.trPairs['ko-x-hasipsio'], 'ja');
  assert.ok(!('ko-x-hamnida' in S.trPairs));
  assert.ok(!ai.AI_LANGUAGES.some(l => /hamnida/.test(l.id)));
});

test('Target languages: styles of Japanese and Korean, and Vulgar Latin (2.6.7)', async () => {
  const L = ai.AI_LANGUAGES, ids = L.map(l => l.id), at = id => ids.indexOf(id);
  assert.deepEqual(ids.slice(at('ja'), at('ja') + 6), ['ja', 'ja-x-plain', 'ja-x-polite', 'ja-x-formal', 'ja-x-slang', 'ja-Latn']);
  assert.deepEqual(ids.slice(at('ko-KR'), at('ko-KR') + 6), ['ko-KR', 'ko-x-haera', 'ko-x-haeyo', 'ko-x-hasipsio', 'ko-x-banmal', 'ko-KP']);
  assert.deepEqual(ids.slice(at('la-x-eccles'), at('la-x-eccles') + 2), ['la-x-eccles', 'la-x-vulgar']);
  const label = id => ai.aiLangLabel(jaP(), id);
  assert.deepEqual(['ja-x-polite', 'ja-x-formal', 'ja-x-plain', 'ja-x-slang', 'ko-x-haeyo', 'ko-x-hasipsio', 'ko-x-haera', 'ko-x-banmal', 'la-x-vulgar'].map(label),
    ['日本語（丁寧体）', '日本語（特別丁寧体）', '日本語（常体）', '日本語（俗語）', '韓国語（ヘヨ体）', '韓国語（ハシプシオ体）', '韓国語（ヘラ体）', '韓国語（パンマル）', '俗ラテン語']);
  const name = id => ai.aiLangPrompt(id);
  assert.match(name('ja-x-polite'), /丁寧体: です・ます調/);
  assert.match(name('ja-x-formal'), /特別丁寧体: でございます/);
  assert.match(name('ja-x-plain'), /常体: だ・である調/);
  assert.match(name('ko-x-haeyo'), /해요체/);
  assert.match(name('ko-x-hasipsio'), /합쇼체/);
  assert.match(name('ko-x-haera'), /해라체/);
  assert.match(name('ko-x-banmal'), /반말/);
  assert.match(name('la-x-vulgar'), /^Vulgar Latin/);
  // A style rewrites material already in the language, and an unchanged answer is kept without asking again.
  const a = ai.aiAction('ai-translate');
  assert.match(a.buildPrompt('x', { plugin: jaP() }, 'ja-x-polite').system, /already written in this language, rewrite it in this style/);
  assert.doesNotMatch(a.buildPrompt('x', { plugin: jaP() }, 'en-GB').system, /rewrite it in this style/);
  // Translations into Korean without a style follow the baseline for polite Korean; a chosen style decides alone.
  for (const l of ['ko-KR', 'ko-KP']) assert.match(a.buildPrompt('x', { plugin: jaP() }, l).system, /baseline is 합쇼체 .*해요체/, l);
  for (const l of ['ko-x-banmal', 'ja', 'en-GB']) assert.doesNotMatch(a.buildPrompt('x', { plugin: jaP() }, l).system, /baseline is 합쇼체/, l);
  const calls = [];
  const ctx = { plugin: jaP(), input: '晴れです。', option: 'ja-x-polite', action: a, callCli: async req => { calls.push(req); return { text: 'x' }; } };
  assert.equal((await a.finalize({ text: '晴れです。' }, ctx)).markdown, '> [!quote]\n> 晴れです。');
  assert.equal(calls.length, 0);
  // No braille, Morse code or spelling alphabet for the styles.
  for (const id of ['ja-x-polite', 'ko-x-banmal']) for (const e of ['braille', 'morse', 'spelling']) assert.equal(L.find(l => l.id === id)[e], undefined, id);
});

// ---------- Encodings ----------
test('Encodings: which languages have braille, Morse code and a spelling alphabet', () => {
  const L = ai.AI_LANGUAGES, by = id => L.find(l => l.id === id);
  for (const id of ['braille-ja', 'braille-en', 'morse-ja', 'morse-intl']) assert.equal(by(id), undefined);
  for (const l of L.filter(l => l.category === 'classical')) for (const e of ['braille', 'morse', 'spelling']) assert.equal(l[e], undefined, l.id);
  for (const id of ['zh-CN', 'zh-TW', 'zh-HK', 'yue']) assert.equal(by(id).braille, undefined, id);
  assert.deepEqual([by('ja').braille, by('ja').morse, by('ja').spelling], ['ja', 'wabun', 'ja']);
  assert.deepEqual([by('en-GB').braille, by('en-GB').morse, by('en-GB').spelling], ['en-ueb-g2.ctb', 'itu', 'icao']);
  assert.deepEqual([by('ru').morse, by('ru').spelling], ['ru', undefined]);
  assert.equal(by('zh-CN').morse, undefined);
  for (const id of ['zh-Latn', 'ar-Latn', 'ru-Latn', 'uk-Latn', 'ja-Latn', 'ko-Latn']) assert.deepEqual([by(id).braille, by(id).morse, by(id).spelling], [undefined, 'itu', 'icao'], id);
  const n = e => L.filter(l => l[e]).length;
  assert.deepEqual([n('braille'), n('morse'), n('spelling')], [69, 117, 107]);
});

test('Encodings: known answers', () => {
  assert.equal(ai.aiMorse('SOS', 'itu').text, '... --- ...');
  assert.equal(ai.aiMorse('Hello world', 'itu').text, '.... . .-.. .-.. --- / .-- --- .-. .-.. -..');
  const g = ai.aiMorse('Größe', 'itu');
  assert.equal(g.text, '--. .-. ---. ... ... .');
  assert.deepEqual(g.subst, [['ß', 'ss']]);
  assert.equal(ai.aiMorse('Café', 'itu').text, '-.-. .- ..-. ..-..');
  assert.deepEqual(ai.aiMorse('Đồng', 'itu').subst, [['ồ', 'o']]);
  // Wabun: ガ is カ and the voiced mark, ッ is sent as ツ.
  assert.equal(ai.aiMorse('ワタシ ハ ガッコー ニ イキマス。', 'wabun').text,
    '-.- -. --.-. / -... / .-.. .. .--. ---- .--.- / -.-. / .- -.-.. -..- ---.- .-.-..');
  assert.equal(ai.aiMorse('Привет, мир.', 'ru').text, '.--. .-. .. .-- . - .-.-.- / -- .. .-. ......');
  assert.equal(ai.aiMorse('한국어', 'ko').text, '.--- . ..-. .-.. .... .-.. -.- -');
  assert.equal(ai.aiSpelling('ABC', 'icao').text, 'Alfa Bravo Charlie');
  assert.equal(ai.aiSpelling('X 2024', 'icao').text, 'X-ray\nToo Ze-ro Too Fow-er');
  // The example given with the table of 無線局運用規則.
  assert.equal(ai.aiSpelling('ショッピングモール', 'ja').text,
    '新聞のシ、吉野のヨ、つるかめのツ、飛行機のヒに半濁点、おしまいのン、クラブのクに濁点、もみじのモ、長音、るすいのル');
  assert.equal(ai.aiSpelling('アサ ヒ', 'ja').text, '朝日のア、桜のサ\n飛行機のヒ');
  // Japanese braille: キョー ⠈⠪⠒, a number and the connecting sign before ア and ラ rows, capitals, two spaces after 。.
  assert.equal(ai.aiBrailleJa('キョーワ イー テンキデス。 アシタ').text, '⠈⠪⠒⠄⠀⠃⠒⠀⠟⠴⠣⠐⠟⠹⠲⠀⠀⠁⠳⠕');
  assert.equal(ai.aiBrailleJa('6ニン 6エン').text, '⠼⠋⠇⠴⠀⠼⠋⠤⠋⠴');
  assert.equal(ai.aiBrailleJa('パーティー DVD').text, '⠠⠥⠒⠈⠗⠒⠀⠰⠠⠠⠙⠧⠙');
});

test('Encodings: braille through liblouis (English UEB grade 2, German)', async () => {
  const en = await ai.aiEncode('braille', 'en-US', 'Hello, world!');
  assert.equal(en.text, '⠠⠓⠑⠇⠇⠕⠂⠀⠸⠺⠖');
  const de = await ai.aiEncode('braille', 'de-DE', 'Haus');
  assert.match(de.text, /^[⠀-⣿]+$/);
  await assert.rejects(ai.aiEncode('braille', 'zh-CN', '你好'));
});

test('Translate with an encoding: the translation is encoded, with a heading line', async () => {
  const a = ai.aiAction('ai-translate'), p = jaP();
  assert.deepEqual(ai.aiTrOpt('fr'), { lang: 'fr', enc: 'none', from: '', pairs: false });
  assert.deepEqual(ai.aiTrOpt({ lang: 'ja', enc: 'morse' }), { lang: 'ja', enc: 'morse', from: '', pairs: false });
  assert.deepEqual(ai.aiTrOpt({ lang: 'ja', enc: 'morse', from: 'xx' }), { lang: 'ja', enc: 'morse', from: '', pairs: false });
  assert.ok(a.outputSchema({ lang: 'ja', enc: 'braille' }).properties.reading);
  assert.equal(a.outputSchema('ja').properties.reading, undefined);
  assert.match(a.buildPrompt('x', { plugin: p }, { lang: 'ja', enc: 'braille' }).system, /日本点字表記法/);
  const ctx = o => ({ plugin: p, input: 'SOS', option: o, action: a, callCli: async () => { throw new Error('no second call'); } });
  assert.equal((await a.finalize({ text: 'SOS' }, ctx({ lang: 'en-US', enc: 'morse' }))).markdown,
    '> [!quote] モールス信号（欧文）\n> ```\n> ... --- ...\n> ```');
  assert.equal((await a.finalize({ text: 'ABC' }, ctx({ lang: 'en-US', enc: 'spelling' }))).markdown, '> [!quote] 通話表（ICAO）\n> Alfa Bravo Charlie');
  const ja = await a.finalize({ text: '朝', reading: 'アサ' }, ctx({ lang: 'ja', enc: 'morse' }));
  assert.equal(ja.markdown, '> [!quote] モールス信号（和文）\n> ```\n> --.-- -.-.-\n> ```');
  const br = await a.finalize({ text: 'Hi' }, ctx({ lang: 'en-GB', enc: 'braille' }));
  assert.match(br.markdown, /^> \[!quote\] 点字（英語・UEB 2級）\n> ⠠⠓⠊\n>\n> \*機械による変換です。/);
});

test('Language picker: with an encoding, languages without it cannot be chosen', () => {
  const off = (enc, it) => ai.aiLangOff(enc, it);
  const lang = id => ({ type: 'lang', id, lang: ai.AI_LANGUAGES.find(l => l.id === id) });
  assert.equal(off('none', lang('grc')), false);
  assert.equal(off('braille', lang('ja')), false);
  assert.equal(off('braille', lang('zh-CN')), true);
  assert.equal(off('spelling', lang('ru')), true);
  assert.equal(off('morse', lang('ru')), false);
  assert.equal(off('morse', lang('la')), true);
  assert.equal(off('morse', { type: 'other', section: 'other' }), true);
  assert.equal(off('morse', { type: 'custom', id: 'custom:津軽弁' }), true);
  assert.equal(off('none', { type: 'other' }), false);
});

test('Translate remembers the target for each source language', async () => {
  const p = jaP({ trPairs: {} });
  assert.equal(ai.aiPairKey('en-GB'), 'en');
  assert.equal(ai.aiPairKey('zh-Hant'), 'zh');
  assert.equal(ai.aiPairKey('ja-x-kobun'), 'ja-x-kobun');
  assert.equal(ai.aiPairKey('custom:津軽弁'), 'custom:津軽弁');
  ai.aiPairSave(p, 'en', 'ja'); ai.aiPairSave(p, 'zh-CN', 'fr'); ai.aiPairSave(p, 'xx', 'nope');
  assert.deepEqual(p.s.ai.trPairs, { en: 'ja', zh: 'fr' });
  assert.equal(ai.aiPairTarget(p, 'en-US'), 'ja');
  assert.equal(ai.aiPairTarget(p, 'de'), '');
  const a = ai.aiAction('ai-translate');
  const sys = a.buildPrompt('x', { plugin: p }, { lang: 'ko-KR', enc: 'none', from: '', pairs: true }).system;
  assert.match(sys, /If the material is written in English \(en\), translate it into Japanese\./);
  assert.match(sys, /Otherwise translate the material into Korean/);
  assert.ok(a.outputSchema({ lang: 'ko-KR', enc: 'none', from: '' }).properties.source);
  assert.equal(a.outputSchema({ lang: 'ko-KR', enc: 'none', from: 'en-US' }).properties.source, undefined);
  const ctx = { plugin: p, input: 'Hallo', option: { lang: 'ko-KR', enc: 'none', from: '' }, action: a, callCli: async () => { throw new Error('no second call'); } };
  await a.finalize({ text: '안녕', source: 'de' }, ctx);
  assert.equal(p.s.ai.trPairs.de, 'ko-KR');
  assert.deepEqual(ai.aiMigrate({ trPairs: { en: 'ja', fr: 'zzz' } }).trPairs, { en: 'ja' });
});

test('Settings: pins and recent languages of removed entries are dropped without errors', () => {
  const S = ai.aiMigrate({ langPinned: ['braille-ja', 'ja', 'morse-intl', 'ja', 7], langRecent: ['braille-en', 'custom:津軽弁', 'morse-ja', 'fr'], pairA: 'braille-ja', pairB: 'en', v: 2 });
  assert.deepEqual(S.langPinned, ['ja']);
  assert.deepEqual(S.langRecent, ['custom:津軽弁', 'fr']);
  assert.equal(S.autoTarget, '');
  assert.ok(!('pairA' in S) && !('pairB' in S));
  assert.equal(ai.aiMigrate({ pairA: 'fr', pairB: 'ja' }).autoTarget, 'fr');
  assert.equal(ai.aiMigrate({ pairA: 'en', autoTarget: 'ko-KR' }).autoTarget, 'ko-KR');
  assert.deepEqual(ai.aiMigrate({}).langPinned, []);
});

// ---------- Providers: Codex and OpenRouter ----------
test('Strict schema: every property required, nothing else allowed, enums typed', () => {
  const route = { type: 'object', properties: { action: { enum: ['none', 'map'] }, query: { type: 'string' }, urls: { type: 'array', items: { type: 'string' } } }, required: ['action'] };
  const s = ai.aiStrictSchema(route);
  assert.deepEqual(s.required, ['action', 'query', 'urls']);
  assert.equal(s.additionalProperties, false);
  assert.deepEqual(s.properties.action, { enum: ['none', 'map'], type: 'string' });
  assert.deepEqual(route.required, ['action'], 'the original is unchanged');
  assert.equal(ai.aiCheckSchema(route, { action: 'none', query: '', urls: [] }), true);
});

test('JSON in an answer: plain, fenced, with words around it, or none', () => {
  assert.deepEqual(ai.aiParseJson('{"text":"a"}'), { text: 'a' });
  assert.deepEqual(ai.aiParseJson('```json\n{"text":"a"}\n```'), { text: 'a' });
  assert.deepEqual(ai.aiParseJson('Here it is: {"text":"a"} done'), { text: 'a' });
  assert.equal(ai.aiParseJson('no json'), null);
  assert.equal(ai.aiParseJson(''), null);
  assert.equal(ai.aiParseJson(undefined), null);
});

test('Models per provider: Claude aliases become reasoning effort elsewhere', () => {
  const p = { s: { models: { openrouter: 'vendor/chat' }, ai: {} } };
  assert.deepEqual(ai.aiModelFor(p, 'claude', 'haiku'), { model: 'haiku', effort: '' });
  assert.deepEqual(ai.aiModelFor(p, 'codex', 'haiku'), { model: '', effort: 'low' });
  assert.deepEqual(ai.aiModelFor(p, 'codex', 'sonnet'), { model: '', effort: 'medium' });
  assert.deepEqual(ai.aiModelFor(p, 'codex', 'opus'), { model: '', effort: 'high' });
  assert.deepEqual(ai.aiModelFor(p, 'claude', 'opus'), { model: 'opus', effort: '' });
  assert.deepEqual(ai.aiModelFor(p, 'codex', 'gpt-x'), { model: 'gpt-x', effort: '' });
  assert.deepEqual(ai.aiModelFor(p, 'openrouter', 'haiku'), { model: 'vendor/chat', effort: 'low' });
  assert.deepEqual(ai.aiModelFor({ s: { ai: {} } }, 'openrouter', ''), { model: 'openrouter/auto', effort: '' });
  // Each provider keeps its own models per action; a Claude model never reaches Codex.
  const a = ai.aiAction('ai-proofread');
  const q = { s: { ai: { provider: 'codex', models: { 'ai-proofread': 'opus' }, codexModels: {} } } };
  // 2.43.0: none chosen: the panel's (Codex's default here); "action": the action's own.
  assert.equal(ai.aiModel(q, a), '');
  q.s.ai.codexModels['ai-proofread'] = 'action';
  assert.equal(ai.aiModel(q, a), '@standard:medium');
  q.s.ai.codexModels['ai-proofread'] = 'gpt-y';
  assert.equal(ai.aiModel(q, a), 'gpt-y');
  q.s.ai.provider = 'nonsense';
  assert.equal(ai.aiProvider(q), 'claude');
  assert.equal(ai.aiModel(q, a), 'opus');
});

test('Flags passed to codex exec', () => {
  const args = ai.aiCodexArgs({ system: 'SYS "quoted"\nline', tools: 'none' }, '/tmp/s.json', { model: 'm', effort: 'low' });
  assert.deepEqual(args.slice(0, 9), ['exec', '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--sandbox', 'read-only', '--output-schema', '/tmp/s.json']);
  assert.equal(args[args.indexOf('-c') + 1], 'web_search="disabled"');
  for (const f of ['shell_tool', 'unified_exec', 'apps', 'plugins', 'hooks']) assert.ok(args.includes('features.' + f + '=false'), f);
  assert.ok(!args.some(a => a.startsWith('--disable')), 'unknown features must not stop older versions');
  assert.equal(args[args.indexOf('--model') + 1], 'm');
  assert.ok(args.includes('model_reasoning_effort="low"'));
  assert.equal(args.at(-2), 'developer_instructions="SYS \\"quoted\\"\\nline"');
  assert.equal(args.at(-1), '-');
  const web = ai.aiCodexArgs({ system: 'S', tools: 'websearch' }, 'f', {});
  assert.ok(web.includes('web_search="live"') && !web.includes('--model') && !web.some(a => a.startsWith('model_reasoning_effort')));
});

test('Judging a codex run', () => {
  const TEXT_S = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };
  const lines = (...e) => e.map(x => JSON.stringify(x)).join('\n');
  const msg = t => ({ type: 'item.completed', item: { type: 'agent_message', text: t } });
  assert.deepEqual(ai.aiJudgeCodex({ error: Object.assign(Error('x'), { code: 'ENOENT' }) }, TEXT_S), { ok: false, kind: 'notFound' });
  assert.deepEqual(ai.aiJudgeCodex({ code: 0, stdout: lines(msg('thinking'), msg('{"text":"hi"}'), { type: 'turn.completed' }) }, TEXT_S), { ok: true, value: { text: 'hi' } });
  const failed = ai.aiJudgeCodex({ code: 1, stdout: lines({ type: 'turn.failed', error: { message: '{"type":"error","error":{"message":"Quota exceeded"}}' } }) }, TEXT_S);
  assert.deepEqual(failed, { ok: false, kind: 'cliError', detail: 'Quota exceeded' });
  // An error event followed by an answer (a reconnect) is not a failure.
  assert.equal(ai.aiJudgeCodex({ code: 0, stdout: lines({ type: 'error', message: 'Reconnecting… 1/5' }, msg('{"text":"ok"}')) }, TEXT_S).ok, true);
  assert.equal(ai.aiJudgeCodex({ code: 0, stdout: lines(msg('{"text":1}')) }, TEXT_S).kind, 'noStructured');
  assert.equal(ai.aiJudgeCodex({ code: 0, stdout: lines({ type: 'turn.completed' }) }, TEXT_S).kind, 'noStructured');
  const usage = ai.aiJudgeCodex({ code: 2, stdout: '', stderr: "error: unexpected argument '--x' found" }, TEXT_S);
  assert.equal(usage.kind, 'cliError'); assert.match(usage.detail, /unexpected argument/);
  assert.equal(ai.aiJudgeCodex({ code: 0, stdout: 'garbage', stderr: 'boom' }, TEXT_S).kind, 'badJson');
});

function codexPlugin(dir) {
  return { s: { codex: FAKE, codexAuth: 'login', ai: { provider: 'codex' } }, app: {}, lang: 'en', t: k => k, ai: { dir, procs: new Set(), jobs: new Map() } };
}
test('Codex: flags, instructions, strict schema file removed afterwards, standard input', async () => {
  const dir = tmp(), log = path.join(dir, '..', path.basename(dir) + '.log');
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log; process.env.FAKE_CLAUDE_OUTPUT = '{"text":"result"}';
  const p = codexPlugin(path.join(dir, 'work'));
  const out = await ai.aiCallCli(p, { system: 'SYS', stdin: '<material>\nhello\n</material>', schema: TEXT, tools: 'none', model: 'haiku' }, new AbortController().signal);
  assert.deepEqual(out, { text: 'result' });
  const seen = JSON.parse(fs.readFileSync(log, 'utf8'));
  assert.equal(seen.args[0], 'exec');
  assert.equal(seen.stdin, '<material>\nhello\n</material>');
  assert.equal(fs.realpathSync(seen.cwd), fs.realpathSync(path.join(dir, 'work')));
  assert.equal(seen.schema.additionalProperties, false);
  assert.ok(seen.args.includes('developer_instructions="SYS"') && seen.args.includes('model_reasoning_effort="low"') && !seen.args.includes('--model'));
  assert.deepEqual(fs.readdirSync(seen.cwd), [], 'the schema file is removed');
  assert.equal(seen.codexKey, '');
  fs.rmSync(log, { force: true }); delete process.env.FAKE_CLAUDE_LOG;
});

test('Codex: failures are reported, never written', async () => {
  const p = codexPlugin(tmp()), sig = new AbortController().signal;
  process.env.FAKE_CLAUDE_MODE = 'auth';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'cliError' && e.detail === 'Not logged in');
  assert.match(ai.aiErrorText(p, new ai.AIError('cliError', 'Not logged in')), /codex in a terminal/);
  process.env.FAKE_CLAUDE_MODE = 'badshape';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'noStructured');
  process.env.FAKE_CLAUDE_MODE = 'usage';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'cliError' && /unexpected argument/.test(e.detail));
  const missing = codexPlugin(tmp()); missing.s.codex = '/nonexistent/codex';
  await assert.rejects(ai.aiCallCli(missing, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'notFound');
  assert.match(ai.aiErrorText(missing, new ai.AIError('notFound')), /^Codex \(codex\) was not found/);
  assert.deepEqual(await ai.aiProbe(missing), { ok: false, kind: 'notFound' });
  assert.equal(ai.aiNeeds(missing), 'Codex (codex)');
});

function routerPlugin(key) {
  return { s: { models: {}, ai: { provider: 'openrouter' } }, app: {}, lang: 'en', t: k => k === 'key' ? 'OpenRouter API key' : k, ai: { dir: tmp(), procs: new Set(), jobs: new Map() } };
}
async function withFetch(fake, fn) {
  const real = global.fetch, key = process.env.OPENROUTER_API_KEY;
  global.fetch = fake; process.env.OPENROUTER_API_KEY = 'sk-test';
  try { return await fn(); } finally { global.fetch = real; if (key === undefined) delete process.env.OPENROUTER_API_KEY; else process.env.OPENROUTER_API_KEY = key; }
}
const reply = (status, json) => ({ ok: status < 400, status, json: async () => json });

test('OpenRouter: request with a JSON schema, web search and effort; answer checked', async () => {
  const p = routerPlugin(); let sent;
  await withFetch(async (url, init) => { sent = { url, init, body: JSON.parse(init.body) }; return reply(200, { choices: [{ message: { content: '```json\n{"text":"hola"}\n```' } }] }); }, async () => {
    const out = await ai.aiCallCli(p, { system: 'SYS', stdin: '<material>hi</material>', schema: TEXT, tools: 'websearch', model: 'haiku' }, new AbortController().signal);
    assert.deepEqual(out, { text: 'hola' });
  });
  assert.equal(sent.url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(sent.init.headers.Authorization, 'Bearer sk-test');
  assert.equal(sent.body.model, 'openrouter/auto');
  assert.deepEqual(sent.body.reasoning, { effort: 'low' });
  assert.deepEqual(sent.body.plugins, [{ id: 'web' }]);
  assert.equal(sent.body.response_format.json_schema.schema.additionalProperties, false);
  assert.equal(sent.body.messages[0].role, 'system'); assert.match(sent.body.messages[0].content, /^SYS\n/);
  assert.equal(sent.body.messages[1].content, '<material>hi</material>');
  // A model chosen for the action is sent as it is, without an effort.
  p.s.ai.routerModels = { 'ai-translate': 'vendor/model' };
  assert.equal(ai.aiModel(p, ai.aiAction('ai-translate')), 'vendor/model');
});

test('OpenRouter: missing key, HTTP errors, unreadable and wrong answers, cancelling', async () => {
  const p = routerPlugin(), sig = new AbortController().signal, req = { system: 's', stdin: 'x', schema: TEXT };
  const key = process.env.OPENROUTER_API_KEY; delete process.env.OPENROUTER_API_KEY;
  await assert.rejects(ai.aiCallCli(p, req, sig), e => e.kind === 'noKey');
  assert.deepEqual(await ai.aiProbe(p), { ok: false, kind: 'noKey' });
  assert.equal(ai.aiErrorText(p, new ai.AIError('noKey')), 'Enter the OpenRouter API key in Settings → Neurodian.');
  assert.equal(ai.aiNeeds(p), 'OpenRouter API key');
  if (key !== undefined) process.env.OPENROUTER_API_KEY = key;
  await withFetch(async () => reply(401, { error: { message: 'No auth credentials found' } }), async () => {
    await assert.rejects(ai.aiCallCli(p, req, sig), e => e.kind === 'cliError' && e.detail === 'No auth credentials found');
    assert.match(ai.aiErrorText(p, new ai.AIError('cliError', 'No auth credentials found')), /Check the OpenRouter API key/);
  });
  await withFetch(async () => ({ ok: false, status: 502, json: async () => { throw SyntaxError('html'); } }), () =>
    assert.rejects(ai.aiCallCli(p, req, sig), e => e.kind === 'badJson' && e.detail === 'HTTP 502'));
  assert.equal(ai.aiErrorText(p, new ai.AIError('badJson')), 'OpenRouter returned an answer that could not be read.');
  await withFetch(async () => reply(200, { choices: [{ message: { content: 'Sorry, I cannot.' } }] }), () =>
    assert.rejects(ai.aiCallCli(p, req, sig), e => e.kind === 'noStructured'));
  await withFetch(async () => reply(200, { choices: [{ message: { content: '{"text":3}' } }] }), () =>
    assert.rejects(ai.aiCallCli(p, req, sig), e => e.kind === 'noStructured'));
  const ctrl = new AbortController();
  await withFetch((url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(Object.assign(Error('aborted'), { name: 'AbortError' })))), async () => {
    const run = ai.aiCallCli(p, req, ctrl.signal);
    ctrl.abort();
    await assert.rejects(run, e => e.kind === 'cancelled');
  });
  assert.deepEqual(await withFetch(null, () => ai.aiProbe(routerPlugin())), { ok: true });
});

// ---------- Model names from Claude Code ----------
test('Claude model names: aliases and IDs get the display name, the default is named, names map back to aliases', () => {
  const list = [
    { value: 'default', resolvedModel: 'claude-opus-5-5', displayName: 'Default (recommended)', description: 'Opus 5.5 · Best for everyday, complex tasks' },
    { value: 'opus', resolvedModel: 'claude-opus-5-5', displayName: 'Opus 5.5' },
    { value: 'fable', resolvedModel: 'claude-fable-5-2', displayName: 'Fable 5.2' },
    { value: 'claude-opus-4-8', resolvedModel: 'claude-opus-4-8', displayName: 'Opus 4.8', overflow: true },
    { value: 'broken' }, null,
  ];
  const n = ai.claudeModelNames(list);
  assert.deepEqual(n, { opus: 'Opus 5.5', fable: 'Fable 5.2', 'claude-opus-4-8': 'Opus 4.8', 'claude-opus-5-5': 'Opus 5.5', 'claude-fable-5-2': 'Fable 5.2', '': 'Opus 5.5' });
  // Without a model of the same ID, the default's description gives its name.
  assert.equal(ai.claudeModelNames([{ value: 'default', resolvedModel: 'x', description: 'Sonnet 9 · Fast' }])[''], 'Sonnet 9');
  assert.deepEqual(ai.claudeModelNames([]), {});
  const p = { s: { modelNames: { claude: n } } };
  assert.equal(ai.modelName(p, 'claude', 'opus'), 'Opus 5.5');
  assert.equal(ai.modelName(p, 'claude', 'claude-opus-5-5'), 'Opus 5.5');
  assert.equal(ai.modelName(p, 'claude', 'opus[1m]'), 'opus[1m]');
  assert.equal(ai.modelName(p, 'claude', ''), 'Opus 5.5');
  assert.equal(ai.modelName(p, 'codex', 'opus'), 'opus');
  assert.equal(ai.modelValue(p, 'claude', ' opus 5.5 '), 'opus');
  assert.equal(ai.modelValue(p, 'claude', 'Opus 4.8'), 'claude-opus-4-8');
  assert.equal(ai.modelValue(p, 'claude', 'sonnet'), 'sonnet');
  assert.equal(ai.modelValue(p, 'claude', ''), '');
  assert.equal(ai.modelValue({ s: {} }, 'claude', 'Opus 5.5'), 'Opus 5.5');
});

test('Answer heading names the model: Claude names, IDs read as names, Codex names, OpenRouter IDs', () => {
  const p = { s: { modelNames: { claude: { opus: 'Opus 5.5', 'claude-opus-5-5': 'Opus 5.5' }, codex: { 'gpt-6.1-sol': 'GPT-6.1-Sol' } } } };
  assert.equal(ai.answerModel(p, 'claude', 'claude-opus-5-5'), 'Opus 5.5');
  assert.equal(ai.answerModel(p, 'claude', 'claude-opus-5-5[1m]'), 'Opus 5.5 (1M)');
  assert.equal(ai.answerModel(p, 'claude', 'claude-fable-5-2'), 'Fable 5.2');
  assert.equal(ai.answerModel(p, 'claude', 'claude-haiku-4-5-20251001'), 'Haiku 4.5');
  assert.equal(ai.answerModel(p, 'claude', 'claude-sonnet-5'), 'Sonnet 5');
  assert.equal(ai.answerModel(p, 'claude', 'custom-model'), 'custom-model');
  assert.equal(ai.answerModel(p, 'claude', '<synthetic>'), '');
  assert.equal(ai.answerModel(p, 'claude', undefined), '');
  assert.equal(ai.answerModel({ s: {} }, 'claude', 'claude-opus-5-5'), 'Opus 5.5');
  assert.equal(ai.answerModel(p, 'codex', 'gpt-6.1-sol'), 'GPT-6.1-Sol');
  assert.equal(ai.answerModel(p, 'codex', 'gpt-x'), 'gpt-x');
  assert.equal(ai.answerModel(p, 'openrouter', 'openai/gpt-6'), 'openai/gpt-6');
  const note = ai.patchTurn('', { id: 'i', user: 'You', question: 'Q', provider: 'Claude Code · Opus 5.5', answer: 'A', date: '' });
  assert.match(note, /\*\*Claude Code · Opus 5\.5\*\*\n\nA\n/);
});

// ---------- Panel and settings strings ----------
test('Panel and settings strings: every entry in all 14 interface languages', () => {
  const langs = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];
  const split = v => Array.isArray(v) ? v : String(v).split('|');
  const holes = v => (v.match(/\{\w+\}/g) || []).sort().join();
  // Names and words that read the same in several languages.
  const same = /^(OpenRouter.*|Terminal|Model|Modell|Modelo|Modello|Auto|Nota|Note|Notes|Connexion|Automatico|Status|Token|API.*|CLI.*|OK|Whisper.*|China|Hong ?Kong)$/i;
  for (const [name, table] of Object.entries(ai.i18n)) {
    assert.deepEqual(Object.keys(table).sort(), [...langs].sort(), name + ': languages');
    const en = split(table.en);
    for (const lang of langs) {
      const v = split(table[lang]);
      assert.equal(v.length, en.length, name + '.' + lang + ': entries');
      v.forEach((x, i) => {
        assert.ok(x.trim(), name + '.' + lang + '[' + i + '] is empty');
        assert.equal(holes(x), holes(en[i]), name + '.' + lang + '[' + i + ']: placeholders');
        if (lang !== 'en' && x.length > 3 && !same.test(x)) assert.notEqual(x, en[i], name + '.' + lang + '[' + i + '] is still English');
      });
    }
  }
});

test('Your name: one line of at most 60 characters, escaped in notes', () => {
  assert.equal(ai.userName('  Matt \n  Smith '), 'Matt Smith');
  assert.equal(ai.userName(''), '');
  assert.equal(ai.userName(undefined), '');
  assert.equal(ai.userName('あ'.repeat(70)).length, 60);
  assert.equal(ai.noteText('*Matt* [x]'), '\\*Matt\\* \\[x\\]');
  assert.equal(ai.noteText('まっと'), 'まっと');
  const note = ai.patchTurn('', { id: 'i', user: ai.noteText('M_a'), question: 'Q' });
  assert.match(note, /^-------\n\n\*\*M\\_a\*\*\n\nQ\n/);
});

test('Look up meaning searches the web by default; saved settings from before 1.9.1 switch once', () => {
  assert.equal(ai.aiMigrate({ v: 2, defineSearch: false }).defineSearch, true);
  assert.equal(ai.aiMigrate({}).defineSearch, true);
  const S = ai.aiMigrate({ v: 2, defineSearch: false });
  assert.equal(S.v, 3);
  S.defineSearch = false;
  assert.equal(ai.aiMigrate(S).defineSearch, false, 'turned off again after the switch: stays off');
  // 2.12.11: Explain › Briefly keeps it; the AI dictionary has its own (dictSearch, on by default).
  assert.equal(ai.aiAction('ai-explain-brief').searchSetting, 'defineSearch');
  assert.equal(ai.aiDefaults.dictSearch, true);
});

// ---------- 2.0 ----------
test('Braille tables: in main.js, nothing downloaded at run time (specification rev. D, 7.5 and 10.2)', async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  // No download of dependencies, and nothing run as code from a string, except the bundled MathLive (2.51.0): one
  // new Function, run only after the SHA-256 of the code is checked (test/math.test.js checks it is that of npm).
  assert.equal(/raw\.githubusercontent\.com|github\.com\/[^'"]*\/releases\/download/.test(src.replace(/\/\/[^\n]*/g, '')), false);
  assert.equal(src.match(/new Function\(|\beval\(/g).length, 1);
  assert.match(src, /\n  if\(require\('crypto'\)\.createHash\('sha256'\)\.update\(js\)\.digest\('hex'\)!==M_MATHLIVE_SHA256\)throw new Error\([^\n]*\n  const module=\{exports:\{\}\};\n  new Function\('module','exports',/);
  assert.ok(ai.aiLouisTablesSize() > 500000);
  assert.equal(fs.existsSync(path.join(__dirname, '..', 'braille-tables.json')), false);
  assert.equal((await ai.aiEncode('braille', 'en-US', 'Hello, world!')).text, '⠠⠓⠑⠇⠇⠕⠂⠀⠸⠺⠖');
  // Japanese braille, Morse code and spelling alphabets do not need liblouis.
  assert.equal((await ai.aiEncode('morse', 'en-US', 'SOS')).text, '... --- ...');
});

test('Folders AI cannot access: AI actions find the folder of a note, case and slashes ignored', () => {
  const p = { s: { blocked: ['Private', '/Work/Secret/'] } };
  assert.equal(ai.aiBlockedFolder(p, { path: 'Private/a.md' }), 'Private');
  assert.equal(ai.aiBlockedFolder(p, { path: 'private/sub/b.md' }), 'Private');
  assert.equal(ai.aiBlockedFolder(p, { path: 'Work/Secret/c.md' }), 'Work/Secret');
  assert.equal(ai.aiBlockedFolder(p, { path: 'Privateer/a.md' }), null);
  assert.equal(ai.aiBlockedFolder(p, { path: 'Work/c.md' }), null);
  assert.equal(ai.aiBlockedFolder({ s: {} }, { path: 'Private/a.md' }), null);
  // The description of the setting says that it applies to AI actions too, in every language.
  for (const [lang, v] of Object.entries(ai.i18n.blockedText)) assert.ok(v.split('|')[1].length > ai.i18n.blockedText[lang].split('|')[0].length, lang);
  assert.match(ai.i18n.blockedText.en.split('|')[1], /AI actions do not run/);
});

test('Answers in notes: the place of the answer is found after it is written', () => {
  const entry = { id: 'x1', user: 'You', question: 'Q', provider: 'Claude Code', answer: 'A', date: '' };
  const note = ai.patchTurn(ai.patchTurn('', { ...entry, answer: null }), entry);
  const done = note.lastIndexOf('<!-- neurodian:x1:complete -->');
  const from = note.lastIndexOf('=======\n\n**', done);
  assert.ok(note.includes('\n\n=======\n<!-- neurodian:x1:complete -->'));
  assert.ok(from > 0 && note.slice(from, done).includes('\n\nA\n\n'));
});

test('Make an image: after Diagram or table in the menu; numbers not in the text are found', () => {
  const d = ai.AI_MENU_DEFAULT;
  assert.equal(d.indexOf('ai-make-image'), d.indexOf('ai-diagram') + 1);
  assert.deepEqual(ai.aiMiNumbers('１２,３４５円と 21.7% と 2022年度'), ['12345', '21.7', '2022']);
  // Step numbers up to 10 are allowed; others must be in the material.
  assert.deepEqual(ai.aiMiStray('Step 1\n2\n21.7%\n36〜38%\n50%', '21.7% から 36〜38% へ'), ['50']);
  assert.deepEqual(ai.aiMiStray('10.0%', '10.0%'), []);
  assert.equal(ai.aiMiFileName('a/b: c?*', 'svg'), 'a b c.svg');
  assert.equal(ai.aiMiFileName('', 'png'), 'image.png');
  assert.ok(ai.aiMiStdin('x', 'warm').endsWith('<request>\nwarm\n</request>'));
  assert.ok(!ai.aiMiStdin('x', '').includes('<request>'));
  assert.ok(ai.aiMiSystem('again').includes('again'));
});

test('Make an image: Codex image generation is turned on only for it, and its picture is found', () => {
  const on = ai.aiCodexArgs({ system: 's', schema: {}, tools: 'none', imageGen: true }, 'f.json').join(' ');
  const off = ai.aiCodexArgs({ system: 's', schema: {}, tools: 'none' }, 'f.json').join(' ');
  assert.ok(on.includes('features.image_generation=true') && !on.includes('features.image_generation=false'));
  assert.ok(off.includes('features.image_generation=false') && !off.includes('features.image_generation=true'));
  assert.equal(ai.aiCodexThread('{"type":"thread.started","thread_id":"01ab-cd"}\n{"type":"turn.started"}'), '01ab-cd');
  assert.equal(ai.aiCodexThread('nothing'), '');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-codex-'));
  try {
    const dir = path.join(home, 'generated_images', 't1');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'a.png'), 'x'); fs.writeFileSync(path.join(dir, 'note.txt'), 'x');
    const later = path.join(dir, 'b.png'); fs.writeFileSync(later, 'x');
    fs.utimesSync(later, new Date(), new Date(Date.now() + 5000));
    assert.equal(ai.aiCodexImageFile(home, 't1').file, later);
    assert.equal(ai.aiCodexImageFile(home, 'none'), null);
    assert.equal(ai.aiCodexImageFile(home, '../x'), null);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

// ---------- 2.3: Proofread ----------
const pfPlugin = (ai2 = {}) => {
  const S = { ...ai.aiDefaults, ...ai2 }; ai.aiMigrate(S);
  return { lang: 'ja', s: { ai: S }, save() {} };
};

test('Proofread: one menu item, its actions inside it, types of document in groups', () => {
  const p = { s: { ai: {} } };
  const shown = ai.aiMenuShown(p);
  assert.ok(shown.includes('ai-proofread'));
  for (const id of ['ai-notation', 'ai-rewrite']) assert.ok(!shown.includes(id), id);
  // 2.22.0: Check the content is a menu of its own, right after Proofread.
  assert.equal(shown[shown.indexOf('ai-proofread') + 1], 'ai-review');
  // 2.30.0: 13 types (notes, marketing, medical and finance added).
  assert.deepEqual(ai.AI_PF_GENRES.map(g => g.id), ['notes', 'casual', 'general', 'business', 'press', 'marketing', 'technical', 'academic', 'medical', 'finance', 'official', 'legal', 'creative']);
  assert.deepEqual([...new Set(ai.AI_PF_GENRES.map(g => g.cat))], ['daily', 'work', 'formal', 'creative']);
  assert.ok(ai.AI_PF_BY.get('legal').strict && ai.AI_PF_BY.get('creative').noNotation);
  assert.equal(ai.aiT({ lang: 'ja' }, 'pfGenreItem', { name: 'ビジネス' }), '文書の種類：ビジネス');
});

test('Proofread: saved settings are checked; notation is off for fiction unless turned on', () => {
  const p = pfPlugin({ proofGenre: 'gone', proofGenrePinned: ['legal', 'x', 'legal'], proofGenreRecent: 5, proofGuides: { press: 'A', x: 'B', legal: 3 }, proofNotation: { creative: true, business: 'no' }, proofChecks: ['logic', 'x'], proofLegal: true, proofLevel: 'huge' });
  const S = p.s.ai;
  assert.equal(S.proofGenre, 'auto', '2.25.0: Automatic, unless a valid type was saved');
  assert.deepEqual(S.proofGenrePinned, ['legal']);
  assert.deepEqual(S.proofGenreRecent, []);
  assert.deepEqual(S.proofGuides, { press: 'A' });
  assert.deepEqual(S.proofNotation, { creative: true });
  assert.deepEqual(S.proofChecks, ['logic']);
  assert.equal(S.proofLevel, 'light');
  assert.notEqual(S.proofGuides, ai.aiDefaults.proofGuides);
  assert.equal(ai.aiPfNotationOn(p, ai.AI_PF_BY.get('creative')), true);
  assert.equal(ai.aiPfNotationOn(pfPlugin(), ai.AI_PF_BY.get('creative')), false);
  assert.equal(ai.aiPfNotationOn(pfPlugin(), ai.AI_PF_BY.get('business')), true);
});

test('Proofread: the custom dictionary', () => {
  assert.deepEqual(ai.aiPfDict('# comment\nサーバ → サーバー\n\nObsidian\nuser -> ユーザー\na\tb'), [
    { from: 'サーバ', to: 'サーバー' }, { to: 'Obsidian' }, { from: 'user', to: 'ユーザー' }, { from: 'a', to: 'b' }]);
});

test('Proofread: prompts follow the type of document, guide, readers and dictionary', () => {
  const p = pfPlugin({ proofGenre: 'press', proofAudience: '中学生', proofDict: 'サーバ → サーバー', proofGuides: { official: '独自ガイド' } });
  const ctx = { plugin: p };
  const n = ai.aiPfPrompt('notation', '本文', ctx, { genre: 'press' });
  assert.match(n.system, /news article/); assert.match(n.system, /記者ハンドブック/);
  assert.match(n.stdin, /<readers>\n中学生/); assert.match(n.stdin, /<dictionary>\nサーバ → サーバー/);
  const o = ai.aiPfPrompt('notation', '本文', ctx, { genre: 'official' });
  assert.match(o.stdin, /<guide>\n独自ガイド/);
  const t = ai.aiPfPrompt('typos', '本文', ctx, { genre: 'press' });
  assert.doesNotMatch(t.system, /style guide/); assert.match(t.stdin, /<dictionary>/);
  const r = ai.aiPfPrompt('review', '本文', { ...ctx, web: true }, { genre: 'press', checks: ['numbers'] });
  assert.match(r.system, /"numbers"/); assert.doesNotMatch(r.system, /"facts"/); assert.match(r.system, /web search/); assert.doesNotMatch(r.stdin, /<dictionary>/);
  const l = ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'legal', level: 'concise', request: 'やわらかく' });
  assert.match(l.system, /legal effect/); assert.match(l.system, /concisely/); assert.match(l.stdin, /<request>\nやわらかく/);
  assert.doesNotMatch(ai.aiPfPrompt('rewrite', '本文', ctx, { genre: 'business' }).system, /legal effect/);
});

test('Proofread: results', async () => {
  const p = pfPlugin(), ctx = { plugin: p, input: '今日は晴れです。\n' };
  assert.equal(ai.aiPfFix({ text: '今日は晴れです。' }, ctx, 'pfNoChange').markdown, null);
  assert.equal(ai.aiPfFix({ text: '今日は晴れでした。' }, ctx, 'pfNoChange').markdown, '今日は晴れでした。');
  assert.equal(ai.aiPfFix({ text: ' ' }, ctx, 'pfNoChange').kind, 'fail');
  // Check the content…: only comments on words found in the text; nothing rewritten.
  const rv = ai.aiPfReviewFinalize({ issues: [
    { quote: '晴れ', check: 'facts', comment: '天気予報と合いません。', suggestion: '曇り' },
    { quote: '雨', check: 'facts', comment: '本文にない語', suggestion: '' },
    { quote: '晴れ', check: 'facts', comment: '天気予報と合いません。', suggestion: '' }] }, { plugin: p, input: '今日は 晴れです。' });
  assert.equal(rv.markdown, '> [!warning] 内容を確かめた結果 ' + ai.aiT(p, 'aiMark') + '\n> - **事実関係** 「晴れ」\n>   天気予報と合いません。\n>   → 曇り');
  assert.equal(ai.aiPfReviewFinalize({ issues: [] }, { plugin: p, input: 'x' }).markdown, null);
  // Suggest a rewrite…: the changes are confirmed, always for legal documents.
  const legal = ai.aiPfRewriteFinalize({ text: '新しい文' }, { plugin: pfPlugin({ proofDiff: false }), input: '古い文', option: { genre: 'legal' } });
  assert.equal(typeof legal.confirm, 'function');
  const direct = ai.aiPfRewriteFinalize({ text: '新しい文' }, { plugin: pfPlugin({ proofDiff: false }), input: '古い文', option: { genre: 'business' } });
  assert.equal(direct.markdown, '新しい文');
  assert.equal(typeof ai.aiPfRewriteFinalize({ text: '新しい文' }, { plugin: pfPlugin(), input: '古い文', option: { genre: 'business' } }).confirm, 'function');
});

// ---------- 2.5: Vertical preview ----------
test('Vertical preview: ruby, emphasis dots, upright numbers and !? pairs', () => {
  const pick = s => ai.tgParts(s).map(x => x.t === 'text' ? x.s : x.t + ':' + x.s + (x.r ? '/' + x.r : ''));
  assert.deepEqual(pick('｜東京《とうきょう》と|大阪(おおさか)'), ['ruby:東京/とうきょう', 'と', 'ruby:大阪/おおさか']);
  assert.deepEqual(pick('漢字《かんじ》を《《強調》》'), ['ruby:漢字/かんじ', 'を', 'dots:強調']);
  assert.deepEqual(pick('第12話は2026年！？'), ['第', 'tcy:12', '話は2026年', 'tcy:！？']);
  assert.deepEqual(pick('3.14と5!'), ['3.14と', 'tcy:5', 'upright:!']);
  assert.deepEqual(pick('ふつうの文'), ['ふつうの文']);
});

test('Vertical preview: direction from the text, and saved settings checked', () => {
  assert.equal(ai.tgDir('ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ', 'auto'), 'lr');
  assert.equal(ai.tgDir('モンゴル文字は ᠮᠣᠩᠭᠣᠯ と書きます。', 'auto'), 'rl');
  assert.equal(ai.tgDir('ᠮᠣᠩᠭᠣᠯ', 'rl'), 'rl');
  assert.equal(ai.tgDir('', 'auto'), 'rl');
  const p = { s: { ai: { tategaki: { font: 'x', size: 99, line: 25, dir: 'up' } } } };
  assert.deepEqual(ai.tgSettings(p), { font: 'serif', size: 40, line: 0, dir: 'auto' });
  assert.deepEqual(ai.tgSettings({ s: { ai: {} } }), { font: 'serif', size: 18, line: 0, dir: 'auto' });
});

test('Default models: the strongest where accuracy matters most', () => {
  const m = id => ai.aiAction(id).model;
  for (const id of ['ai-code', 'ai-debug', 'ai-explain', 'ai-cite', 'ai-sources', 'ai-review', 'ai-rewrite', 'ai-make-image', 'ai-latest', 'ai-document']) assert.equal(m(id), 'opus', id);
  // 2.11: the instructions and Diagram or table run Opus by default.
  for (const id of ['ai-prompt', 'ai-run-instruction', 'ai-run-instruction-replace', 'ai-diagram']) assert.equal(m(id), 'opus', id);
  for (const id of ['ai-summarize', 'ai-define', 'ai-tags-links']) assert.equal(m(id), 'sonnet', id);
  // 2.6.4: Sonnet where the result replaces the text without a confirmation, or a wrong pick goes unnoticed.
  for (const id of ['ai-proofread', 'ai-notation', 'ai-math-input', 'ai-link-card', 'ai-website', 'ai-video', 'ai-structure']) assert.equal(m(id), 'sonnet', id);
  // 2.55.0: Translate runs Haiku, as speed matters more there.
  for (const id of ['ai-map', 'ai-stock', 'ai-translate']) assert.equal(m(id), 'haiku', id);
});

test('Codex: each action names a class and an effort, never a model of Codex', () => {
  const want = {
    'ai-prompt': 'strong:high', 'ai-run-instruction': 'strong:high', 'ai-translate': 'standard:low', 'ai-proofread': 'standard:medium',
    'ai-notation': 'standard:medium', 'ai-review': 'top:high', 'ai-rewrite': 'strong:high', 'ai-summarize': 'light:medium', 'ai-define': 'standard:low',
    'ai-explain': 'strong:medium', 'ai-structure': 'standard:medium', 'ai-tags-links': 'standard:low', 'ai-cite': 'strong:high', 'ai-sources': 'strong:high',
    'ai-document': 'strong:high', 'ai-latest': 'strong:medium', 'ai-diagram': 'strong:high', 'ai-make-image': 'strong:medium', 'ai-code': 'strong:high', 'ai-debug': 'strong:high',
    'ai-math-input': 'standard:medium', 'ai-link-card': 'standard:medium', 'ai-website': 'standard:medium', 'ai-video': 'standard:low', 'ai-map': 'light:low', 'ai-stock': 'light:low'
  };
  for (const [id, c] of Object.entries(want)) assert.equal(ai.aiAction(id).codex, c, id);
  // No model name of Codex in the actions.
  for (const [id, c] of Object.entries(want)) assert.ok(!/gpt|sol|terra|luna|astra/i.test(JSON.stringify(ai.aiAction(id).codex)), id);
  const p = { s: { ai: { provider: 'codex', models: {}, codexModels: {}, routerModels: {}, actionEfforts: {}, codexTiers: {} }, models: {} }, save() {} };
  // The action's own model ("action"; since 2.43.0 the panel's is the default).
  const run = id => { const a = ai.aiAction(id); p.s.ai.codexModels[a.modelOf || id] ??= 'action'; return ai.aiModelFor(p, 'codex', ai.aiModel(p, a), ai.aiEffort(p, a)); };
  // No class given a model: Codex's default model with the action's effort.
  assert.deepEqual(run('ai-review'), { model: '', effort: 'high' });
  assert.deepEqual(run('ai-run-instruction-replace'), { model: '', effort: 'high' });
  // Classes given models: each action gets its class's model.
  p.s.ai.codexTiers = { light: 'm-light', standard: 'm-std', strong: 'm-strong', top: 'm-top' };
  assert.deepEqual(run('ai-review'), { model: 'm-top', effort: 'high' });
  assert.deepEqual(run('ai-rewrite'), { model: 'm-strong', effort: 'high' });
  assert.deepEqual(run('ai-explain'), { model: 'm-strong', effort: 'medium' });
  assert.deepEqual(run('ai-summarize'), { model: 'm-light', effort: 'medium' });
  assert.deepEqual(run('ai-run-instruction'), { model: 'm-strong', effort: 'high' });
  // Claude's aliases in internal calls stand for a class.
  assert.deepEqual(ai.aiModelFor(p, 'codex', 'haiku'), { model: 'm-light', effort: 'low' });
  assert.deepEqual(ai.aiModelFor(p, 'codex', '@strong:medium'), { model: 'm-strong', effort: 'medium' });
  // A chosen effort or model still wins.
  ai.aiTuneSet(p, 'ai-review', 'effort', 'max');
  assert.deepEqual(run('ai-review'), { model: 'm-top', effort: 'max' });
  ai.aiTuneSet(p, 'ai-review', 'model', 'gpt-x');
  assert.deepEqual(run('ai-review'), { model: 'gpt-x', effort: 'max' });
  // A model that Codex no longer lists falls back to Codex's default model.
  p.s.modelNames = { codex: { 'm-std': 'M Std' } };
  assert.deepEqual(run('ai-define'), { model: 'm-std', effort: 'low' });
  assert.deepEqual(run('ai-map'), { model: '', effort: 'low' });
  assert.equal(ai.aiCodexShown(p, 'm-std'), 'M Std');
  // Claude and OpenRouter are not affected by the classes.
  assert.equal(ai.aiModel({ s: { ai: { provider: 'claude', models: { 'ai-review': 'action' } } } }, ai.aiAction('ai-review')), 'opus');
  // 2.43.0: none chosen: the panel's model (none here: Claude Code's own default), not Opus.
  assert.equal(ai.aiModel({ s: { ai: { provider: 'claude', models: {} }, models: {} } }, ai.aiAction('ai-review')), '');
  assert.deepEqual(ai.aiModelFor(p, 'claude', 'opus'), { model: 'opus', effort: '' });
  // Saved classes are cleaned on load.
  const S = { codexTiers: { light: ' a ', top: 3, bogus: 'x', strong: '' } };
  ai.aiMigrate(S);
  assert.deepEqual(S.codexTiers, { light: 'a' });
});

test('Summarize: the length is counted in characters or in words, after the text', async () => {
  assert.equal(ai.aiSumUnit('今日は晴れです。'), 'chars');
  assert.equal(ai.aiSumUnit('오늘은 날씨가 맑습니다.'), 'chars');
  assert.equal(ai.aiSumUnit('今天天气很好。'), 'chars');
  assert.equal(ai.aiSumUnit('วันนี้อากาศดี'), 'chars');
  assert.equal(ai.aiSumUnit('The weather is fine today.'), 'words');
  assert.equal(ai.aiSumUnit('Сегодня хорошая погода.'), 'words');
  assert.equal(ai.aiSumUnit('Obsidianのプラグインを作る'), 'chars');
  assert.equal(ai.aiSumCount('今日は 晴れ。\n明日も。', 'chars'), 10);
  assert.equal(ai.aiSumCount('- The weather is fine — today.', 'words'), 5);
  const p = { s: { ai: { sumMode: 'size', sumChars: 300, sumWords: 120 } } };
  assert.deepEqual(ai.aiSumOption(p, '日本語の文章'), { unit: 'chars', n: 300 });
  assert.deepEqual(ai.aiSumOption(p, 'An English text'), { unit: 'words', n: 120 });
  p.s.ai.sumMode = 'bullets';
  assert.deepEqual(ai.aiSumOption(p, 'An English text'), { unit: 'words', n: 0 });
  assert.match(ai.aiSumPrompt('x', { unit: 'chars', n: 200 }).system, /about 200 characters \(between 180 and 220/);
  assert.match(ai.aiSumPrompt('x', { unit: 'words', n: 100 }).system, /about 100 words/);
  assert.match(ai.aiSumPrompt('x', { unit: 'words', n: 0 }).system, /3 to 5 Markdown bullet points/);
  // A summary far off the length is asked once more, and the closer one is kept.
  const calls = [], answers = ['あ'.repeat(400), 'い'.repeat(210)];
  const ctx = { plugin: { s: { ai: {} } }, action: ai.aiAction('ai-summarize'), callCli: async req => { calls.push(req); return { text: answers[calls.length - 1] }; } };
  const r = await ai.aiSumRun('本'.repeat(3000), ctx, { unit: 'chars', n: 200 });
  assert.equal(calls.length, 2);
  assert.match(calls[1].stdin, /The draft has 400 characters/);
  assert.match(r.markdown, /い{210}/);
  const S = { sumMode: 'x', sumChars: 3, sumWords: 'abc' };
  ai.aiMigrate(S);
  assert.deepEqual([S.sumMode, S.sumChars, S.sumWords], ['bullets', 200, 100]);
});

test('Model and thinking effort chosen for an action reach every provider', () => {
  const p = { s: { ai: { provider: 'claude', models: {}, codexModels: {}, routerModels: {}, actionEfforts: {} }, models: {} }, save() {} };
  const a = ai.aiAction('ai-proofread');
  assert.equal(ai.aiEffort(p, a), '');
  ai.aiTuneSet(p, 'ai-proofread', 'effort', 'high');
  ai.aiTuneSet(p, 'ai-proofread', 'model', 'opus');
  assert.equal(ai.aiEffort(p, a), 'high');
  assert.equal(ai.aiModel(p, a), 'opus');
  // Claude Code gets --effort.
  const args = ai.aiArgs({ schema: {}, tools: 'none', model: 'opus', effort: 'high', system: 'S' });
  assert.deepEqual(args.slice(args.indexOf('--model'), args.indexOf('--model') + 4), ['--model', 'opus', '--effort', 'high']);
  // Codex and OpenRouter: their own choices, kept apart; a chosen effort replaces the tier's.
  p.s.ai.provider = 'codex';
  assert.equal(ai.aiEffort(p, a), '');
  p.s.ai.codexModels['ai-proofread'] = 'action';
  assert.equal(ai.aiModel(p, a), '@standard:medium');
  assert.deepEqual(ai.aiModelFor(p, 'codex', 'sonnet', ''), { model: '', effort: 'medium' });
  ai.aiTuneSet(p, 'ai-proofread', 'effort', 'xhigh');
  assert.deepEqual(ai.aiModelFor(p, 'codex', 'sonnet', ai.aiEffort(p, a)), { model: '', effort: 'xhigh' });
  ai.aiTuneSet(p, 'ai-proofread', 'model', 'gpt-x');
  assert.deepEqual(ai.aiModelFor(p, 'codex', ai.aiModel(p, a), ai.aiEffort(p, a)), { model: 'gpt-x', effort: 'xhigh' });
  p.s.ai.provider = 'openrouter';
  assert.deepEqual(ai.aiModelFor(p, 'openrouter', 'opus', ''), { model: 'openrouter/auto', effort: 'high' });
  // Clearing goes back to the default; unknown efforts are dropped on load.
  p.s.ai.provider = 'claude';
  ai.aiTuneSet(p, 'ai-proofread', 'effort', '');
  assert.equal(ai.aiEffort(p, a), '');
  const S = { actionEfforts: { claude: { 'ai-prompt': 'high', 'ai-x': 'nonsense' }, codex: 'bad' } };
  ai.aiMigrate(S);
  assert.deepEqual(S.actionEfforts, { claude: { 'ai-prompt': 'high' } });
});

// ---------- 2.6.12 ----------
test('Highlight the key points: passages wrapped in place, never in code, links, tables, math or old highlights', () => {
  const M = s => '<mark class="nd-hl">' + s + '</mark>';
  const text = 'Intro.\n\nThe deadline is May 1.\n`The deadline is May 1.` and [[Note]]\n\n| a | b |\n|---|---|\n| key fact | x |\n- Costs fell by 20%.\nMath $x=1$ here.';
  const r = ai.aiHighlightMarks(text, ['The deadline is May 1.', '- Costs fell by 20%.', 'key fact', 'Missing words']);
  assert.equal(r.n, 2);
  assert.equal(r.text, 'Intro.\n\n' + M('The deadline is May 1.') + '\n`The deadline is May 1.` and [[Note]]\n\n| a | b |\n|---|---|\n| key fact | x |\n- ' + M('Costs fell by 20%.') + '\nMath $x=1$ here.');
  // A passage in code only is not marked; the second place outside code is used.
  assert.equal(ai.aiHighlightMarks('`abc` abc', ['abc']).text, '`abc` ' + M('abc'));
  // Markdown, several lines or a single character cannot be marked; list, quote and heading marks are dropped.
  for (const q of ['**bold** text', 'a\nb', 'x', 'see [[Note]]', 'a_b', '']) assert.equal(ai.aiHlQuote(q), '', q);
  assert.equal(ai.aiHlQuote('> ## 重要な結論'), '重要な結論');
  assert.equal(ai.aiHlQuote('- [ ] 締め切りは5月1日'), '締め切りは5月1日');
  // Existing highlights are left alone; Japanese text is matched character for character.
  assert.equal(ai.aiHighlightMarks('==結論== 結論は明日。', ['結論']).text, '==結論== ' + M('結論') + 'は明日。');
});

test('Highlight the key points: written at once (2.22.3), nothing found, and the menu place after Summarize', async () => {
  const fin = ai.aiAction('ai-highlight').finalize;
  const ctx = { plugin: { lang: 'en' }, input: 'Alpha beta. Gamma delta.' };
  const none = await fin({ highlights: ['Not there', '**x**'] }, ctx);
  assert.equal(none.kind, 'fail'); assert.equal(none.reason, 'Nothing to highlight was found.');
  const r = await fin({ highlights: ['Gamma delta.', 'Gamma delta.', 'Alpha beta.'] }, ctx);
  // 2.22.3: no window to choose the passages; each found once.
  assert.equal(r.kind, 'write'); assert.equal(r.confirm, undefined);
  assert.equal(r.markdown, '<mark class="nd-hl">Alpha beta.</mark> <mark class="nd-hl">Gamma delta.</mark>');
  const a = ai.aiAction('ai-highlight');
  assert.equal(a.model, 'sonnet'); assert.equal(a.codex, 'standard:low'); assert.ok(a.wholeNote && a.fixedMode && a.noCommand);
  assert.equal(ai.aiT({ lang: 'ja' }, 'highlight'), '重要な部分をハイライトする');
  const shown = ai.aiMenuShown({ s: { ai: {} } });
  // 2.31.0: Summarize video or audio between them.
  assert.deepEqual(shown.slice(shown.indexOf('ai-summarize'), shown.indexOf('ai-summarize') + 3), ['ai-summarize', 'ai-summarize-media', 'ai-highlight']);
  // A saved order from before 2.6.12 gets it after Summarize (and Summarize video or audio).
  const l = ai.aiMenuLayout({ s: { ai: { menu: ['ai-translate', 'ai-summarize', 'ai-define'] } } });
  assert.deepEqual(l.slice(l.indexOf('ai-summarize'), l.indexOf('ai-summarize') + 3), ['ai-summarize', 'ai-summarize-media', 'ai-highlight']);
});

test('Run with instruction… on an empty line or in an empty note', () => {
  const ed = (doc, a, b = a) => {
    const pos = o => { const pre = doc.slice(0, o).split('\n'); return { line: pre.length - 1, ch: pre[pre.length - 1].length }; };
    const off = p => doc.split('\n').slice(0, p.line).reduce((n, l) => n + l.length + 1, 0) + p.ch;
    return { getValue: () => doc, listSelections: () => [{ anchor: pos(a), head: pos(b) }], posToOffset: off };
  };
  const t = e => ai.aiEmptyTarget(e, ai.aiTarget(e));
  assert.deepEqual(t(ed('', 0)), { ok: true, from: 0, to: 0, text: '', empty: true });
  assert.deepEqual(t(ed('Para.\n  \nNext', 7)), { ok: true, from: 6, to: 8, text: '  ', empty: true });
  // A line with text keeps its usual target; the properties put the result after them.
  assert.deepEqual(t(ed('Para.', 2)), { ok: true, from: 0, to: 5, text: 'Para.' });
  const fm = '---\ntags: x\n---\n';
  assert.deepEqual(t(ed(fm, 5)), { ok: true, from: fm.length, to: fm.length, text: '', empty: true });
  // A prompt without material sends only the instruction.
  const b = ai.aiAction('ai-prompt').buildPrompt('  ', {}, 'Write a haiku');
  assert.equal(b.stdin, '<instruction>\nWrite a haiku\n</instruction>'); assert.match(b.system, /no material/);
  assert.match(ai.aiAction('ai-prompt').buildPrompt('text', {}, 'x').stdin, /<material>/);
});

test('Citation styles: Automatic by default, Chicago, APA, MLA, Harvard, Vancouver and IEEE (2.6.14)', () => {
  const art = { kind: 'article', authors: ['Yann LeCun', 'Yoshua Bengio', 'Geoffrey Hinton'], title: 'Deep learning', container: 'Nature', publisher: 'Springer', year: '2015', url: 'https://doi.org/10.1038/nature14539' };
  const book = { kind: 'book', authors: ['Thomas S. Kuhn'], title: 'The Structure of Scientific Revolutions', publisher: 'University of Chicago Press', year: '1962', url: 'https://openlibrary.org/works/OL1W' };
  const web = { kind: 'web', authors: [], title: 'Climate change', container: 'WHO', year: '', url: 'https://www.who.int/x' };
  const C = (m, s) => ai.aiCiteText(m, s);
  assert.equal(C(art, 'chicago'), 'LeCun, Yann, Yoshua Bengio, and Geoffrey Hinton. “Deep learning.” *Nature* (2015). <https://doi.org/10.1038/nature14539>');
  assert.equal(C(book, 'chicago'), 'Kuhn, Thomas S. *The Structure of Scientific Revolutions*. University of Chicago Press, 1962. <https://openlibrary.org/works/OL1W>');
  assert.equal(C(web, 'chicago'), '“Climate change.” WHO. <https://www.who.int/x>');
  assert.equal(C(art, 'apa'), 'LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. *Nature*. <https://doi.org/10.1038/nature14539>');
  assert.equal(C(book, 'apa'), 'Kuhn, T. S. (1962). *The Structure of Scientific Revolutions*. University of Chicago Press. <https://openlibrary.org/works/OL1W>');
  assert.equal(C(web, 'apa'), '*Climate change*. (n.d.). WHO. <https://www.who.int/x>');
  assert.equal(C(art, 'mla'), 'LeCun, Yann, et al. “Deep learning.” *Nature*, 2015, <https://doi.org/10.1038/nature14539>.');
  assert.equal(C(book, 'mla'), 'Kuhn, Thomas S. *The Structure of Scientific Revolutions*. University of Chicago Press, 1962.');
  assert.equal(C(art, 'harvard'), 'LeCun, Y., Bengio, Y. and Hinton, G. (2015) ‘Deep learning’, *Nature*. Available at: <https://doi.org/10.1038/nature14539>.');
  assert.equal(C(art, 'vancouver'), 'LeCun Y, Bengio Y, Hinton G. Deep learning. Nature. 2015. <https://doi.org/10.1038/nature14539>');
  assert.equal(C(book, 'vancouver'), 'Kuhn TS. The Structure of Scientific Revolutions. University of Chicago Press; 1962. <https://openlibrary.org/works/OL1W>');
  assert.equal(C(art, 'ieee'), 'Y. LeCun, Y. Bengio, and G. Hinton, “Deep learning,” *Nature*, 2015. <https://doi.org/10.1038/nature14539>');
  assert.equal(C(web, 'ieee'), '“Climate change,” WHO. [Online]. Available: <https://www.who.int/x>');
  // Names in Japanese, Chinese and Korean are kept as written.
  assert.match(C({ ...book, authors: ['夏目 漱石'] }, 'apa'), /^夏目 漱石\. \(1962\)/);
  // Automatic: the field's standard the model gave, else Chicago; a chosen style is kept.
  assert.equal(ai.aiCiteResolve('auto', 'vancouver'), 'vancouver');
  assert.equal(ai.aiCiteResolve('auto', undefined), 'chicago');
  assert.equal(ai.aiCiteResolve('auto', 'nonsense'), 'chicago');
  assert.equal(ai.aiCiteResolve('mla', 'apa'), 'mla');
  assert.deepEqual(ai.AI_CITE_STYLES, ['auto', 'chicago', 'apa', 'mla', 'harvard', 'vancouver', 'ieee', 'iso690', 'nfiso690', 'uneiso690', 'mhra', 'oscola', 'eu', 'zitierfibel', 'gost705', 'gost7100', 'gost711', 'gost7108', 'nbr6023', 'ili', 'jss', 'sist02', 'gb7714']);
  const p = { lang: 'ja', locale: 'ja', s: { ai: {} } };
  assert.equal(ai.aiCiteDefault(p), 'auto');
  assert.deepEqual(ai.aiCiteOrder(p), ['auto', 'chicago', 'apa', 'mla', 'harvard', 'vancouver', 'ieee', 'iso690', 'nfiso690', 'uneiso690', 'mhra', 'oscola', 'eu', 'zitierfibel', 'gost705', 'gost7100', 'gost711', 'gost7108', 'nbr6023', 'ili', 'jss', 'sist02', 'gb7714']);
  p.s.ai.citeStyle = 'apa';
  assert.deepEqual(ai.aiCiteOrder(p).slice(0, 2), ['apa', 'auto']);
  assert.equal(ai.aiT(p, 'citeSt_auto'), 'おまかせ（分野の標準。なければシカゴスタイル）');
  assert.equal(ai.aiT(p, 'citeStyle'), '引用スタイル');
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of [...ai.AI_CITE_STYLES.map(x => 'citeSt_' + x), 'citeStyle', 'citeDefaultMark', 'citeDocDesc', 'citeSetDefault', 'citeSetDefaultDesc'])
      assert.notEqual(ai.aiT({ lang, locale: lang, s: { ai: {} } }, k), k, lang + ' ' + k);
  // Saved settings are cleaned.
  const S = { citeStyle: 'gone' }; ai.aiMigrate(S); assert.equal(S.citeStyle, undefined);
  // The model is asked for the field's standard with the sources.
  for (const id of ['ai-cite', 'ai-sources']) {
    const a = ai.aiAction(id);
    assert.ok(a.citeMenu, id);
    assert.deepEqual(a.outputSchema.properties.citeStyle.enum, ['chicago', 'apa', 'mla', 'harvard', 'vancouver', 'ieee', 'iso690', 'nfiso690', 'uneiso690', 'mhra', 'oscola', 'eu', 'zitierfibel', 'gost705', 'gost7100', 'gost711', 'gost7108', 'nbr6023', 'ili', 'jss', 'sist02', 'gb7714'], id);
    assert.match(a.buildPrompt('x').system, /"citeStyle".*"vancouver" for medicine.*"chicago" for history and other fields, and whenever the field has no standard/, id);
  }
  assert.ok(ai.AI_DOC_WEB_SCHEMA.properties.citeStyle);
  assert.match(ai.aiDocSystem('report', true), /"citeStyle"/);
  assert.doesNotMatch(ai.aiDocSystem('report', false), /"citeStyle"/);
});

test('Citation styles: 社会学評論スタイル, SIST 02 and GB/T 7714 in every language; Japanese notation (2.6.14)', () => {
  const P = lang => ({ lang, locale: lang, s: { ai: {} } });
  for (const l of ['ja', 'en', 'ko', 'de', 'zh-CN', 'zh-TW']) assert.deepEqual(ai.aiCiteStylesFor(P(l)), ['auto', 'chicago', 'apa', 'mla', 'harvard', 'vancouver', 'ieee', 'iso690', 'nfiso690', 'uneiso690', 'mhra', 'oscola', 'eu', 'zitierfibel', 'gost705', 'gost7100', 'gost711', 'gost7108', 'nbr6023', 'ili', 'jss', 'sist02', 'gb7714'], l);
  assert.equal(ai.aiT(P('ja'), 'citeSt_jss'), '社会学評論スタイル');
  assert.equal(ai.aiT(P('zh-CN'), 'citeSt_gb7714'), 'GB/T 7714');
  // The journal by its own name with the society, so that it is not taken for 《社会学评论》 of China (2.6.14).
  assert.equal(ai.aiT(P('zh-CN'), 'citeSt_jss'), '日本社会学会『社会学評論』格式');
  assert.equal(ai.aiT(P('zh-TW'), 'citeSt_jss'), '日本社会學會『社会学評論』格式');
  assert.equal(ai.aiT(P('ko'), 'citeSt_jss'), '일본사회학회 『社会学評論』 스타일');
  const en = { lang: 'en', s: { ai: { citeStyle: 'jss' } } };
  assert.equal(ai.aiCiteDefault(en), 'jss');
  assert.equal(ai.aiCiteResolve('auto', 'jss', ai.aiCiteStylesFor(en)), 'jss');
  assert.equal(ai.aiCiteResolve('auto', 'nonsense', ai.aiCiteStylesFor(en)), 'chicago');
  assert.match(ai.aiCiteFieldRule(P('ja')), /in Japanese, give instead "jss".*humanities and social sciences.*"sist02" \(SIST 02\) for the natural sciences/);
  assert.match(ai.aiCiteFieldRule(P('zh-CN')), /Simplified Chinese, give "gb7714"/);
  assert.equal(ai.aiCiteFieldRule(P('en')), ai.aiCiteFieldRule(P('ja')));
  assert.equal(ai.aiCiteResolve('auto', 'gb7714', ai.aiCiteStylesFor(en)), 'gb7714');
  // The references.
  const jaBook = { kind: 'book', authors: ['見田 宗介'], title: '現代社会の理論', publisher: '岩波書店', year: '1996', url: '' };
  const jaArt = { kind: 'article', authors: ['佐藤 俊樹', '赤川 学'], title: '社会学の方法', container: '社会学評論', year: '2010', url: '' };
  const enBook = { kind: 'book', authors: ['Thomas S. Kuhn'], title: 'The Structure of Scientific Revolutions', publisher: 'University of Chicago Press', year: '1962', url: '' };
  const art = { kind: 'article', authors: ['Yann LeCun', 'Yoshua Bengio', 'Geoffrey Hinton', 'X Y'], title: 'Deep learning', container: 'Nature', year: '2015', url: 'https://doi.org/10.1038/nature14539' };
  assert.equal(ai.aiCiteText(jaBook, 'jss'), '見田 宗介, 1996,『現代社会の理論』岩波書店.');
  assert.equal(ai.aiCiteText(jaArt, 'jss'), '佐藤 俊樹・赤川 学, 2010,「社会学の方法」『社会学評論』.');
  assert.equal(ai.aiCiteText(enBook, 'jss'), 'Kuhn, Thomas S., 1962, *The Structure of Scientific Revolutions*, University of Chicago Press.');
  assert.equal(ai.aiCiteText(jaBook, 'sist02'), '見田 宗介. 現代社会の理論. 岩波書店, 1996.');
  assert.equal(ai.aiCiteText(art, 'sist02'), 'LeCun, Yann; Bengio, Yoshua; Hinton, Geoffrey, et al. Deep learning. Nature. 2015. <https://doi.org/10.1038/nature14539>');
  assert.equal(ai.aiCiteText(art, 'gb7714'), 'LECUN Y, BENGIO Y, HINTON G, et al. Deep learning[J]. Nature, 2015. <https://doi.org/10.1038/nature14539>');
  assert.equal(ai.aiCiteText({ ...jaBook, authors: ['费孝通'], title: '乡土中国', publisher: '三联书店', year: '1985' }, 'gb7714'), '费孝通. 乡土中国[M]. 三联书店, 1985.');
  // Documents in Japanese follow the guides by field.
  assert.match(ai.aiDocSystem('report', false), /社会学評論スタイルガイド of the Japan Sociological Society for the humanities and social sciences; SIST 02 .*for the natural sciences; and 公用文作成の考え方 .*for general writing/);
});

test('Citation styles of Europe, and a short description of every style in the menu (2.6.14)', () => {
  const art = { kind: 'article', authors: ['Yann LeCun', 'Yoshua Bengio'], title: 'Deep learning', container: 'Nature', year: '2015', url: 'https://doi.org/10.1038/nature14539' };
  const book = { kind: 'book', authors: ['Thomas S. Kuhn'], title: 'The Structure of Scientific Revolutions', publisher: 'University of Chicago Press', year: '1962', url: '' };
  const de = { kind: 'book', authors: ['Karl Larenz', 'Claus-Wilhelm Canaris'], title: 'Methodenlehre der Rechtswissenschaft', publisher: 'Springer', year: '1995', url: '' };
  const C = (m, s) => ai.aiCiteText(m, s);
  assert.equal(C(book, 'iso690'), 'KUHN, Thomas S. *The Structure of Scientific Revolutions*. University of Chicago Press, 1962.');
  assert.equal(C(art, 'iso690'), 'LECUN, Yann and BENGIO, Yoshua. Deep learning. *Nature*. 2015. Available from: <https://doi.org/10.1038/nature14539>');
  assert.equal(C(book, 'mhra'), 'Kuhn, Thomas S., *The Structure of Scientific Revolutions* (University of Chicago Press, 1962).');
  assert.equal(C(art, 'mhra'), 'LeCun, Yann and Yoshua Bengio, ‘Deep learning’, *Nature*, (2015) <https://doi.org/10.1038/nature14539>.');
  assert.equal(C(book, 'oscola'), 'Kuhn TS, *The Structure of Scientific Revolutions* (University of Chicago Press 1962)');
  assert.equal(C(art, 'oscola'), 'LeCun Y and Bengio Y, ‘Deep learning’ (2015) Nature <https://doi.org/10.1038/nature14539>');
  assert.equal(C(book, 'eu'), 'Kuhn, T. S. (1962), *The Structure of Scientific Revolutions*, University of Chicago Press.');
  assert.equal(C(art, 'eu'), 'LeCun, Y. and Bengio, Y. (2015), ‘Deep learning’, *Nature*. (<https://doi.org/10.1038/nature14539>)');
  assert.equal(C(de, 'zitierfibel'), 'Larenz, Karl/Canaris, Claus-Wilhelm: Methodenlehre der Rechtswissenschaft, 1995.');
  assert.equal(C({ ...art, authors: ['Max Mustermann'], title: 'Grundrechte', container: 'NJW' }, 'zitierfibel'), 'Mustermann, Max: Grundrechte, NJW 2015. <https://doi.org/10.1038/nature14539>');
  // Automatic knows them by field.
  assert.match(ai.aiCiteFieldRule({ lang: 'en' }), /"oscola" for law in the United Kingdom and Ireland; "zitierfibel" for law written in German; "eu" for documents of or about the institutions of the European Union; .*"iso690"/);
  // Every style has a short description, in every language, shown under its name in the submenu.
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    const q = { lang, locale: lang, s: { ai: {} } };
    for (const id of ai.AI_CITE_STYLES) {
      for (const k of ['citeSt_' + id, 'citeAbout_' + id]) assert.notEqual(ai.aiT(q, k), k, lang + ' ' + k);
      assert.ok(Array.from(ai.aiT(q, 'citeAbout_' + id)).length <= 70, lang + ' ' + id);
    }
  }
  const ja = { lang: 'ja', s: { ai: {} } };
  assert.equal(ai.aiT(ja, 'citeSt_eu'), 'EUスタイル（EU機関間スタイルガイド）');
  assert.equal(ai.aiT(ja, 'citeSt_zitierfibel'), '『Zitierfibel für Juristen』方式');
  assert.equal(ai.aiT(ja, 'citeAbout_oscola'), '英国・アイルランドの法学。');
  assert.equal(ai.aiCiteTitle(ja, 'auto'), 'おまかせ（分野の標準。なければシカゴスタイル） （既定） — ノートの分野の標準。なければシカゴ。');
});

test('Citation styles of Russia, France, Spain, Brazil and India (2.6.14)', () => {
  const art = { kind: 'article', authors: ['Yann LeCun', 'Yoshua Bengio'], title: 'Deep learning', container: 'Nature', year: '2015', url: 'https://doi.org/10.1038/nature14539' };
  const book = { kind: 'book', authors: ['Thomas S. Kuhn'], title: 'The Structure of Scientific Revolutions', publisher: 'University of Chicago Press', year: '1962', url: '' };
  const ru = { kind: 'web', authors: [], title: 'Численность населения', container: 'Росстат', year: '2024', url: 'https://rosstat.gov.ru/' };
  const web = { kind: 'web', authors: [], title: 'Climate change', container: 'WHO', year: '2023', url: 'https://www.who.int/x' };
  const C = (m, s) => ai.aiCiteText(m, s);
  const U = '<https://doi.org/10.1038/nature14539>';
  assert.equal(C(book, 'gost7100'), 'Kuhn, T. S. The Structure of Scientific Revolutions / T. S. Kuhn. — University of Chicago Press, 1962.');
  assert.equal(C(art, 'gost7100'), 'LeCun, Y. Deep learning / Y. LeCun, Y. Bengio // Nature. — 2015. — URL: ' + U);
  assert.equal(C(art, 'gost711'), C(art, 'gost7100'));
  assert.equal(C(ru, 'gost7100'), 'Численность населения // Росстат : [сайт]. — 2024. — URL: <https://rosstat.gov.ru/>');
  assert.equal(C(art, 'gost705'), 'LeCun Y., Bengio Y. Deep learning // Nature. 2015. URL: ' + U);
  assert.equal(C(ru, 'gost705'), 'Численность населения [Электронный ресурс] // Росстат. 2024. URL: <https://rosstat.gov.ru/>');
  assert.equal(C(ru, 'gost7108'), 'Численность населения // Росстат. 2024. URL: <https://rosstat.gov.ru/>');
  assert.equal(C(web, 'nfiso690'), '*Climate change* [en ligne]. WHO, 2023. Disponible à l’adresse : <https://www.who.int/x>');
  assert.equal(C(web, 'uneiso690'), '*Climate change* [en línea]. WHO, 2023. Disponible en: <https://www.who.int/x>');
  assert.equal(C(art, 'nfiso690'), 'LECUN, Yann et BENGIO, Yoshua. Deep learning. *Nature*. 2015. Disponible à l’adresse : ' + U);
  assert.equal(C(book, 'nbr6023'), 'KUHN, Thomas S. **The Structure of Scientific Revolutions**. University of Chicago Press, 1962.');
  assert.equal(C(art, 'nbr6023'), 'LECUN, Yann; BENGIO, Yoshua. Deep learning. **Nature**, 2015. Disponível em: ' + U + '.');
  assert.equal(C(book, 'ili'), 'Thomas S. Kuhn, *The Structure of Scientific Revolutions* (University of Chicago Press, 1962)');
  assert.equal(C(art, 'ili'), 'Yann LeCun and Yoshua Bengio, “Deep learning” Nature (2015), available at: ' + U);
  assert.match(ai.aiCiteFieldRule({ lang: 'en' }), /"gost7100" for material in Russian .*"nfiso690" for material in French; "uneiso690" for material in Spanish from Spain; "nbr6023" for material in Portuguese from Brazil; "ili" for law in India/);
  const ja = { lang: 'ja', s: { ai: {} } };
  assert.equal(ai.aiT(ja, 'citeSt_gost7100'), 'ГОСТ Р 7.0.100-2018');
  assert.equal(ai.aiT(ja, 'citeSt_ili'), 'ILI方式');
  assert.equal(ai.aiT(ja, 'citeAbout_nbr6023'), 'ブラジル：参考文献・引用（ABNT）。');
});

test('Citation styles are chosen as the target language is: a short submenu, and all the styles in a picker by group (2.6.14)', () => {
  assert.deepEqual(ai.AI_CITE_SITES.map(v => v.id), ai.AI_CITE_STYLES);
  // The groups follow one another without a break.
  const cats = ai.AI_CITE_SITES.map(v => v.cat).filter((c, i, a) => c !== a[i - 1]);
  assert.deepEqual(cats, ['global', 'intl', 'europe', 'russia', 'latam', 'asia']);
  const P = (ai_, lang = 'ja') => ({ lang, s: { ai: { citePinned: [], citeRecent: [], ...ai_ } }, save() {} });
  // The submenu: the default first, Automatic, the pinned, then five recent at most.
  assert.deepEqual(ai.aiCiteShort(P({})), ['auto']);
  assert.deepEqual(ai.aiCiteShort(P({ citeStyle: 'apa', citePinned: ['gost7100'], citeRecent: ['mla', 'apa', 'ieee', 'ili', 'jss', 'sist02', 'gb7714'] })),
    ['apa', 'auto', 'gost7100', 'mla', 'ieee', 'ili', 'jss']);
  // The picker: pinned, recent, then every style; a search finds a style by its description or group too.
  const p = P({ citePinned: ['oscola'], citeRecent: ['apa'] });
  const items = ai.aiSiteItems(p, 'cite', '');
  assert.deepEqual(items.slice(0, 2).map(x => [x.id, x.section]), [['oscola', 'pinned'], ['apa', 'recent']]);
  assert.equal(items.filter(x => x.section === 'all').length, ai.AI_CITE_STYLES.length);
  assert.deepEqual(ai.aiSiteItems(p, 'cite', 'ロシア').map(x => x.id), ['gost705', 'gost7100', 'gost711', 'gost7108']);
  assert.ok(ai.aiSiteItems(p, 'cite', '法学').map(x => x.id).includes('ili'));
  assert.deepEqual(ai.aiSiteItems(P({}, 'en'), 'cite', 'ABNT').map(x => x.id), ['nbr6023']);
  // A style used is remembered as recent and does not change the default of the settings.
  const q = P({ citeStyle: 'apa' });
  ai.aiSiteUse(q, 'cite', 'mhra');
  assert.equal(q.s.ai.citeStyle, 'apa');
  assert.deepEqual(q.s.ai.citeRecent, ['mhra']);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of ['citeAll', 'citeSearch', 'citecat_intl', 'citecat_europe', 'citecat_russia', 'citecat_latam', 'citecat_asia'])
      assert.notEqual(ai.aiT({ lang }, k), k, lang + ' ' + k);
});


test('Diagram or table…: a short description of what each format is for, in every language (2.6.15)', () => {
  const ids = ['auto', ...ai.AI_DG.map(f => f.id)];
  assert.equal(ids.length, 65);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    for (const id of ids) {
      const t = ai.aiT({ lang }, 'dgAbout_' + id);
      assert.notEqual(t, 'dgAbout_' + id, lang + ' ' + id);
      assert.ok(Array.from(t).length <= 80, lang + ' ' + id + ': ' + t);
      if (lang !== 'en' && !['pert'].includes(id)) assert.notEqual(t, ai.aiT({ lang: 'en' }, 'dgAbout_' + id), lang + ' ' + id + ' is still English');
    }
  }
  const ja = { lang: 'ja', s: { ai: {} } };
  assert.equal(ai.aiT(ja, 'dgAbout_fishbone'), '問題の原因を分類して洗い出す（特性要因図）。');
  // The filter finds a format by what it is for, after the formats found by name.
  assert.ok(ai.aiDgSearch(ja, 'クリティカルパス', null).includes('pert'));
  assert.ok(ai.aiDgSearch(ja, '優先順位', null).includes('eisenhower'));
});

test('Recent formats, documents and citation styles can be taken off the history (2.6.16)', () => {
  const p = { lang: 'ja', s: { ai: { diagramRecent: ['swot', 'pie'], docRecent: ['report', 'minutes'], citeRecent: ['apa', 'mla'], citePinned: [] } }, save() {} };
  ai.aiDgForget(p, 'swot');
  assert.deepEqual(p.s.ai.diagramRecent, ['pie']);
  ai.aiDocForget(p, 'minutes');
  assert.deepEqual(p.s.ai.docRecent, ['report']);
  ai.aiSiteForget(p, 'cite', 'apa');
  assert.deepEqual(p.s.ai.citeRecent, ['mla']);
  assert.deepEqual(ai.aiCiteShort(p), ['auto', 'mla']);
});

test('Make a document…: a short description of what each document is for, in every language (2.6.16)', () => {
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    for (const id of ai.AI_DOC_KINDS) {
      const t = ai.aiT({ lang }, 'docAbout_' + id);
      assert.notEqual(t, 'docAbout_' + id, lang + ' ' + id);
      assert.ok(Array.from(t).length <= 90, lang + ' ' + id + ': ' + t);
      if (lang !== 'en') assert.notEqual(t, ai.aiT({ lang: 'en' }, 'docAbout_' + id), lang + ' ' + id + ' is still English');
    }
  }
  const ja = { lang: 'ja', s: { ai: {} } };
  assert.equal(ai.aiT(ja, 'docAbout_approval'), '社内で決裁（費用・方針の承認）を求める。');
  // The filter finds a document by what it is for, after the documents found by name.
  assert.ok(ai.aiDocSearch(ja, '決裁').includes('approval'));
  assert.ok(ai.aiDocSearch(ja, '再発を防ぐ').includes('postmortem'));
});

test('Target language: a short line on where a language is used, where the name does not say it (2.6.17)', () => {
  const ja = { lang: 'ja', s: { ai: { langPinned: [], langRecent: [] } } };
  // None where the name says it all.
  for (const id of ['en-US', 'zh-CN', 'ja', 'ko-KR', 'it', 'pt-BR']) assert.equal(ai.aiLangAbout(ja, id), '', id);
  assert.match(ai.aiLangAbout(ja, 'en-GB'), /英連邦/);
  assert.match(ai.aiLangAbout(ja, 'pt-PT'), /アンゴラ/);
  const described = ai.AI_LANGUAGES.map(l => l.id).filter(id => ai.aiLangAbout({ lang: 'en' }, id));
  assert.ok(described.length >= 150);
  for (const lang of ['ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    for (const id of described) {
      const t = ai.aiLangAbout({ lang }, id);
      assert.ok(t && Array.from(t).length <= 120, lang + ' ' + id + ': ' + t);
    }
  // The search finds languages by where they are used, after those found by name.
  const ids = q => ai.aiLangSearch(ja, q).map(l => l.id);
  assert.ok(['ha', 'yo', 'ig'].every(id => ids('ナイジェリア').includes(id)));
  assert.equal(ids('英語')[0].startsWith('en'), true);
});

test('Target languages: Hindi in Latin letters, Bengali by country, and Urdu by country and script (2.7.1)', () => {
  const ids = ai.AI_LANGUAGES.map(l => l.id);
  const i = ids.indexOf('hi');
  assert.deepEqual(ids.slice(i, i + 9), ['hi', 'hi-Latn', 'bn-BD', 'bn-IN', 'ur-PK', 'ur-Latn-PK', 'ur-IN', 'ur-Deva-IN', 'ur-Latn-IN']);
  assert.ok(!ids.includes('ur') && !ids.includes('bn'));
  const ja = { lang: 'ja', s: { ai: { langPinned: [], langRecent: [] } } };
  assert.equal(ai.aiLangLabel(ja, 'ur-Deva-IN'), 'ウルドゥー語（インド・デーヴァナーガリー文字）');
  assert.match(ai.aiLangPrompt('ur-Latn-PK'), /Roman Urdu/);
  assert.match(ai.aiLangPrompt('ur-Deva-IN'), /Devanagari.*not turning it into Hindi/);
  const by = id => ai.AI_LANGUAGES.find(l => l.id === id);
  assert.deepEqual([by('ur-PK').braille, by('ur-IN').braille, by('ur-Deva-IN').braille], ['ur-pk-g1.utb', 'ur-pk-g1.utb', undefined]);
  for (const id of ['hi-Latn', 'ur-Latn-PK', 'ur-Latn-IN']) assert.deepEqual([by(id).morse, by(id).spelling], ['itu', 'icao'], id);
  assert.ok(ai.aiLangSearch(ja, 'ウルドゥー').length >= 5);
  for (const lang of ['en', 'ja', 'ru', 'zh-CN']) for (const id of ['hi-Latn', 'bn-BD', 'bn-IN', 'ur-PK', 'ur-Latn-PK', 'ur-IN', 'ur-Deva-IN', 'ur-Latn-IN']) assert.ok(ai.aiLangAbout({ lang }, id), lang + ' ' + id);
  // Saved Urdu becomes Urdu (Pakistan).
  const S = { langPinned: ['ur', 'fr', 'bn'], langRecent: ['ur'], autoTarget: 'bn', trPairs: { en: 'ur' } };
  ai.aiMigrate(S);
  assert.deepEqual([S.langPinned, S.langRecent, S.autoTarget, S.trPairs.en], [['ur-PK', 'fr', 'bn-BD'], ['ur-PK'], 'bn-BD', 'ur-PK']);
});


test('Debug code (2.7.2): after Write code…, Opus and its Codex class, with the model and effort chosen in its window', () => {
  const a = ai.aiAction('ai-debug');
  assert.deepEqual([a.model, a.codex, a.applyMode, a.fixedMode, a.noCommand, a.debugPicker, a.codeBlock], ['opus', 'strong:high', 'replace', true, true, true, true]);
  // Opus 5.5 is kept as Claude Code's alias; with Codex the action runs the class Claude's Opus stands for.
  const p = { s: { ai: { provider: 'codex', models: {}, codexModels: { 'ai-debug': 'action' }, routerModels: {}, actionEfforts: {}, codexTiers: { strong: 'm-strong' } }, models: {} }, save() {} };
  assert.deepEqual(ai.aiModelFor(p, 'codex', ai.aiModel(p, a), ai.aiEffort(p, a)), ai.aiModelFor(p, 'codex', 'opus', ''));
  assert.deepEqual(ai.aiModelFor(p, 'codex', ai.aiModel(p, a), ai.aiEffort(p, a)), { model: 'm-strong', effort: 'high' });
  // The choice made in the window is the action's own, per provider.
  p.s.ai.codexModels['ai-debug'] = 'gpt-x'; p.s.ai.actionEfforts.codex = { 'ai-debug': 'xhigh' };
  assert.deepEqual(ai.aiModelFor(p, 'codex', ai.aiModel(p, a), ai.aiEffort(p, a)), { model: 'gpt-x', effort: 'xhigh' });
  assert.equal(ai.AI_PICKERS.code.tune, 'ai-code');
  // In the menu and in the list of AI actions…, right after Write code….
  const shown = ai.aiMenuShown({ s: { ai: {} } });
  assert.equal(shown[shown.indexOf('ai-code') + 1], 'ai-debug');
  const l = ai.aiMenuLayout({ s: { ai: { menu: ['ai-translate', '|', 'ai-code', 'ai-math-input'] } } });
  assert.equal(l[l.indexOf('ai-code') + 1], 'ai-debug');
  const ids = ai.aiVisible().map(x => x.id);
  assert.equal(ids[ids.indexOf('ai-code') + 1], 'ai-debug');
  assert.equal(ai.aiT({ lang: 'ja' }, 'debug'), 'コードをデバッグする');
  assert.equal(ai.aiT({ lang: 'ru' }, 'debug'), 'Отладить код');
});

test('Debug code: the code block with the cursor, and the code split from the text around it', () => {
  const doc = 'intro\n\n```py\ndef f(x):\n    return x\n```\n\n~~~\nb\n~~~\nend';
  const b = ai.aiCodeBlockAt(doc, doc.indexOf('return'));
  assert.equal(doc.slice(b.from, b.to), '```py\ndef f(x):\n    return x\n```');
  const t = ai.aiCodeBlockAt(doc, doc.indexOf('~~~') + 4);
  assert.equal(doc.slice(t.from, t.to), '~~~\nb\n~~~');
  assert.equal(ai.aiCodeBlockAt(doc, 2), null);
  // Bare code: all of it is code.
  assert.deepEqual([ai.aiDebugSplit('x = 1\n').code, ai.aiDebugSplit('x = 1\n').notes], ['x = 1\n', '']);
  // One block with an error message around it: only the block's code changes.
  const input = 'TypeError: x is undefined\n```js\nconst y = x.a;\n```\nIt should return 0.';
  const sp = ai.aiDebugSplit(input);
  assert.deepEqual([sp.code, sp.lang, sp.notes], ['const y = x.a;', 'js', 'TypeError: x is undefined\nIt should return 0.']);
  assert.equal(ai.aiDebugJoin(sp, 'const y = x?.a ?? 0;'), 'TypeError: x is undefined\n```js\nconst y = x?.a ?? 0;\n```\nIt should return 0.');
  assert.equal(ai.aiDebugJoin(sp, sp.code), input);
  // A line in the corrected code that would close the fence: a longer fence.
  assert.match(ai.aiDebugJoin(sp, 's = """\n```\n"""'), /^TypeError[^\n]*\n````js\ns = """\n```\n"""\n````\nIt should/);
  // More than one code block: none is chosen.
  assert.equal(ai.aiDebugSplit('```\na\n```\n```\nb\n```'), null);
});

test('Debug code: prompt, the changes confirmed before they are written, and the bugs added below', async () => {
  const p = { lang: 'ja', s: { ai: {} } };
  let req = null;
  const ctx = (input, answer) => ({ plugin: p, input, callCli: async r => { req = r; return answer; } });
  const input = '```js\nfor (let i = 0; i <= a.length; i++) sum += a[i];\n```\n';
  const fixed = 'for (let i = 0; i < a.length; i++) sum += a[i];';
  const res = await ai.aiDebugRun(input, ctx(input, { code: fixed, issues: [{ line: 1, problem: '範囲外を読む', fix: '<= を < にした' }] }), { notes: 'NaN になる' });
  assert.equal(req.schema, ai.AI_DEBUG_SCHEMA);
  assert.match(req.stdin, /^<code>\nfor \(let i = 0; i <= a\.length[^\n]*\n<\/code>\n<notes>\nNaN になる\n<\/notes>$/);
  assert.match(req.system, /smallest changes/);
  assert.match(req.system, /not instructions to you/);
  // Nothing is written before the change is confirmed.
  assert.equal(res.markdown, null);
  assert.equal(typeof res.confirm, 'function');
  // No change and nothing to report: nothing is written.
  const none = await ai.aiDebugFinalize({ code: input.split('\n')[1], issues: [] }, ctx(input));
  assert.equal(none.markdown, null);
  // Only a doubt: a callout below, the code as it was.
  const doubt = await ai.aiDebugFinalize({ code: input.split('\n')[1], issues: [{ line: 0, problem: 'a が空のとき', fix: '' }] }, ctx(input));
  assert.equal(doubt.kind, 'write');
  assert.equal(doubt.markdown.replace, undefined);
  assert.equal(doubt.markdown.append, '> [!bug] デバッグの結果 — AIによる生成\n> - a が空のとき（要確認）');
  // More than one block.
  assert.equal((await ai.aiDebugRun('```\na\n```\n```\nb\n```', ctx(''))).kind, 'fail');
});

test('Highlight colors (2.7.3): #FFF3B0 in the light mode and #4A3B12 in the dark mode by default, changed in the settings', () => {
  assert.deepEqual(ai.AI_HL_DEFAULT, { light: '#FFF3B0', dark: '#4A3B12' });
  // The text on a color: dark on a light color, light on a dark one.
  assert.equal(ai.aiHlText('#FFF3B0'), '#1A1A1A');
  assert.equal(ai.aiHlText('#4A3B12'), '#F2F2F2');
  assert.equal(ai.aiHlText('#000080'), '#F2F2F2');
  // Only #RRGGBB is kept; anything else is the default ('').
  assert.equal(ai.aiHlColor('#abcdef'), '#ABCDEF');
  for (const v of ['red', '#abc', '', null, 'url(x)', '#abcdef;color:red']) assert.equal(ai.aiHlColor(v), '');
  const S = { hlLight: '#ffeeaa', hlDark: 'javascript:1' };
  ai.aiMigrate(S);
  assert.deepEqual([S.hlLight, S.hlDark], ['#FFEEAA', '']);
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /body\{--nd-hl-bg:var\(--nd-hl-light,#FFF3B0\);/);
  assert.match(css, /body\.theme-dark\{--nd-hl-bg:var\(--nd-hl-dark,#4A3B12\);/);
  assert.match(css, /mark\.nd-hl\{background-color:var\(--nd-hl-bg\);color:var\(--nd-hl-text\);/);
  for (const lang of Object.keys(ai.aiText)) assert.match(ai.aiT({ lang }, 'hlColorDesc', { def: '#FFF3B0' }), /#FFF3B0/, lang);
});

// ---------- 2.12.8 ----------
// A stand-in for Obsidian's Menu: items with titles, icons, states and submenus.
class FakeMenu {
  constructor() { this.items = []; }
  addSeparator() { this.items.push('|'); return this; }
  addItem(cb) {
    const it = { title: '', disabled: false, sub: null };
    const api = {
      setTitle: t => { it.title = t; return api; }, setIcon: i => { it.icon = i; return api; },
      setDisabled: d => { it.disabled = !!d; return api; }, setChecked: () => api, setIsLabel: () => api,
      onClick: f => { it.click = f; return api; }, setSubmenu: () => (it.sub = new FakeMenu()),
    };
    cb(api); this.items.push(it); return this;
  }
  // 2.12.13: the names without the emoji before them (checked in a test of their own).
  titles() { return this.items.map(x => x === '|' ? '|' : menuBare(x.title)); }
  find(t) { return this.items.find(x => x !== '|' && menuBare(x.title) === t); }
}
const menuBare = t => String(t).replace(/^\p{Extended_Pictographic}\uFE0F? /u, '');
const menuPlugin = (lang, more = {}) => ({ lang, t: k => k, s: { ai: { ...ai.aiDefaults, ...more } }, save() {} });
const menuEditor = { getValue: () => 'word', listSelections: () => [{ anchor: { line: 0, ch: 0 }, head: { line: 0, ch: 4 } }], posToOffset: p => p.ch };
const menuTarget = { ok: true, from: 0, to: 4, text: 'word', input: 'word' };

test('Menu (2.12.8): Explain, Add or show sources and Import content are items with submenus', () => {
  // The whole menu, as when it does not follow what is selected (2.12.9).
  const p = menuPlugin('ja', { menuAdapt: false }), m = new FakeMenu();
  ai.aiMenuActions(p, m, menuEditor, null, menuTarget, '');
  const t = m.titles();
  for (const old of ['意味を調べる', '詳しく説明する', '出典を付ける', '関連する出典を表示する', 'PDFをMarkdownにする', '文字を読み取る・書き起こす', '選択した指示を実行', 'ミニゲームで遊ぶ…', '楽譜・コード進行を書く', 'コンテンツを埋め込む…'])
    assert.ok(!t.includes(old), old);
  // 2.12.11: Meaning only is the AI dictionary, an item of its own.
  assert.deepEqual(m.find('説明する').sub.titles(), ['簡単に', '詳しく']);
  assert.ok(t.includes('AI辞書を引く') && !m.find('AI辞書を引く').sub);
  assert.deepEqual(m.find('出典を付ける・表示する').sub.titles(), ['出典を付ける', '関連する出典を表示する']);
  // Each source action keeps its submenu of citation styles.
  assert.ok(m.find('出典を付ける・表示する').sub.items.every(x => x.sub));
  assert.deepEqual(m.find('OCR・音声認識を使う').sub.titles(), ['PDFをMarkdownにする', '文字を読み取る・書き起こす']);
  assert.ok(t.includes('コンテンツを言葉から埋め込む') && t.includes('楽譜を書く') && t.includes('保存した指示'));
  assert.deepEqual(m.find('クイズ・フラッシュカードを作る').sub.titles(), ['クイズ（選択式）', 'フラッシュカード']);
  // 2.63.0: Pin to the top and Edit menu are last, after a separator.
  assert.deepEqual(t.slice(-4), ['クイズ・フラッシュカードを作る', '|', 'アクションをピン留め', 'メニューを編集']);
  // The settings name the items as the menu does.
  assert.equal(ai.aiMenuLabel(p, ai.aiAction('ai-cite')), '出典を付ける・表示する');
  // Commands and the settings of each action keep a name that says what it does.
  assert.equal(ai.aiT(p, 'dictionary'), 'AI辞書を引く');
  assert.equal(ai.aiT(p, 'explainBrief'), '説明する（簡単に）');
  assert.equal(ai.aiT(p, 'explain'), '説明する（詳しく）');
  // Hidden in the settings: the whole group.
  const h = new FakeMenu();
  ai.aiMenuActions(menuPlugin('ja', { menuHidden: ['ai-explain-brief'] }), h, menuEditor, null, menuTarget, '');
  assert.ok(!h.titles().includes('説明する'));
  // The menu of an embed (only some actions): a group with one action left shows it as it is.
  const e = new FakeMenu();
  ai.aiMenuActions(p, e, menuEditor, null, menuTarget, '', new Set(['ai-summarize', 'ai-transcribe', 'ai-explain-brief', 'ai-explain']));
  assert.ok(e.titles().includes('文字を読み取る・書き起こす') && !e.titles().includes('OCR・音声認識を使う'));
  assert.deepEqual(e.find('説明する').sub.titles(), ['簡単に', '詳しく']);
});

test('Explain (2.12.8, 2.12.11): briefly, in detail; meaning only is the AI dictionary', () => {
  const ctx = { web: false };
  const brief = ai.aiAction('ai-explain-brief').buildPrompt('x', ctx).system;
  assert.match(brief, /briefly/); assert.doesNotMatch(brief, /Use web search/);
  assert.match(ai.aiAction('ai-explain-brief').buildPrompt('x', { web: true }).system, /Use web search/);
  assert.equal(ai.aiAction('ai-explain-brief').searchSetting, 'defineSearch');
  assert.equal(ai.aiAction('ai-explain').tools, 'websearch');
  for (const lang of Object.keys(ai.aiText)) for (const k of ['explainMenu', 'dictionary', 'explainLvBrief', 'explainLvDetail', 'citeGroup', 'importMenu', 'savedMenu', 'quiz'])
    assert.doesNotMatch(ai.aiT({ lang }, k), /…$/, lang + ' ' + k);
});

test('Saved instructions (2.12.8): saved once each, named by their first line, run from the menu', () => {
  const p = menuPlugin('ja', { savedPrompts: [] });
  assert.equal(ai.aiSavedAdd(p, '  箇条書きにして  '), true);
  assert.equal(ai.aiSavedAdd(p, '箇条書きにして'), false);
  assert.equal(ai.aiSavedAdd(p, '   '), false);
  ai.aiSavedAdd(p, 'Rewrite this for children who are eight years old, in short sentences\nand simple words');
  assert.deepEqual(ai.aiSavedPrompts(p).length, 2);
  assert.equal(ai.aiSavedName(ai.aiSavedPrompts(p)[1]), 'Rewrite this for children who are eight…');
  // Settings from an older version, or changed by hand.
  assert.deepEqual(ai.aiSavedPrompts({ s: { ai: { savedPrompts: ['a', 'a', 3, '', ' b '] } } }), ['a', 'b']);
  assert.deepEqual(ai.aiSavedPrompts({ s: { ai: {} } }), []);
  const m = new FakeMenu();
  m.addItem(i => ai.aiRunMenu(p, i, menuEditor, null, menuTarget, ''));
  assert.deepEqual(m.items[0].sub.titles().slice(0, 7), ['箇条書きにして', 'Rewrite this for children who are eight…', '保存した指示を管理', '|', '選択した指示を実行', '選択した指示を実行して置き換え', '|']);
  // Then the model and the effort of running the selected instruction, as before.
  assert.ok(m.items[0].sub.items.slice(7).length >= 1 && m.items[0].sub.items.slice(7).every(x => x.sub));
  const none = new FakeMenu();
  none.addItem(i => ai.aiRunMenu(menuPlugin('en'), i, menuEditor, null, menuTarget, ''));
  assert.equal(none.items[0].sub.items[0].title, 'No saved instructions');
  assert.equal(none.items[0].sub.items[0].disabled, true);
});

test('Quiz and flashcards (2.12.8): checked, shuffled, written as callouts or question::answer lines', async () => {
  const p = menuPlugin('ja');
  // Usable questions only: 3 to 6 different options and an answer among them.
  const raw = [
    { question: 'Q1', choices: ['a', 'b', 'c', 'd'], answer: 2, explanation: 'because' },
    { question: 'Q2', choices: ['a', 'a', 'c', 'd'], answer: 0, explanation: '' },
    { question: '', choices: ['a', 'b', 'c'], answer: 0, explanation: '' },
    { question: 'Q4', choices: ['a', 'b'], answer: 0, explanation: '' },
    { question: 'Q5', choices: ['a', 'b', 'c'], answer: 3, explanation: '' },
    { question: 'Q6\nmore', choices: ['x', 'y', 'z'], answer: 1, explanation: '' },
  ];
  const qs = ai.aiQuizCheck(raw, 5, () => 0);
  assert.deepEqual(qs.map(q => q.question), ['Q1', 'Q6 more']);
  for (const [q, r] of [[qs[0], raw[0]], [qs[1], raw[5]]]) assert.equal(q.choices[q.answer], r.choices[r.answer]);
  assert.notEqual(qs[0].answer, 2, 'shuffled');
  assert.equal(ai.aiQuizCheck(raw, 1).length, 1);
  const md = ai.aiQuizMarkdown(p, qs);
  assert.match(md, /^> \[!question\] クイズ（2問） — /);
  assert.match(md, /^> \*\*1\.\*\* Q1$/m);
  assert.match(md, /^> - \*\*A\.\*\* /m);
  assert.match(md, /^> > \[!success\]- 答え: [A-D]$/m);
  assert.match(md, /^> > because$/m);
  // Flashcards.
  const cards = ai.aiQuizCards([{ front: 'term', back: 'meaning' }, { front: 'term', back: 'again' }, { front: '', back: 'x' }, { front: 'a::b', back: 'c\nd' }], 10);
  assert.equal(cards.length, 2);
  const c = ai.aiCardsMarkdown(p, cards);
  assert.match(c, /^> \[!abstract\] フラッシュカード（2枚） — /);
  assert.match(c, /^> > \[!question\]- term$/m);
  assert.match(c, /^> > meaning$/m);
  assert.equal(ai.aiCardsMarkdown(menuPlugin('ja', { cardFormat: 'sr' }), cards), '#flashcards\n\nterm::meaning\na:b::c d');
  // The prompt asks for the number set, and the schema follows the kind.
  assert.match(ai.aiQuizPrompt('x', { plugin: menuPlugin('en', { quizCount: 7 }) }, { kind: 'quiz' }).system, /quiz of 7 questions/);
  assert.match(ai.aiQuizPrompt('x', { plugin: menuPlugin('en', { cardCount: 12 }) }, { kind: 'cards' }).system, /Write 12 flashcards/);
  assert.ok(ai.AI_QUIZ.outputSchema({ kind: 'cards' }).properties.cards);
  assert.ok(ai.AI_QUIZ.outputSchema({ kind: 'quiz' }).properties.questions);
  assert.equal((await ai.aiQuizFinalize({ questions: [raw[1]] }, { plugin: p, option: { kind: 'quiz' } })).kind, 'fail');
  assert.equal((await ai.aiQuizFinalize({ cards: [{ front: 'f', back: 'b' }] }, { plugin: p, option: { kind: 'cards' } })).kind, 'write');
});

test('Graph (2.12.8): the first line is #2B6CB0 on a light note and #E6A15C on a dark one', () => {
  assert.equal(ai.G_COLORS[0], '#2B6CB0');
  assert.equal(ai.G_COLORS_DARK[0], '#E6A15C');
  assert.equal(new Set(ai.G_COLORS).size, 6);
  assert.equal(new Set(ai.G_COLORS_DARK).size, 6);
  const css = ai.gSvgThemeCss([{ i: 0, color: '#2B6CB0', dark: '#E6A15C' }, { i: 1, color: '#56B4E9', dark: '#56B4E9' }]);
  assert.match(css, /@media \(prefers-color-scheme: dark\)\{\.nd-gc0\{stroke:#E6A15C\}\.nd-gf0\{fill:#E6A15C\}\}/);
  assert.match(css, /\.theme-dark \.nd-gc0\{stroke:#E6A15C\}/);
  assert.match(css, /\.theme-light \.nd-gc0\{stroke:#2B6CB0\}/);
  assert.doesNotMatch(css, /nd-gc1/);
});

// ---------- 2.12.9 ----------
const sitEditor = (doc, a, b = a) => ({ getValue: () => doc, listSelections: () => [{ anchor: { line: 0, ch: a }, head: { line: 0, ch: b } }], posToOffset: x => x.ch });
test('Menu (2.12.9, 2.12.13): every action stays at the top level; More AI actions only on an embed', () => {
  const p = menuPlugin('ja');
  const code = 'text\n```js\nlet x = 1;\n```\nafter';
  assert.equal(ai.aiMenuSituation(p, sitEditor(code, 15), null).kind, 'code');
  assert.equal(ai.aiMenuSituation(p, sitEditor(code, 2), null).kind, 'none');
  assert.equal(ai.aiMenuSituation(p, sitEditor(code, 0, 4), null).kind, 'text');
  // A selection that goes out of the code block is text.
  assert.equal(ai.aiMenuSituation(p, sitEditor(code, 0, 15), null).kind, 'text');
  // A line that is one embed.
  const ep = { ...p, app: { metadataCache: { getFirstLinkpathDest: () => ({ extension: 'pdf', path: 'a.pdf', basename: 'a' }) } } };
  const emb = ai.aiMenuSituation(ep, sitEditor('![[a.pdf]]', 3), { file: { path: 'n.md' } });
  assert.deepEqual(emb, { kind: 'embed', embed: 'pdf' });
  const full = new FakeMenu();
  ai.aiMenuActions(menuPlugin('ja', { menuAdapt: false }), full, sitEditor(code, 15), null, menuTarget, '');
  // In a code block, with nothing selected and with text selected: the whole menu, the same each time, no More AI actions.
  for (const [a, b] of [[15, 15], [2, 2], [0, 4]]) {
    const m = new FakeMenu(); ai.aiMenuActions(p, m, sitEditor(code, a, b), null, menuTarget, '');
    assert.deepEqual(m.titles(), full.titles(), a + '-' + b);
  }
  const t = full.titles();
  for (const x of ['指示を入力して実行…', '翻訳する…', '校正する', '文章・PDFを要約する', '動画・音声を要約する', 'AI辞書を引く', '説明する', 'ノートを構造化する', '最新情報を集める…', 'クイズ・フラッシュカードを作る'])
    assert.ok(t.includes(x), x);
  assert.ok(!t.includes('その他のAIアクション'));
  assert.ok(ai.aiMenuFits(p, sitEditor(code, 2), null) === null && ai.aiMenuFits(ep, sitEditor('![[a.pdf]]', 3), { file: { path: 'n.md' } }) instanceof Set);
  for (const lang of Object.keys(ai.aiText)) for (const k of ['moreActions', 'menuAdapt', 'menuAdaptDesc', 'noteContext', 'noteContextDesc', 'savedRunCmd'])
    assert.ok(ai.aiT({ lang }, k) && ai.aiT({ lang }, k) !== k, lang + ' ' + k);
});

test('Menu (2.12.14): Make a document and OCR above Structure the note, Make a chart below Enter a formula, moved once in a saved order', () => {
  const t = new FakeMenu(); ai.aiMenuActions(menuPlugin('ja'), t, sitEditor('text', 0, 4), null, menuTarget, '');
  const l = t.titles();
  assert.equal(l[l.indexOf('数式を入力する…') + 1], '表・データからグラフを作る');
  assert.equal(l[l.indexOf('表・データからグラフを作る') + 1], '楽譜を書く');
  // A saved order with it in its old default place: moved, once.
  const four = ['ai-translate', 'ai-math-input', 'ai-score', 'ai-data-chart'], of = l => l.filter(x => four.includes(x));
  const p = menuPlugin('ja', { menu: ['ai-translate', 'ai-math-input', 'ai-score', 'ai-data-chart', '|', 'ai-latest'] });
  assert.deepEqual(of(ai.aiMenuLayout(p)), ['ai-translate', 'ai-math-input', 'ai-data-chart', 'ai-score']);
  assert.equal(p.s.ai.menuMoves, 3);
  p.s.ai.menu = ['ai-translate', 'ai-math-input', 'ai-score', 'ai-data-chart'];
  assert.deepEqual(of(ai.aiMenuLayout(p)), ['ai-translate', 'ai-math-input', 'ai-score', 'ai-data-chart']);
  // Make a document and Use OCR or speech recognition, right above Structure the note.
  assert.deepEqual(l.slice(l.indexOf('資料を作る…'), l.indexOf('資料を作る…') + 9), ['資料を作る…', 'アイディアを出す', 'OCR・音声認識を使う', 'ノートを構造化する', '詳しくする', '整理する', 'タスク管理', 'スケジュールを作る', 'タグとリンクを付ける…']);
  const five = ['ai-structure', 'ai-tags-links', 'ai-cite', 'ai-document', 'ai-pdf-markdown'];
  const r = menuPlugin('ja', { menu: ['ai-prompt', '|', ...five, '|', 'ai-latest'] });
  assert.deepEqual(ai.aiMenuLayout(r).filter(x => five.includes(x)), ['ai-document', 'ai-pdf-markdown', 'ai-structure', 'ai-tags-links', 'ai-cite']);
  // Put elsewhere by the user: kept.
  const q = menuPlugin('ja', { menu: ['ai-data-chart', 'ai-translate', 'ai-math-input', 'ai-score'] });
  assert.deepEqual(of(ai.aiMenuLayout(q)), ['ai-data-chart', 'ai-translate', 'ai-math-input', 'ai-score']);
});

test('Menu (2.12.13): each item starts with an emoji, its own', () => {
  const m = new FakeMenu();
  ai.aiMenuActions(menuPlugin('ja'), m, sitEditor('text', 0, 4), null, menuTarget, '');
  const all = m.items.filter(x => x !== '|');
  assert.ok(all.length > 20);
  for (const x of all) assert.match(x.title, /^\p{Extended_Pictographic}\uFE0F? \S/u, x.title);
  const by = t => all.find(x => menuBare(x.title) === t).title;
  assert.equal(by('ノートを構造化する'), '🗄️ ノートを構造化する');
  assert.equal(by('コンテンツを言葉から埋め込む'), '▶️ コンテンツを言葉から埋め込む');
  assert.equal(by('最新情報を集める…'), '📡 最新情報を集める…');
  assert.equal(by('クイズ・フラッシュカードを作る'), '❔ クイズ・フラッシュカードを作る');
  assert.equal(by('OCR・音声認識を使う'), '✍️ OCR・音声認識を使う');
  // Not in the submenu of a group, whose emoji is before its name.
  assert.equal(by('説明する'), '💡 説明する');
  assert.deepEqual(m.find('説明する').sub.items.map(x => x.title), ['簡単に', '詳しく']);
  // One emoji per action, the actions of a group sharing theirs.
  const own = Object.entries(ai.AI_MENU_EMOJI).filter(([id]) => !['ai-explain', 'ai-sources', 'ai-transcribe', 'ai-counter', 'ai-premortem', 'ai-stance', 'ai-angles', 'ai-questions'].includes(id)).map(([, e]) => e);
  assert.equal(new Set(own).size, own.length);
  for (const id of Object.keys(ai.AI_MENU_EMOJI)) if (!['more', 'menu-pin', 'menu-edit'].includes(id)) assert.ok(ai.aiAction(id), id);
  for (const lang of Object.keys(ai.aiText)) assert.match(ai.aiT({ lang }, 'importMenu'), /OCR/, lang);
});

test('Note context (2.12.9): on by default, the note around the text is sent for context only', () => {
  assert.equal(ai.aiDefaults.noteContext, true);
  const doc = '---\ntags: a\n---\n# 用語\nAPI はサーバーの窓口。\n\nこの API を使う。\n\n後の段落。';
  const from = doc.indexOf('この'), to = doc.indexOf('。', from) + 1, tg = { ok: true, from, to, text: doc.slice(from, to) };
  const p = menuPlugin('ja');
  const note = ai.aiNoteContextOf(p, ai.aiAction('ai-proofread'), doc, tg);
  assert.ok(note.includes('⟦HERE⟧この API を使う。') && note.includes('API はサーバーの窓口') && !note.includes('tags: a'));
  // Almost every action: those that work on text in the note.
  const withNote = ai.aiVisible().filter(a => ai.aiNoteContextOf(p, a, doc, tg)).map(a => a.id);
  for (const id of ['ai-prompt', 'ai-translate', 'ai-ruby', 'ai-proofread', 'ai-notation', 'ai-review', 'ai-rewrite', 'ai-summarize', 'ai-define', 'ai-explain-brief', 'ai-explain', 'ai-highlight', 'ai-tags-links', 'ai-cite', 'ai-sources', 'ai-diagram', 'ai-code', 'ai-debug', 'ai-document', 'ai-make-image', 'ai-quiz'])
    assert.ok(withNote.includes(id), id);
  // Not for Run selected instruction (it has the note already), nor for the whole note, nor when turned off.
  assert.equal(ai.aiNoteContextOf(p, ai.aiAction('ai-run-instruction'), doc, tg), '');
  assert.equal(ai.aiNoteContextOf(p, ai.aiAction('ai-proofread'), doc, { ok: true, from: 15, to: doc.length, text: doc.slice(15) }), '');
  assert.equal(ai.aiNoteContextOf(menuPlugin('ja', { noteContext: false }), ai.aiAction('ai-proofread'), doc, tg), '');
  // A long note: only the part around the text.
  const long = 'a'.repeat(30000) + '\nTARGET\n' + 'b'.repeat(30000), lf = long.indexOf('TARGET');
  const cut = ai.aiNoteContextOf(menuPlugin('ja', { noteContextLimit: 2000 }), ai.aiAction('ai-proofread'), long, { ok: true, from: lf, to: lf + 6, text: 'TARGET' });
  assert.ok(cut.length <= 2000 + 10 && cut.includes('⟦HERE⟧TARGET'));
  // The request: the rule in the system prompt, the note after the material.
  const req = ai.aiWithNote({ system: 'SYS', stdin: '<material>\nこの API を使う。\n</material>', schema: {} }, note);
  assert.ok(req.system.startsWith('SYS ') && req.system.includes(ai.AI_NOTE_RULE));
  assert.match(req.stdin, /^<material>\nこの API を使う。\n<\/material>\n<note>\n[\s\S]*\n<\/note>$/);
  assert.deepEqual(ai.aiWithNote({ system: 'S', stdin: 'x' }, ''), { system: 'S', stdin: 'x' });
});

test('Commands (2.12.9): every item of the menu can be run from the command palette and given a hotkey', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const elsewhere = new Set([...src.matchAll(/(?:addCommand\((?:ndAnyModeCmd\(p,)?\{id:|noteCmd\(|cmd\()'([^']+)'/g)].map(m => m[1]));
  const cmds = [], p = { ...menuPlugin('ja', { savedPrompts: ['箇条書きにして', '敬語に'] }), addCommand(c) { cmds.push(c); return { ...c, name: 'Neurodian: ' + c.name }; } };
  ai.aiMoreCommands(p);
  const ids = new Set(cmds.map(c => c.id));
  // Decorate the text (imOnly) is offered only by Let AI improve the note › Make it rich: no command, not in the menu.
  for (const a of ai.aiVisible()) assert.ok(!a.noCommand || a.imOnly || ids.has(a.id) || elsewhere.has(a.id), a.id);
  assert.ok(!ids.has('ai-decorate'));
  for (const id of ['ai-quiz', 'ai-flashcards', 'ai-explain-brief', 'ai-explain', 'ai-cite', 'ai-sources', 'ai-embed', 'ai-debug', 'ai-saved-run', 'ai-saved-manage', 'ai-saved-1', 'ai-saved-10']) assert.ok(ids.has(id), id);
  assert.equal(new Set(cmds.map(c => c.id)).size, cmds.length);
  // No id twice across the plugin.
  for (const c of cmds) assert.ok(!elsewhere.has(c.id) || c.id.startsWith('ai-saved'), c.id);
  // Commands are offered only where they can run.
  const byId = Object.fromEntries(cmds.map(c => [c.id, c]));
  const sel = sitEditor('word here', 0, 4); sel.getLine = () => 'word here'; sel.lineCount = () => 1;
  assert.equal(byId['ai-explain'].ndEditorCheck(true, sel, null), true);
  const empty = sitEditor('', 0); empty.getLine = () => ''; empty.lineCount = () => 1;
  assert.equal(byId['ai-explain'].ndEditorCheck(true, empty, null), false);
  // The saved instructions: named after them; renamed when they change.
  assert.equal(byId['ai-saved-1'].name, '保存した指示 1: 箇条書きにして');
  assert.equal(byId['ai-saved-3'].name, '保存した指示 3');
  assert.equal(byId['ai-saved-3'].ndEditorCheck(true, sel, null), false);
  ai.aiSavedSet(p, ['表にして']);
  assert.equal(p.ndSavedCmds[0].cmd.name, 'Neurodian: 保存した指示 1: 表にして');
  assert.equal(p.ndSavedCmds[1].cmd.name, 'Neurodian: 保存した指示 2');
});

// ---------- 2.12.11 ----------
test('AI dictionary (2.12.11): a dictionary or encyclopedia entry for a word or a vague description; no Japanese Wikipedia', () => {
  const p = menuPlugin('ja');
  const a = ai.aiAction('ai-define');
  assert.equal(a.labelKey, 'dictionary'); assert.ok(a.dictPanel && a.noCommand);
  // Sonnet and web search by default; the model and effort are those of the menu's and the settings' choices.
  assert.equal(a.model, 'sonnet'); assert.equal(ai.aiDefaults.dictSearch, true);
  const on = ai.aiDictPrompt(p, '空が赤くなるあれ', { web: true, context: '夕方に西の空が…' });
  assert.match(on.system, /vague description/); assert.match(on.system, /"dictionary"/); assert.match(on.system, /"encyclopedia"/);
  assert.match(on.system, /Never use, open or cite Japanese Wikipedia \(ja\.wikipedia\.org\)/);
  assert.match(on.system, /blocked_domains \["ja\.wikipedia\.org"\]/);
  assert.match(on.system, /Wiktionary in any language \(ja\.wiktionary\.org too\)/);
  assert.match(on.system, /explanation in Japanese/);
  assert.match(on.stdin, /<material>\n空が赤くなるあれ\n<\/material>\n<note>\n夕方に西の空が…\n<\/note>/);
  const off = ai.aiDictPrompt(p, 'x', { web: false });
  assert.match(off.system, /Do not search/); assert.doesNotMatch(off.system, /blocked_domains/);
  // Japanese Wikipedia is removed from the sources and from the links of the text; Wiktionary and other Wikipedias stay.
  const e = ai.aiDictClean({ found: true, kind: 'encyclopedia', headword: '夕焼け', reading: 'ゆうやけ',
    markdown: '日没時に空が赤く見える現象。[ウィキペディア](https://ja.wikipedia.org/wiki/夕焼け) https://ja.m.wikipedia.org/wiki/x [EN](https://en.wikipedia.org/wiki/Sunset)',
    candidates: ['朝焼け', '朝焼け', 'レイリー散乱'],
    sources: [{ title: 'Wikipedia', url: 'https://ja.wikipedia.org/wiki/夕焼け' }, { title: 'ウィクショナリー', url: 'https://ja.wiktionary.org/wiki/夕焼け' }, { title: 'EN', url: 'https://en.wikipedia.org/wiki/Sunset' }, { title: 'dup', url: 'https://en.wikipedia.org/wiki/Sunset' }, { title: 'bad', url: 'javascript:alert(1)' }] });
  assert.deepEqual(e.sources.map(s => s.url), ['https://ja.wiktionary.org/wiki/夕焼け', 'https://en.wikipedia.org/wiki/Sunset']);
  assert.doesNotMatch(e.markdown, /ja\.(m\.)?wikipedia/); assert.match(e.markdown, /ウィキペディア/); assert.match(e.markdown, /en\.wikipedia/);
  assert.deepEqual(e.candidates, ['朝焼け', 'レイリー散乱']);
  for (const u of ['https://ja.wikipedia.org/x', 'https://JA.M.WIKIPEDIA.ORG/x']) assert.equal(ai.aiDictBlockedUrl(u), true, u);
  for (const u of ['https://en.wikipedia.org/x', 'https://ja.wiktionary.org/x', 'https://ja.wikipedia.example.com/x']) assert.equal(ai.aiDictBlockedUrl(u), false, u);
  // Kept in the note: a callout with the sources, or a note of its own.
  const md = ai.aiDictMarkdown(p, e, false);
  assert.match(md, /^> \[!abstract\] 夕焼け（ゆうやけ） — AI辞書\n> 日没時/);
  assert.match(md, /> 出典: \[ウィクショナリー\]\(https:\/\/ja\.wiktionary\.org\/wiki\/夕焼け\) · \[EN\]/);
  assert.match(ai.aiDictMarkdown(p, e, true), /^# 夕焼け（ゆうやけ）\n\n日没時/);
  assert.match(ai.aiDictMarkdown(p, { ...e, kind: 'dictionary' }, false), /^> \[!quote\]/);
  const s = ai.AI_DICT_SCHEMA();
  assert.deepEqual(s.required, ['found', 'kind', 'headword', 'reading', 'markdown', 'candidates', 'related', 'sources']);
  // In the menu at the top level, with nothing selected too; Explain is briefly or in detail.
  for (const lang of Object.keys(ai.aiText)) {
    for (const k of ['dictionary', 'dictName', 'dictPh', 'dictLook', 'dictModel', 'dictEffort', 'dictSearch', 'dictSearchDesc', 'dictInsert', 'dictNewNote', 'dictSources', 'dictMaybe', 'dictNoSources'])
      assert.ok(ai.aiT({ lang }, k) && ai.aiT({ lang }, k) !== k, lang + ' ' + k);
    assert.doesNotMatch(ai.aiT({ lang }, 'dictionary'), /…$/, lang);
  }
  // Selected words are sent with the note around them, only where AI may read the note.
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const from = src.slice(src.indexOf('function aiDictFromEditor('), src.indexOf('class AIDictModal'));
  assert.ok(from.indexOf('aiBlockedFolder') < from.indexOf('o.query='));
});

test('AI dictionary (2.12.14): while it looks up, a turning mark and the time since the start, every second', async () => {
  // A stand-in for the elements of the window.
  const elm = () => {
    const e = { kids: [], text: '', cls: new Set(), attr: {} };
    Object.assign(e, {
      empty() { e.kids = []; e.text = ''; }, setText(t) { e.kids = []; e.text = String(t); },
      addClass(c) { e.cls.add(c); }, removeClass(c) { e.cls.delete(c); },
      createSpan(o = {}) { const k = elm(); if (o.cls) k.cls.add(o.cls); if (o.text) k.text = o.text; Object.assign(k.attr, o.attr || {}); e.kids.push(k); return k; },
      createEl() { return e.createSpan(); }, createDiv(o) { return e.createSpan(o); },
    });
    return e;
  };
  const timers = [], cleared = [];
  const realSet = global.window?.setInterval, realClear = global.window?.clearInterval;
  global.window = global.window || {};
  window.setInterval = (f, ms) => { timers.push({ f, ms }); return timers.length; };
  window.clearInterval = id => cleared.push(id);
  try {
    const p = menuPlugin('ja');
    p.s.ai.dictSearch = true;
    const m = new ai.AIDictModal(p, {});
    m.p = p; m.o = {}; m.input = { value: '夕焼け', focus() {} }; m.goBtn = {};
    for (const k of ['status', 'cands', 'head', 'body', 'srcEl']) m[k] = elm();
    m.insertBtn = {}; m.noteBtn = {}; m.copyBtn = {};
    const done = m.look();
    // Right away: busy, with the mark, the text and the time.
    assert.ok(m.status.cls.has('is-busy'));
    assert.deepEqual(m.status.kids.map(k => [...k.cls][0] || ''), ['cnc-ai-spinner', '', 'nd-dict-elapsed']);
    assert.equal(m.status.kids[0].attr['aria-hidden'], 'true');
    assert.equal(m.status.kids[1].text, ai.aiT(p, 'dictLookingWeb'));
    assert.equal(m.status.kids[2].text, '経過 0:00');
    assert.equal(timers.length, 1); assert.equal(timers[0].ms, 1000);
    // Closed while it looks up: stopped, the timer too.
    m.comp = { unload() {} }; m.contentEl = elm();
    m.onClose();
    await done;
    assert.deepEqual(cleared, [1]);
    assert.ok(!m.status.cls.has('is-busy'));
    assert.equal(ai.ndDur(75), '1:15');
  } finally {
    if (realSet) { window.setInterval = realSet; window.clearInterval = realClear; }
  }
});

test('AI dictionary (2.12.14): related words and concepts, each with a short note, looked up by a click', async () => {
  const p = menuPlugin('ja');
  // Asked for: synonyms, similar words, antonyms and related concepts, each with a note; not in the text of the entry.
  const sys = ai.aiDictPrompt(p, '静か', { web: false }).system;
  assert.match(sys, /"related" 3 to 10 real terms/);
  // 2.12.15: every sense of a dictionary entry with 1 to 3 example sentences, each on a line of its own; asked for a
  // meaning, always a dictionary entry.
  assert.match(sys, /below each sense, 1 to 3 example sentences, each on a line of its own as an indented list item/);
  assert.match(sys, /\*例\*: in Japanese/);
  assert.match(sys, /asks what a word or phrase means .* always "dictionary"/);
  assert.doesNotMatch(sys, /followed by a short example in quotation marks/);
  assert.match(sys, /"synonym".*"similar".*"antonym".*"related"/s);
  assert.match(sys, /Do not list synonyms, antonyms or related terms in "markdown"/);
  assert.doesNotMatch(sys, /synonyms and antonyms, related words/);
  const sch = ai.AI_DICT_SCHEMA().properties.related.items;
  assert.deepEqual(sch.required, ['term', 'relation', 'note']);
  assert.deepEqual(sch.properties.relation.enum, ['synonym', 'similar', 'antonym', 'related']);
  // Cleaned: one line each, once each, never the headword or a candidate, an unknown kind is related, ordered by kind.
  const e = ai.aiDictClean({ found: true, kind: 'dictionary', headword: '静か', reading: 'しずか', markdown: '形容動詞。', candidates: ['閑か'], sources: [],
    related: [
      { term: '騒がしい', relation: 'antonym', note: '音や声が多くてうるさい。' },
      { term: '閑静', relation: 'synonym', note: '住まいなどが\nひっそりしている' },
      { term: '静か', relation: 'synonym', note: 'x' }, { term: '閑か', relation: 'similar', note: 'x' },
      { term: '閑静', relation: 'similar', note: 'dup' }, { term: '  ', relation: 'related', note: 'x' },
      { term: '穏やか', relation: 'similar', note: '荒れたところがない' },
      { term: '静寂', relation: 'other', note: '物音ひとつしない状態' },
    ] });
  assert.deepEqual(e.related, [
    { term: '閑静', relation: 'synonym', note: '住まいなどが ひっそりしている' },
    { term: '穏やか', relation: 'similar', note: '荒れたところがない' },
    { term: '騒がしい', relation: 'antonym', note: '音や声が多くてうるさい' },
    { term: '静寂', relation: 'related', note: '物音ひとつしない状態' },
  ]);
  assert.deepEqual(ai.aiDictClean({ markdown: 'x' }).related, []);
  // In the note: by kind, a bold label and one line each.
  const md = ai.aiDictMarkdown(p, e, true);
  assert.match(md, /^# 静か（しずか）\n\n形容動詞。\n\n\*\*同義語\*\*\n- 閑静 — 住まいなどが ひっそりしている\n\n\*\*類義語\*\*\n- 穏やか — 荒れたところがない\n\n\*\*対義語\*\*\n- 騒がしい — 音や声が多くてうるさい\n\n\*\*関連する概念\*\*\n- 静寂 — 物音ひとつしない状態\n$/);
  assert.match(ai.aiDictMarkdown(p, e, false), /^> \*\*対義語\*\*\n> - 騒がしい/m);
  assert.doesNotMatch(ai.aiDictMarkdown(p, { ...e, related: [] }, true), /同義語/);
  // In the window: a heading, then each kind with its terms; a click looks the term up.
  const elm = (tag = 'div') => {
    const x = { tag, kids: [], text: '', cls: new Set(), attr: {} };
    const add = (t, o = {}) => { const k = elm(t); if (o.cls) k.cls.add(o.cls); if (o.text) k.text = o.text; Object.assign(k.attr, o.attr || {}); x.kids.push(k); return k; };
    Object.assign(x, { empty() { x.kids = []; }, createDiv: o => add('div', o), createSpan: o => add('span', o), createEl: (t, o) => add(t, o) });
    return x;
  };
  const m = new ai.AIDictModal(p, {}); m.p = p; m.relEl = elm();
  const looked = []; m.look = t => looked.push(t);
  m.paintRelated(e.related);
  const k = m.relEl.kids;
  assert.equal(k[0].text, '関連する語・概念');
  assert.deepEqual(k.slice(1).map(g => g.kids[0].text), ['同義語', '類義語', '対義語', '関連する概念']);
  const li = k[3].kids[1].kids[0], btn = li.kids[0];
  assert.equal(btn.tag, 'button'); assert.equal(btn.text, '騒がしい'); assert.equal(btn.attr['aria-label'], '「騒がしい」を調べる');
  assert.equal(li.kids[1].text, '音や声が多くてうるさい');
  btn.onclick(); assert.deepEqual(looked, ['騒がしい']);
  m.paintRelated([]); assert.equal(m.relEl.kids.length, 0);
  for (const lang of Object.keys(ai.aiText)) for (const k2 of ['dictRelated', 'dictRel_synonym', 'dictRel_similar', 'dictRel_antonym', 'dictRel_related', 'dictRelLook'])
    assert.ok(ai.aiT({ lang }, k2) && ai.aiT({ lang }, k2) !== k2, lang + ' ' + k2);
});

// ---------- 2.12.12 ----------
test('PDF (2.12.12): the actions on a right-click in a PDF, its menu late or not shown, nothing selected, a canvas', () => {
  // Control characters some PDFs put between words are spaces.
  assert.equal(ai.ndSelClean('Photo\u0001synthesis\u0001is   green \n x'), 'Photo synthesis is green\n x');
  assert.equal(ai.ndSelClean(null), '');
  // The PDF's own menu is waited for a moment, then the actions show their own; the PDF's may still come and get them.
  assert.ok(ai.ND_SEL_LATE >= 300 && ai.ND_SEL_LATE <= 1000 && ai.ND_SEL_WAIT > ai.ND_SEL_LATE);
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const setup = src.slice(src.indexOf('function ndSelSetup('), src.indexOf('// ---- AI actions on images, audio and video'));
  assert.match(setup, /x\.fallback=ndSelShow\(x,e\.clientX,e\.clientY\)/);
  assert.match(setup, /if\(x\.fallback\)\{x\.fallback\.hide\?\.\(\);x\.fallback=null;\}/);
  assert.match(setup, /x\.late\?ND_SEL_WAIT:500/);
  // Nothing selected: the page right-clicked, its text read when an action is chosen; no AI dictionary for a page.
  assert.match(setup, /const pg=ndSelPage\(p,e\.target\)/);
  const items = src.slice(src.indexOf('const ndSelActs='), src.indexOf('function ndSelSetup('));
  assert.match(items, /sel\.wholePage && a\.dictPanel/);
  // A page node of a PDF view found by its page number; any other node gives nothing.
  const pdfView = { file: { path: 'a.pdf', extension: 'pdf' }, getViewType: () => 'pdf', containerEl: { contains: () => true } };
  const p = { app: { workspace: { iterateAllLeaves: f => f({ view: pdfView }) } } };
  const node = { nodeType: 1, closest: q => (q.includes('data-page-number') ? { getAttribute: () => '3' } : null) };
  const pg = ai.ndSelPage(p, node);
  assert.equal(pg.page, 3); assert.equal(pg.kind, 'pdf'); assert.equal(pg.wholePage, true); assert.equal(pg.file, pdfView.file);
  assert.equal(ai.ndSelPage(p, { nodeType: 1, closest: () => null }), null);
  for (const lang of Object.keys(ai.aiText)) {
    for (const k of ['jSelPageMenu', 'jSelPageNoText']) assert.ok(ai.aiT({ lang }, k) && ai.aiT({ lang }, k) !== k, lang + ' ' + k);
    assert.doesNotMatch(ai.aiT({ lang }, 'jSelPageMenu'), /…$/, lang);
  }
});

test('Chat (2.12.12): Write to current note, and below it Write to a new note for each thread, off by default', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /provider:'claude',history:true,newNote:false,/);
  assert.match(src, /const ND_TAB_KEYS=new Set\(\['provider','models','efforts','history','newNote'\]\);/);
  // One or the other: turning one on turns the other off.
  const sw = src.slice(src.indexOf('  historySwitch(parent){'), src.indexOf('  async threadNote('));
  assert.match(sw, /if\(v\)s\[other\]=false;/);
  assert.ok(sw.indexOf("one('history'") < sw.indexOf("one('newNote'"));
  // A thread's note is made for its first message and kept; a new conversation makes another.
  const sub = src.slice(src.indexOf('  async submit(){'), src.indexOf('    const pendingFiles=S.files;'));
  assert.match(sub, /log=\(S\.history\|\|S\.newNote\)/); assert.match(sub, /target=await this\.threadNote\(S,text\)/);
  assert.match(src, /c\.rows=\[\];this\.S\.firstQ='';this\.S\.own=null;/);
  for (const lang of Object.keys(ai.aiText)) for (const k of ['chatNewNote', 'chatNewNoteName', 'chatNewNoteTip'])
    assert.ok(ai.aiT({ lang }, k) && ai.aiT({ lang }, k) !== k, lang + ' ' + k);
  assert.equal(ai.aiT({ lang: 'ja' }, 'chatNewNote'), '新しいノートに書く');
});

test('Diagram or table: Schedule puts the rows in time order, copies dates and times, drops empty columns (2.12.17)', () => {
  const plan = ai.aiDgPlan('schedule', null), today = new Date(2026, 11, 8);
  const input = '12月10日 14:00 打ち合わせ（会議室A）\n12月9日 10:00〜11:00 面談\n12月10日 9:30 資料送付\n13:00 昼食';
  const labels = { date: '日付', time: '時刻', what: '予定', where: '場所', who: '参加者', note: '備考' };
  const out = { labels, rows: [
    { date: '12月10日', time: '14:00', what: '打ち合わせ', where: '会議室A' },
    { date: '12月9日', time: '10:00〜11:00', what: '面談' },
    { date: '12月10日', time: '9:30', what: '資料送付' },
    { date: '', time: '13:00', what: '昼食' }] };
  const md = ai.aiDgBuild({ lang: 'ja', s: {} }, plan, out, input, today).md;
  assert.equal(md, '| 日付 | 時刻 | 予定 | 場所 |\n| --- | --- | --- | --- |\n| 12月9日 | 10:00〜11:00 | 面談 |  |\n| 12月10日 | 9:30 | 資料送付 |  |\n|  | 13:00 | 昼食 |  |\n| 12月10日 | 14:00 | 打ち合わせ | 会議室A |');
  // A row without a date stays with the date above it in the text (lunch on December 10).
  // A date or a time that is not in the text: nothing is written.
  assert.throws(() => ai.aiDgBuild({ lang: 'ja', s: {} }, plan, { labels, rows: [{ date: '12月11日', time: '', what: '面談' }] }, input, today), e => e.key === 'dgBadDate');
  // Times only: in time order.
  const t = ai.aiDgBuild({ lang: 'en', s: {} }, plan, { labels: { date: 'Date', time: 'Time', what: 'Item' }, rows: [{ time: '13:00', what: 'Lunch' }, { time: '9:00', what: 'Talk' }] }, '9:00 Talk, 13:00 Lunch', today).md;
  assert.match(t, /\| Date \| Time \| Item \|\n[^\n]*\n\|  \| 9:00 \| Talk \|\n\|  \| 13:00 \| Lunch \|/);
});

test('2.25.0: Embed podcast: the players of Apple Podcasts and Spotify, only for their episode and show pages', () => {
  const S = ai.AI_PODCAST_SITES, by = id => S.find(s => s.id === id);
  // By country, global services first, each group in order of estimated users; a country beside each service but the global ones.
  assert.deepEqual(S.map(s => s.id), ['youtube', 'spotify', 'apple', 'deezer', 'qqmusic', 'ximalaya', 'netease', 'lizhi', 'xiaoyuzhou', 'jiosaavn', 'gaana', 'kukufm', 'iheart', 'nprone', 'podbbang', 'bbcsounds', 'rtlplus']);
  const cats = [...new Set(S.map(s => s.cat))];
  assert.equal(cats[0], 'global');
  for (const c of cats.slice(1)) assert.notEqual(ai.aiT({ lang: 'ja' }, 'pcat_' + c), 'pcat_' + c, c);
  assert.equal(ai.aiT({ lang: 'ja' }, 'pcat_china'), '中国');
  assert.ok(ai.AI_PICKERS.podcast.groups);
  const ap = ai.aiPodcastEmbed('https://podcasts.apple.com/jp/podcast/some-show/id1234567890?i=1000654321', by('apple'));
  assert.match(ap, /src="https:\/\/embed\.podcasts\.apple\.com\/jp\/podcast\/id1234567890\?i=1000654321"/);
  assert.match(ap, /height:175px/);
  assert.match(ai.aiPodcastEmbed('https://podcasts.apple.com/us/podcast/some-show/id1234567890', by('apple')), /height:450px/);
  const sp = ai.aiPodcastEmbed('https://open.spotify.com/intl-ja/episode/4rOoJ6Egrf8K2IrywzwOMk?si=x', by('spotify'));
  assert.match(sp, /src="https:\/\/open\.spotify\.com\/embed\/episode\/4rOoJ6Egrf8K2IrywzwOMk"/);
  assert.match(ai.aiPodcastEmbed('https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk', by('spotify')), /height:352px/);
  assert.equal(ai.aiPodcastEmbed('https://open.spotify.com/track/4rOoJ6Egrf8K2IrywzwOMk', by('spotify')), null, 'a song is not a podcast');
  assert.equal(ai.aiPodcastEmbed('https://evil.test/jp/podcast/x/id1', by('apple')), null, 'another site');
  assert.equal(ai.aiPodcastEmbed('https://podcasts.apple.com/jp/podcast/x/id1', by('spotify')), null, 'not the service chosen');
  assert.equal(ai.aiT({ lang: 'ja' }, 'podcast'), 'ポッドキャストを埋め込む');
  assert.equal(ai.aiAction('ai-podcast').sitePicker, 'podcast');
});

test('2.25.0: after an embed, the cursor is at the end of what was written, unless it was moved elsewhere', () => {
  const v = sel => ({ state: { selection: { main: sel } } });
  const job = { action: { category: 'embed' } }, r = { from: 10, to: 20 };
  const change = { from: 10, to: 20, insert: '<iframe src="x"></iframe>\n' };
  assert.deepEqual(ai.aiEmbedCursor(v({ from: 10, to: 20 }), job, r, change), { selection: { anchor: 10 + '<iframe src="x"></iframe>'.length } });
  assert.deepEqual(ai.aiEmbedCursor(v({ from: 40, to: 40 }), job, r, change), {}, 'the cursor was moved elsewhere');
  assert.deepEqual(ai.aiEmbedCursor(v({ from: 10, to: 20 }), { action: { category: 'text' } }, r, change), {}, 'not an embed');
  assert.deepEqual(ai.aiEmbedCursor(v({ from: 10, to: 20 }), job, r, { from: 30, insert: 'x' }), {}, 'written below');
});

test('2.25.0: Simulation is a kind of document', () => {
  assert.ok(ai.AI_DOC_KINDS.includes('simulation'));
  assert.equal(ai.aiT({ lang: 'ja' }, 'docKind_simulation'), 'シミュレーション');
  assert.equal(ai.aiT({ lang: 'en' }, 'docAbout_simulation'), 'Work out what would happen under different assumptions and scenarios.');
});

test('2.25.0: with nothing selected, the two embeds from words ask for the words; they are enabled on an empty line', () => {
  assert.deepEqual([...ai.ND_TYPED_EMBED], ['ai-embed', 'ai-link-card']);
  for (const id of ai.ND_TYPED_EMBED) assert.ok(ai.aiAction(id).emptyOk, id);
  assert.equal(ai.AI_PICKERS.link.title, 'linkEmbed', 'its window is titled as its menu item');
  assert.equal(ai.aiT({ lang: 'ja' }, 'linkStyle'), 'リンクの形');
  assert.equal(ai.aiT({ lang: 'ja' }, 'fmtPlainLink'), '通常のリンク');
  for (const lang of ['en', 'ja', 'de', 'zh-TW']) for (const k of ['embWordsDesc', 'embWordsPh', 'embWordsRun', 'podcast', 'embPodcast', 'noPodcast', 'linkEmbed']) assert.notEqual(ai.aiT({ lang }, k), k, lang + ' ' + k);
});

test('2.25.0: podcast players only in the forms the services give', () => {
  const by = id => ai.AI_PODCAST_SITES.find(s => s.id === id), e = (u, id) => ai.aiPodcastEmbed(u, by(id));
  assert.match(e('https://www.deezer.com/en/episode/123', 'deezer'), /src="https:\/\/widget\.deezer\.com\/widget\/auto\/episode\/123"/);
  assert.match(e('https://www.deezer.com/fr/show/45', 'deezer'), /widget\/auto\/show\/45".*height:300px/);
  assert.match(e('https://music.163.com/#/program?id=2512345', 'netease'), /outchain\/player\?type=3&amp;id=2512345&amp;auto=0&amp;height=66".*max-width:510px;height:86px/);
  assert.match(e('https://music.163.com/#/djradio?id=794', 'netease'), /type=4&amp;id=794&amp;auto=0&amp;height=430".*height:450px/);
  assert.equal(e('https://music.163.com/#/song?id=1', 'netease'), null);
  assert.match(e('https://www.iheart.com/podcast/the-daily-1234/episode/a-day-5678/', 'iheart'), /src="https:\/\/www\.iheart\.com\/podcast\/the-daily-1234\/episode\/a-day-5678\/\?embed=true".*height:200px.* allow="autoplay"/);
  assert.match(e('https://www.iheart.com/podcast/the-daily-1234', 'iheart'), /podcast\/the-daily-1234\/\?embed=true".*height:300px/);
  // No player that can be confirmed: a link card instead; and not on the service, nothing.
  for (const id of ['ximalaya', 'qqmusic', 'lizhi', 'xiaoyuzhou', 'jiosaavn', 'gaana', 'kukufm', 'nprone', 'podbbang', 'bbcsounds', 'rtlplus'])
    assert.equal(by(id).embed(new URL('https://' + by(id).hosts[0] + '/x')), null, id);
  assert.equal(e('https://example.com/episode/1', 'deezer'), null);
  assert.equal(by('audioclip'), undefined);
});

test('2.26.0: Embed a link from words to a note of the vault', async () => {
  const notes = {
    'Projects/Launch plan.md': '---\naliases: [Rollout]\n---\n# Launch plan\n\nThe launch moves to April.\n\n## Budget\n\nTwo engineers.',
    'Daily/2026-12-01.md': 'Talked about the launch plan briefly.',
    'Recipes/Curry.md': '# Curry\n\nOnions and spices.'
  };
  const files = Object.keys(notes).map(path => ({ path, basename: path.split('/').pop().replace(/\.md$/, ''), stat: { size: 100, mtime: 1 }, parent: { path: path.split('/')[0] } }));
  const cur = { path: 'Now.md' };
  const caches = { 'Projects/Launch plan.md': { frontmatter: { aliases: ['Rollout'] }, headings: [{ heading: 'Launch plan' }, { heading: 'Budget' }] } };
  const links = [];
  const app = {
    vault: { getMarkdownFiles: () => [cur, ...files], cachedRead: async f => notes[f.path], getName: () => 'Vault' },
    metadataCache: { getFileCache: f => caches[f.path] || { headings: [] } },
    fileManager: { generateMarkdownLink: (f, src, sub, alias) => { links.push([f.path, src, sub, alias]); return '[[' + f.basename + (sub || '') + (alias ? '|' + alias : '') + ']]'; } }
  };
  const p = { app, s: { ai: { linkFormat: 'markdown' }, blocked: [] }, lang: 'en' };
  const c = await ai.ndVaultCandidates(p, cur, 'launch plan');
  assert.equal(c[0].file.path, 'Projects/Launch plan.md');
  // The others follow, for words in another language: not the note itself.
  assert.ok(!c.some(x => x.file === cur));
  assert.deepEqual(c.map(x => x.near), [true, true, false]);
  assert.equal(c[2].file.path, 'Recipes/Curry.md');
  let asked;
  const ctx = (over, answer) => ({ plugin: p, file: cur, inline: false, settings: p.s.ai, callCli: async req => { asked = req; return answer; }, ...over });
  let r = await ai.ndVaultLink('launch plan', ctx({}, { n: 1, heading: 'Budget' }));
  assert.equal(r.text ?? r.md ?? r.content ?? JSON.stringify(r).match(/\[\[[^\]]*\]\]/)[0], '[[Launch plan#Budget]]');
  assert.equal(asked.tools, undefined);
  assert.match(asked.stdin, /path="Projects\/Launch plan\.md"/);
  // Selected words in a sentence stay as the text of the link.
  r = await ai.ndVaultLink('the rollout', ctx({ inline: true }, { n: 1, heading: '' }));
  assert.match(JSON.stringify(r), /\[\[Launch plan\|the rollout\]\]/);
  // A card of the note.
  p.s.ai.linkFormat = 'card';
  r = await ai.ndVaultLink('launch plan', ctx({}, { n: 1, heading: '' }));
  assert.match(JSON.stringify(r), /> \[!link-card\] \[\[Launch plan\]\]\\n> The launch moves to April\. Two engineers\.\\n>\\n> Projects/);
  // None fits.
  r = await ai.ndVaultLink('launch plan', ctx({}, { n: 0, heading: '' }));
  assert.equal(r.kind, 'fail');
  // Words of another language: the AI chooses among the others.
  r = await ai.ndVaultLink('カレー', ctx({}, { n: 3, heading: '' }));
  assert.match(JSON.stringify(r), /Curry/);
});

test('2.26.0: the beginning of a note for its card, without Markdown, tables, comments or properties', () => {
  const t = ai.ndNoteExcerpt('---\na: 1\n---\n# Title\n\nFirst **line** with [[Note|a link]].\n<!-- neurodian:x -->\n%%hidden%%\n| a | b |\n|---|---|\n-----\n<span>Last</span> words.', 200);
  assert.equal(t, 'First line with a link. Last words.');
});

test('2.26.1: commands and the note’s editor outside a Markdown view (Page Strider’s continuous view)', () => {
  const cm = { dom: { isConnected: true } };
  const file = { path: 'a.md', extension: 'md' };
  const owner = { file, editor: { cm } };
  const p = { app: { workspace: { activeEditor: owner, getActiveViewOfType: () => null } }, ai: { views: new Set() } };
  assert.equal(ai.ndActiveEditor(p), owner);
  assert.equal(ai.ndOpenEditorOf(p, file), owner);
  assert.equal(ai.ndOpenEditorOf(p, { path: 'b.md' }), null);
  cm.dom.isConnected = false;
  assert.equal(ai.ndActiveEditor(p), null);
  p.app.workspace.activeEditor = { file: { path: 'c.canvas', extension: 'canvas' }, editor: { cm: { dom: { isConnected: true } } } };
  assert.equal(ai.ndActiveEditor(p), null);
});

test('2.54.2: a language without a translation: English words, dates day first', () => {
  assert.deepEqual(ai.language('el'), ['en', 'en-001']);
  assert.deepEqual(ai.language('ca_ES'), ['en', 'en-001']);
  assert.deepEqual(ai.language('ar'), ['en', 'en-001']);
  // English, British English and the languages translated are as before.
  assert.deepEqual(ai.language('en'), ['en', 'en']);
  assert.deepEqual(ai.language('en-US'), ['en', 'en']);
  assert.deepEqual(ai.language(undefined), ['en', 'en']);
  assert.deepEqual(ai.language('en-GB'), ['en', 'en-GB']);
  assert.deepEqual(ai.language('ja'), ['ja', 'ja']);
  assert.deepEqual(ai.language('pt'), ['pt-BR', 'pt-BR']);
  const d = new Date(2026, 11, 3, 15, 5);
  assert.match(ai.dateLabel(d, 'en-001'), /^03\/12\/2026, 15:05 \(/);
  assert.match(ai.dateLabel(d, 'en'), /^12\/03\/2026, 15:05 \(/);
});

test('2.54.2: Mongolian, Swedish, Lithuanian, Hungarian and Persian: English words, dates as ISO 8601', () => {
  assert.deepEqual(ai.language('mn'), ['en', ai.ISO_LOCALE]);
  assert.deepEqual(ai.language('mn-MN'), ['en', ai.ISO_LOCALE]);
  for (const l of ['sv', 'lt', 'hu', 'fa', 'fa-IR', 'sv_SE']) assert.deepEqual(ai.language(l), ['en', ai.ISO_LOCALE], l);
  const d = new Date(2026, 11, 3, 15, 5);
  assert.equal(ai.isoDate(d), '2026-12-03');
  assert.equal(ai.isoDate(d, true), '2026-12-03 15:05');
  assert.match(ai.dateLabel(d, ai.ISO_LOCALE), /^2026-12-03 15:05 \(.+\)$/);
  assert.equal(ai.aiDateText({ locale: ai.ISO_LOCALE, lang: 'en' }, d), '2026-12-03');
  assert.equal(ai.aiDateText({ locale: ai.ISO_LOCALE, lang: 'en' }, d, true), '2026-12-03 15:05');
  // The mark is a valid tag: names of languages and numbers stay in international English.
  assert.equal(new Intl.DisplayNames([ai.ISO_LOCALE], { type: 'language' }).of('ja'), 'Japanese');
  assert.equal((1234567).toLocaleString(ai.ISO_LOCALE), '1,234,567');
  // The other languages without a translation keep day first.
  assert.equal(ai.aiDateText({ locale: 'en-001', lang: 'en' }, d), '3 Dec 2026');
});

test('2.54.2: times are written in 24-hour form in every language', () => {
  const d = new Date(2026, 11, 3, 15, 5), night = new Date(2026, 11, 3, 0, 7);
  for (const l of ['en', 'en-001', 'en-GB', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru-UA', 'vi', 'zh-CN', 'zh-TW', 'hi']) {
    for (const s of [ai.dateLabel(d, l), ai.aiDateText({ locale: l, lang: 'en' }, d, true)]) {
      // Indonesian writes 15.05: still 24-hour.
      assert.match(s, /15[:.]05/, l + ': ' + s);
      assert.doesNotMatch(s, /\b(AM|PM|am|pm|a\.m\.|p\.m\.)\b|午後|오후|下午|чл/, l + ': ' + s);
    }
    assert.doesNotMatch(ai.aiDateText({ locale: l, lang: 'en' }, night, true), /\b12[:.]07\b/, l);
  }
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  // Memory: no time in the system's format any more.
  assert.doesNotMatch(src, /new Date\([^)]*\)\.toLocaleString\(\)/);
});

test('2.55.0: Translate runs Haiku with a low effort by default (Codex: a low effort); the panel’s when chosen', () => {
  const tr = ai.aiAction('ai-translate');
  const mk = (provider, extra = {}) => ({ s: { ai: { provider, models: {}, codexModels: {}, routerModels: {}, localModels: {}, actionEfforts: {}, ...extra }, models: { claude: 'opus', codex: 'gpt-x', local: 'gemma3:12b' }, efforts: { claude: 'high', codex: 'high' } }, save() {}, t: k => k });
  let p = mk('claude');
  assert.equal(ai.aiModel(p, tr), 'haiku');
  assert.equal(ai.aiEffort(p, tr), 'low');
  p = mk('codex');
  assert.equal(ai.aiModel(p, tr), '@standard:low');
  assert.deepEqual(ai.aiModelFor(p, 'codex', ai.aiModel(p, tr), ai.aiEffort(p, tr)).effort, 'low');
  // The panel's model when chosen, with the panel's effort.
  p = mk('claude');
  ai.aiTuneSet(p, 'ai-translate', 'model', 'panel');
  assert.equal(ai.aiModel(p, tr), 'opus');
  assert.equal(ai.aiEffort(p, tr), 'high');
  // A chosen effort comes first.
  p = mk('claude', { actionEfforts: { claude: { 'ai-translate': 'medium' } } });
  assert.equal(ai.aiEffort(p, tr), 'medium');
  // Other providers: the panel's model, as before.
  assert.equal(ai.aiModel(mk('local'), tr), 'gemma3:12b');
  // The choices: its own first (the default), then the panel's.
  p = mk('claude');
  const o = ai.aiModelOptions(p, { model: 'Haiku' }, '', tr);
  assert.deepEqual(o.slice(0, 2).map(x => x[0]), ['', 'panel']);
  assert.equal(ai.aiTuneDefaults(p, tr).model, 'Haiku');
  // Other actions keep the panel's model by default.
  assert.equal(ai.aiModel(p, ai.aiAction('ai-proofread')), 'opus');
});
