// Tests for 2.36.0: the provider OpenRouter becomes the provider of API gateways: OpenRouter (the default), or another
// gateway or host of models with an OpenAI-compatible API. A small HTTP server stands in for the service.
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const Module = require('module');

class Stub { constructor() {} }
class Notice { constructor() {} hide() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;

// The service: /v1/models lists the given models; /v1/chat/completions answers with `answer`, or with the errors of
// `refuse` (one a request) first; every request is kept with its headers.
function server(models, answer, refuse = []) {
  const seen = [];
  const srv = http.createServer((q, r) => {
    let b = ''; q.on('data', d => b += d); q.on('end', () => {
      seen.push({ url: q.url, headers: q.headers, body: b ? JSON.parse(b) : null });
      r.setHeader('content-type', 'application/json');
      if (q.url === '/v1/models') return r.end(JSON.stringify({ object: 'list', data: models.map(id => ({ id })) }));
      const no = refuse.shift();
      if (no) { r.statusCode = 400; return r.end(JSON.stringify({ error: { message: no } })); }
      r.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: answer } }] }));
    });
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ srv, seen, url: 'http://127.0.0.1:' + srv.address().port + '/v1' })));
}
// The secret storage of Obsidian, with the keys given ("gw-litellm" is stored as "claude-note-cli-gw-litellm").
const app = secrets => ({ secretStorage: { getSecret: n => secrets[n.replace(/^(claude-)?note-cli-/, '')] || '', setSecret() {} } });
const plugin = (service, url, secrets = {}, extra = {}) => ({
  s: { gwService: service, gwUrls: url ? { [service]: url } : {}, models: {}, ai: { provider: 'openrouter' }, ...extra },
  app: app(secrets), t: k => k, lang: 'en',
});
const SCHEMA = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };
const signal = () => new AbortController().signal;

test('The services: OpenRouter first and the default, each with its OpenAI-compatible URL', () => {
  const ids = ai.GATEWAYS.map(g => g.id);
  assert.equal(ids[0], 'openrouter');
  for (const name of ['Vercel AI Gateway', 'Cloudflare AI Gateway', 'Portkey', 'Kong AI Gateway', 'Together AI', 'Fireworks AI', 'DeepInfra', 'LiteLLM', 'Bifrost',
    'SiliconFlow', 'Alibaba Cloud Model Studio', 'Volcano Engine Ark', '302.AI', 'OfoxAI', 'Yomi API', 'Router One'])
    assert.ok(ai.GATEWAYS.some(g => g.name === name), name);
  for (const g of ai.GATEWAYS) if (g.id !== 'custom') assert.match(g.url, /^https?:\/\/[^\s]+$/, g.id);
  assert.equal(ai.gwInfo({}).id, 'openrouter');
  assert.equal(ai.gwInfo({ gwService: 'nothing' }).id, 'openrouter');
  // Without a service chosen, OpenRouter as before.
  const api = ai.directApi(app({ openrouter: 'sk-or' }), {}, 'openrouter');
  assert.equal(api.base, 'https://openrouter.ai/api/v1');
  assert.equal(api.key, 'sk-or');
  assert.equal(api.router, true);
  assert.ok(!api.gateway);
});

test('The provider is named after the service, and openrouter/auto is offered for OpenRouter only', () => {
  try {
    ai.gwRename({ gwService: 'vercel' });
    assert.equal(ai.names.openrouter, 'Vercel AI Gateway');
    assert.equal(ai.AI_PROVIDER_NAMES.openrouter, 'Vercel AI Gateway');
    assert.deepEqual(ai.options.openrouter, []);
  } finally { ai.gwRename({}); }
  assert.equal(ai.names.openrouter, 'OpenRouter');
  assert.deepEqual(ai.options.openrouter, ['openrouter/auto', 'openrouter/free']);
});

test('The URL: the one set, or the service’s; a part in braces or none at all stops the request', () => {
  assert.equal(ai.gwBase({ gwService: 'together' }), 'https://api.together.xyz/v1');
  assert.equal(ai.gwBase({ gwService: 'alibaba', gwUrls: { alibaba: 'https://dashscope.aliyuncs.com/compatible-mode/v1/' } }), 'https://dashscope.aliyuncs.com/compatible-mode/v1');
  assert.equal(ai.gwBase({ gwService: 'together', gwUrls: { together: 'not a url' } }), 'https://api.together.xyz/v1');
  const t = k => k + ' {name}';
  assert.equal(ai.gwProblem(t, ai.directApi(app({ 'gw-cloudflare': 'k' }), { gwService: 'cloudflare' }, 'openrouter')), 'gwNoUrl Cloudflare AI Gateway');
  assert.equal(ai.gwProblem(t, ai.directApi(app({}), { gwService: 'custom' }, 'openrouter')), 'gwNoUrl Custom API');
  assert.equal(ai.gwProblem(t, ai.directApi(app({}), { gwService: 'together' }, 'openrouter')), 'gwNoKey Together AI');
  // One runs LiteLLM oneself: no key needed.
  assert.equal(ai.gwProblem(t, ai.directApi(app({}), { gwService: 'litellm' }, 'openrouter')), '');
});

