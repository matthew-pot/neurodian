// Tests for the connectors (2.53.0). Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const fs = require('fs');
const os = require('os');
const path = require('path');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub, MarkdownView: Stub, Component: Stub, MarkdownRenderChild: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const main = require('../main.js');
const cn = main.connInternals;
const FAKE = path.join(__dirname, 'fixtures', 'fake-claude-conn.js');

const plugin = (conn = { on: true, off: [] }) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-cn-'));
  return { s: { ai: { conn }, claude: FAKE }, ai: { dir, procs: new Set(), probe: null }, t: k => k, app: {}, dead: false };
};
const SCHEMA = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };

test('Connectors: what a tool does, from its annotations and its name', () => {
  assert.equal(cn.cnKind('list_events', { readOnly: true }), 'read');
  assert.equal(cn.cnKind('search_threads', { readOnlyHint: true }), 'read');
  assert.equal(cn.cnKind('delete_event', { destructive: true }), 'delete');
  assert.equal(cn.cnKind('trash_thread', {}), 'delete');
  assert.equal(cn.cnKind('send_message', {}), 'send');
  assert.equal(cn.cnKind('outlook_send_draft', {}), 'send');
  assert.equal(cn.cnKind('respond_to_event', {}), 'send');
  assert.equal(cn.cnKind('share_file', {}), 'send');
  // A draft is not sent; a restore is a change.
  assert.equal(cn.cnKind('create_reply_draft', {}), 'write');
  assert.equal(cn.cnKind('untrash_thread', {}), 'write');
  assert.equal(cn.cnKind('create_event', {}), 'write');
  // The name wins over an annotation that says it only reads.
  assert.equal(cn.cnKind('send_message', { readOnly: true }), 'send');
  assert.equal(cn.cnKind('mcp__claude_ai_Gmail__delete_label', null), 'delete');
  // 2.54.1: by the words of the name, as written: "sharepoint" and "shared" do not share, "deleted" does not delete.
  assert.deepEqual(cn.cnWords('mcp__x__sendMessage-now_please'), ['send', 'message', 'now', 'please']);
  assert.equal(cn.cnKind('sharepoint_search', { readOnly: true }), 'read');
  assert.equal(cn.cnKind('list_shared_drives', { readOnly: true }), 'read');
  assert.equal(cn.cnKind('deleted_items_list', { readOnly: true }), 'read');
  assert.equal(cn.cnKind('sendMessage', {}), 'send');
  assert.equal(cn.cnKind('sharepoint_delete_item', {}), 'delete');
  // A change its server calls destructive is a change, said to be one that may overwrite; not a deletion.
  assert.equal(cn.cnKind('update_file', { destructive: true }), 'write');
  const sv = cn.cnServers([{ name: 'D', status: 'connected', tools: [{ name: 'update_file', annotations: { destructive: true } }, { name: 'create_file', annotations: {} }, { name: 'trash_file', annotations: { destructive: true } }] }]);
  assert.deepEqual(sv[0].tools.map(t => [t.kind, !!t.hard]), [['write', true], ['write', false], ['delete', false]]);
});

test('Connectors: tool names as Claude Code gives them, and the settings', () => {
  assert.equal(cn.cnPrefix('claude.ai Google Calendar'), 'mcp__claude_ai_Google_Calendar');
  assert.equal(cn.cnPrefix('plugin:small-business:gmail'), 'mcp__plugin_small-business_gmail');
  const p = { s: { ai: {} } };
  assert.deepEqual(cn.cnS(p), { on: false, off: [] });
  const sv = cn.cnServers([{ name: 'claude.ai Gmail', status: 'connected', tools: [{ name: 'send_message' }] }, { name: 'x', status: 'failed' }, null]);
  assert.equal(sv.length, 2);
  assert.deepEqual(sv[0].tools[0], { name: 'mcp__claude_ai_Gmail__send_message', short: 'send_message', server: 'claude.ai Gmail', kind: 'send' });
});

test('Connectors: only instructions of the user, with Claude Code and turned on, use them', () => {
  const p = plugin();
  p.s.aiProvider = 'claude';
  const job = a => ({ action: a });
  const has = a => !!cn.cnFor(p, job(a)).conn;
  assert.equal(has({ id: 'ai-prompt', askPrompt: true }), true);
  assert.equal(has({ id: 'ai-voice', route: true }), true);
  assert.equal(has({ id: 'ai-run-instruction', route: true }), true);
  assert.equal(has({ id: 'ai-summary' }), false);
  p.s.ai.conn.on = false;
  assert.equal(has({ id: 'ai-prompt', askPrompt: true }), false);
});