test('Extra headers: one a line; Portkey’s key goes in its own header too', () => {
  assert.deepEqual(ai.gwHeaderLines('cf-aig-authorization: Bearer abc\n\nbad line\nHost: evil\nX-Team :  notes '), { 'cf-aig-authorization': 'Bearer abc', 'X-Team': 'notes' });
  const api = ai.directApi(app({ 'gw-portkey': 'pk', 'gw-portkey-headers': 'x-portkey-provider: openai' }), { gwService: 'portkey' }, 'openrouter');
  assert.deepEqual(ai.directHeaders(api), { Authorization: 'Bearer pk', 'x-portkey-api-key': 'pk', 'x-portkey-provider': 'openai' });
  // No key (a server run oneself): no Authorization header.
  assert.deepEqual(ai.directHeaders(ai.directApi(app({}), { gwService: 'litellm' }, 'openrouter')), {});
});

test('An AI action through a gateway: its URL, key, headers, the JSON schema, and no effort unless one is chosen', async () => {
  const { srv, seen, url } = await server(['m1'], '{"text":"done"}');
  try {
    const p = plugin('vercel', url, { 'gw-vercel': 'vk', 'gw-vercel-headers': 'X-Team: notes' }, { models: { openrouter: 'anthropic/claude-sonnet-4.5' } });
    const v = await ai.aiCallRouter(p, { system: 'Do it.', stdin: 'x', schema: SCHEMA }, signal(), 'openrouter');
    assert.deepEqual(v, { text: 'done' });
    assert.deepEqual(seen.map(x => x.url), ['/v1/chat/completions']);
    const c = seen[0];
    assert.equal(c.headers.authorization, 'Bearer vk');
    assert.equal(c.headers['x-team'], 'notes');
    assert.equal(c.body.model, 'anthropic/claude-sonnet-4.5');
    assert.equal(c.body.response_format.type, 'json_schema');
    assert.equal(c.body.reasoning_effort, undefined);
    assert.equal(c.body.reasoning, undefined);
    assert.equal(c.body.plugins, undefined);
    await ai.aiCallRouter(p, { system: '', stdin: 'x', schema: SCHEMA, effort: 'high' }, signal(), 'openrouter');
    assert.equal(seen[1].body.reasoning_effort, 'high');
  } finally { srv.close(); }
});

test('A parameter the service refuses is left out, and the request sent again', async () => {
  const { srv, seen, url } = await server([], '{"text":"ok"}', ['response_format json_schema is not supported by this model', 'Unrecognized request argument: reasoning_effort']);
  try {
    const p = plugin('siliconflow', url, { 'gw-siliconflow': 'k' }, { models: { openrouter: 'Qwen/Qwen3-8B' } });
    const v = await ai.aiCallRouter(p, { system: 'S', stdin: 'x', schema: SCHEMA, effort: 'low' }, signal(), 'openrouter');
    assert.deepEqual(v, { text: 'ok' });
    assert.equal(seen.length, 3);
    assert.ok(seen[0].body.response_format && seen[0].body.reasoning_effort);
    assert.equal(seen[1].body.response_format, undefined);
    assert.equal(seen[1].body.reasoning_effort, 'low');
    assert.equal(seen[2].body.reasoning_effort, undefined);
    // The schema is still in the instructions.
    assert.match(seen[2].body.messages[0].content, /JSON Schema/);
  } finally { srv.close(); }
});

test('Another error is not retried', async () => {
  const { srv, seen, url } = await server([], '{}', ['Model not found']);
  try {
    const p = plugin('together', url, { 'gw-together': 'k' }, { models: { openrouter: 'nope' } });
    await assert.rejects(ai.aiCallRouter(p, { system: '', stdin: 'x', schema: SCHEMA }, signal(), 'openrouter'), e => e.detail === 'Model not found');
    assert.equal(seen.length, 1);
  } finally { srv.close(); }
});