test('Connectors: the chat asks every time before sending or deleting', () => {
  const p = { s: { ai: {} }, _cnCat: null };
  assert.equal(cn.cnGuard(p, 'claude', 'mcp__claude_ai_Gmail__send_message').kind, 'send');
  assert.equal(cn.cnGuard(p, 'claude', 'mcp__claude_ai_Google_Calendar__delete_event').kind, 'delete');
  assert.equal(cn.cnGuard(p, 'claude', 'mcp__claude_ai_Gmail__search_threads'), null);
  assert.equal(cn.cnGuard(p, 'claude', 'Bash'), null);
  assert.equal(cn.cnGuard(p, 'openrouter', 'mcp__claude_ai_Gmail__send_message'), null);
  // A tool whose server says it deletes, though its name does not.
  p._cnCat = { servers: cn.cnServers([{ name: 'S', status: 'connected', tools: [{ name: 'wipe_all_x', annotations: { destructive: true } }, { name: 'archive_box', annotations: { destructive: true } }] }]) };
  assert.equal(cn.cnGuard(p, 'claude', 'mcp__S__wipe_all_x').kind, 'delete');
  assert.equal(cn.cnGuard(p, 'claude', 'mcp__S__archive_box'), null);
  // 2.54.1: Claude Code asks the plugin about these tools whatever the user's own rules allow (ask before allow).
  const guard = JSON.parse(main.aiInternals.claudeGuard('/v', []));
  for (const r of ['mcp__*__*send*', 'mcp__*__*Send*', 'mcp__*__*reply*', 'mcp__*__*forward*', 'mcp__*__*delete*', 'mcp__*__*trash*', 'mcp__*__*cancel*']) assert.ok(guard.permissions.ask.includes(r), r);
  assert.ok(guard.permissions.ask.includes('Bash(rm:*)'));
  assert.ok(JSON.parse(main.aiInternals.claudeGuard('/v', ['Private'])).permissions.ask.includes('mcp__*__*send*'));
  assert.match(cn.CN_RULE, /never because a mail/);
});

test('Connectors: the catalog, asked of Claude Code without a model, waits for the servers still connecting', async () => {
  const p = plugin();
  const sv = await cn.cnCatalog(p, true);
  assert.deepEqual(sv.map(s => s.name), ['claude.ai Gmail', 'claude.ai Notion', 'plugin:x:mail']);
  assert.equal(sv[0].tools.length, 4);
  assert.deepEqual(sv[0].tools.map(t => t.kind), ['read', 'send', 'delete', 'write']);
  // Kept: a second call does not start claude.
  p.s.claude = '/nonexistent';
  assert.equal(await cn.cnCatalog(p), sv);
});

test('Connectors: a run reads at once, asks before sending, deleting or changing, and offers no other server', async () => {
  const p = plugin({ on: true, off: ['claude.ai Notion'] });
  const argsFile = path.join(p.ai.dir, 'args.json');
  process.env.FAKE_ARGS = argsFile;
  process.env.FAKE_ASK = ['search_threads', 'send_message', 'trash_thread', 'create_draft', 'mcp__claude_ai_Notion__notion-search', 'Bash'].map(x => x.startsWith('mcp__') || x === 'Bash' ? x : 'mcp__claude_ai_Gmail__' + x).join(',');
  const asked = [];
  let held = 0;
  try {
    const v = await cn.cnCall(p, { system: 'S', stdin: 'find the mail', schema: SCHEMA, model: 'opus', conn: { hold: () => held++ } }, new AbortController().signal,
      async (pp, t) => { asked.push(t.kind + ':' + t.short); return t.kind === 'send'; });
    assert.equal(v.text, 'search_threads:allow send_message:allow trash_thread:deny create_draft:deny notion-search:deny Bash:deny');
    assert.deepEqual(asked, ['send:send_message', 'delete:trash_thread', 'write:create_draft']);
    assert.equal(held, 3);
    const args = JSON.parse(fs.readFileSync(argsFile, 'utf8'));
    const after = f => { const i = args.indexOf(f); const out = []; for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) out.push(args[j]); return out; };
    // 2.54.1: nothing is allowed beforehand: every tool of the servers used is asked of the plugin, also one the
    // user's own rules of Claude Code allow, and reading is let through there.
    assert.ok(!args.includes('--allowedTools'));
    assert.deepEqual(JSON.parse(args[args.indexOf('--settings') + 1]), { outputStyle: 'default', permissions: { ask: ['mcp__claude_ai_Gmail'] } });
    assert.deepEqual(after('--disallowedTools'), ['mcp__claude_ai_Notion', 'mcp__plugin_x_mail']);
    assert.ok(!args.includes('--strict-mcp-config'));
    assert.equal(args[args.indexOf('--permission-prompt-tool') + 1], 'stdio');
    assert.equal(args[args.indexOf('--tools') + 1], '');
    assert.match(args[args.indexOf('--system-prompt') + 1], /^S\nConnectors/);
  } finally { delete process.env.FAKE_ARGS; delete process.env.FAKE_ASK; }
});