test('No model chosen: a hosted service asks for one; a server run oneself uses its first', async () => {
  const { srv, seen, url } = await server(['gpt-4o-mini', 'claude'], '{"text":"ok"}');
  try {
    await assert.rejects(ai.aiCallRouter(plugin('together', url, { 'gw-together': 'k' }), { system: '', stdin: 'x', schema: SCHEMA }, signal(), 'openrouter'), e => e.detail === 'gwNoModel');
    assert.equal(seen.length, 0);
    await ai.aiCallRouter(plugin('litellm', url), { system: '', stdin: 'x', schema: SCHEMA }, signal(), 'openrouter');
    assert.deepEqual(seen.map(x => x.url), ['/v1/models', '/v1/chat/completions']);
    assert.equal(seen[1].body.model, 'gpt-4o-mini');
    assert.equal(seen[1].headers.authorization, undefined);
  } finally { srv.close(); }
});

test('Web search, a missing key, a URL to complete and a service down are explained', async () => {
  const s = signal();
  await assert.rejects(ai.aiCallRouter(plugin('vercel', 'http://127.0.0.1:9/v1', { 'gw-vercel': 'k' }, { models: { openrouter: 'm' } }), { system: '', stdin: 'x', schema: SCHEMA, tools: 'websearch' }, s, 'openrouter'), e => e.detail === 'gwNoWeb');
  await assert.rejects(ai.aiCallRouter(plugin('vercel', ''), { system: '', stdin: 'x', schema: SCHEMA }, s, 'openrouter'), e => e.detail === 'gwNoKey');
  await assert.rejects(ai.aiCallRouter(plugin('cloudflare', '', { 'gw-cloudflare': 'k' }), { system: '', stdin: 'x', schema: SCHEMA }, s, 'openrouter'), e => e.detail === 'gwNoUrl');
  await assert.rejects(ai.aiCallRouter(plugin('bifrost', 'http://127.0.0.1:9/v1', {}, { models: { openrouter: 'm' } }), { system: '', stdin: 'x', schema: SCHEMA }, s, 'openrouter'), e => /^gwDown/.test(e.detail));
});

test('OpenRouter itself is unchanged: its URL, its key, reasoning and web search', async () => {
  const p = plugin('openrouter', '', {});
  assert.equal(ai.aiModelFor(p, 'openrouter', '', '').model, 'openrouter/auto');
  // Another service has no openrouter/auto.
  assert.equal(ai.aiModelFor(plugin('vercel', ''), 'openrouter', '', '').model, '');
  await assert.rejects(ai.aiCallRouter(p, { system: '', stdin: 'x', schema: SCHEMA }, signal(), 'openrouter'), e => e.kind === 'noKey');
});

test('The chat panel through a gateway: the conversation is kept; a PDF is refused with the service’s name', async () => {
  const { srv, seen, url } = await server([], 'Hello!');
  try {
    const session = { messages: [] };
    const api = ai.directApi(app({ 'gw-ofox': 'ok' }), { gwService: 'ofox', gwUrls: { ofox: url } }, 'openrouter');
    const answer = await ai.chatProviders.router({ api, prompt: 'Hi', files: [], session, model: 'openai/gpt-5-mini', effort: 'medium', t: k => k, signal: signal() });
    assert.equal(answer, 'Hello!');
    assert.equal(seen[0].headers.authorization, 'Bearer ok');
    assert.equal(seen[0].body.reasoning_effort, 'medium');
    assert.equal(session.messages.length, 2);
    const pdf = { name: 'a.pdf', mime: 'application/pdf', data: Buffer.from('%PDF-1.7\n') };
    await assert.rejects(ai.chatProviders.router({ api, prompt: 'x', files: [pdf], session: { messages: [] }, t: k => k === 'unsupported' ? 'This file type cannot be sent to OpenRouter' : k }), /cannot be sent to OfoxAI: a\.pdf/);
    // No key for a hosted service: said before anything is sent.
    const none = ai.directApi(app({}), { gwService: 'ofox', gwUrls: { ofox: url } }, 'openrouter');
    await assert.rejects(ai.chatProviders.router({ api: none, prompt: 'x', files: [], session: { messages: [] }, t: k => k }), /gwNoKey/);
  } finally { srv.close(); }
});

test('The new strings are in every language, with their placeholders', () => {
  const { extra } = ai.i18n;
  const en = extra.en.split('|');
  for (const [lang, s] of Object.entries(extra)) {
    const a = s.split('|');
    assert.equal(a.length, en.length, lang);
    assert.equal(a.filter(x => /\{name\}/.test(x)).length, en.filter(x => /\{name\}/.test(x)).length, lang);
    assert.ok(a.some(x => /cf-aig-authorization/.test(x)), lang);
    assert.ok(a.some(x => /Vercel AI Gateway/.test(x) && /Bifrost/.test(x)), lang);
  }
});