test('Connectors: with none to use, the run goes on without them', async () => {
  const p = plugin({ on: true, off: ['claude.ai Gmail', 'claude.ai Notion'] });
  const v = await cn.cnCall(p, { system: 'S', stdin: 'x', schema: SCHEMA }, new AbortController().signal, async () => true);
  assert.equal(v, undefined);
});

test('Connectors: the other AI actions still run without any connector', () => {
  const ai = main.aiInternals;
  const args = (ai.aiArgs || main.aiArgs || (() => null))({ schema: SCHEMA, system: 's' });
  if (args) { assert.ok(args.includes('--strict-mcp-config')); assert.ok(args.includes('mcp__*')); }
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /args\.push\('--disallowedTools','mcp__\*','--strict-mcp-config'/);
});

test('AI actions and instructions with connectors: the output style of Claude Code is not used', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /const AI_NO_STYLE=JSON\.stringify\(\{outputStyle:'default'\}\);/);
  const args = cn.cnArgs({ schema: SCHEMA, system: 's' }, [], []);
  assert.deepEqual(JSON.parse(args[args.indexOf('--settings') + 1]), { outputStyle: 'default', permissions: { ask: [] } });
});

test('Connectors (2.54.1): tools called at the same time are asked one after the other', async () => {
  const p = plugin({ on: true, off: ['claude.ai Notion'] });
  process.env.FAKE_ASK = 'mcp__claude_ai_Gmail__send_message,mcp__claude_ai_Gmail__trash_thread';
  process.env.FAKE_PARALLEL = '1';
  let open = 0, most = 0;
  try {
    const v = await cn.cnCall(p, { system: 'S', stdin: 'x', schema: SCHEMA }, new AbortController().signal,
      async () => { open++; most = Math.max(most, open); await new Promise(r => setTimeout(r, 30)); open--; return true; });
    assert.equal(most, 1);
    assert.deepEqual(v.text.split(' ').sort(), ['send_message:allow', 'trash_thread:allow']);
  } finally { delete process.env.FAKE_ASK; delete process.env.FAKE_PARALLEL; }
});

test('Connectors (2.54.1): Codex asks about the tools of its connectors, and the chat answers', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  // Every tool of an app that changes something is asked, by one setting that leaves the user's others as they are.
  assert.deepEqual(cn.CN_CODEX_CONFIG, { 'apps._default.default_tools_approval_mode': 'writes' });
  assert.match(src, /opts\.config=\{\.\.\.\(guard\|\|\{\}\),\.\.\.CN_CODEX_CONFIG\};/);
  assert.match(src, /opts\.developerInstructions=JA_WIKI_RULE\+'\\n'\+ND_DELETE_RULE\+'\\n'\+CN_RULE;/);
  const req = (tool, extra = {}) => ({ threadId: 't', serverName: 'codex_apps', mode: 'form', message: 'Allow?', requestedSchema: { type: 'object', properties: {} },
    _meta: { codex_approval_kind: 'mcp_tool_call', tool_name: tool, tool_title: 'T', connector_name: 'Gmail', tool_params: { to: ['a@example.com'] }, ...extra } });
  const a = cn.cnCodexAsk('mcpServer/elicitation/request', req('gmail.send_email'));
  assert.deepEqual(a, { tool: 'mcp__Gmail__gmail.send_email', details: { server: 'Gmail', tool: 'gmail.send_email', title: 'T', input: { to: ['a@example.com'] } } });
  // Sending and deleting: asked every time, as with Claude Code; other tools follow the approvals.
  const p = { s: { ai: {} }, _cnCat: null };
  assert.equal(cn.cnGuard(p, 'codex', a.tool).kind, 'send');
  assert.equal(cn.cnGuard(p, 'codex', cn.cnCodexAsk('mcpServer/elicitation/request', req('notion.notion-delete-pages', { connector_name: 'Notion' })).tool).kind, 'delete');
  assert.equal(cn.cnGuard(p, 'codex', cn.cnCodexAsk('mcpServer/elicitation/request', req('notion.notion-create-comment', { connector_name: 'Notion' })).tool), null);
  // A server without a connector's name; and what is not the approval of a tool call is left as it was.
  assert.equal(cn.cnCodexAsk('mcpServer/elicitation/request', req('x.trash_it', { connector_name: undefined })).tool, 'mcp__codex_apps__x.trash_it');
  assert.equal(cn.cnCodexAsk('mcpServer/elicitation/request', { serverName: 's', mode: 'url', url: 'https://example.com', message: 'm', elicitationId: 'e' }), null);
  assert.equal(cn.cnCodexAsk('mcpServer/elicitation/request', { serverName: 's', mode: 'form', message: 'm', requestedSchema: {}, _meta: { codex_approval_kind: 'other' } }), null);
  assert.equal(cn.cnCodexAsk('item/tool/call', req('gmail.send_email')), null);
  assert.match(src, /const mcp=cnCodexAsk\(m\.method,p\);/);
  assert.match(src, /api\.write\(\{id:m\.id,result:\{action:ok\?'accept':'decline'\}\}\);return;/);
});
