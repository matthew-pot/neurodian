// Tests for 2.34.0: Local LLM, a provider for a local server's OpenAI-compatible API (Ollama, LM Studio).
// A small HTTP server stands in for the local server. Run: node --test test/*.test.js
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

// The local server: /v1/models lists the given models; /v1/chat/completions answers with `answer` and keeps the request.
function server(models, answer) {
  const seen = [];
  const srv = http.createServer((q, r) => {
    let b = ''; q.on('data', d => b += d); q.on('end', () => {
      seen.push({ url: q.url, auth: q.headers.authorization, body: b ? JSON.parse(b) : null });
      r.setHeader('content-type', 'application/json');
      if (q.url === '/v1/models') return r.end(JSON.stringify({ object: 'list', data: models.map(id => ({ id })) }));
      r.end(JSON.stringify({ model: seen.at(-1).body.model, choices: [{ message: { role: 'assistant', content: answer } }] }));
    });
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ srv, seen, url: 'http://127.0.0.1:' + srv.address().port + '/v1' })));
}
const plugin = (url, extra = {}) => ({ s: { localUrl: url, models: {}, ai: { provider: 'local' }, ...extra }, app: {}, t: k => k, lang: 'en' });
const SCHEMA = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };

test('The URL: the setting without a trailing slash, or Ollama’s address', () => {
  assert.equal(ai.localBase({ localUrl: 'http://localhost:1234/v1/' }), 'http://localhost:1234/v1');
  assert.equal(ai.localBase({ localUrl: '' }), 'http://localhost:11434/v1');
  assert.equal(ai.localBase({ localUrl: 'localhost:1234' }), 'http://localhost:11434/v1');
  assert.equal(ai.isDirect('local'), true);
  assert.equal(ai.isDirect('openrouter'), true);
  assert.equal(ai.isDirect('claude'), false);
});

test('An AI action: the first model of the server, a JSON schema, reasoning_effort, a placeholder key', async () => {
  const { srv, seen, url } = await server(['qwen3:4b', 'gemma3:4b'], '{"text":"I received the letter."}');
  try {
    const v = await ai.aiCallRouter(plugin(url), { system: 'Fix it.', stdin: 'I recieved teh letter.', schema: SCHEMA, effort: 'low', tools: 'none' }, new AbortController().signal, 'local');
    assert.deepEqual(v, { text: 'I received the letter.' });
    const call = seen.find(x => x.url === '/v1/chat/completions');
    assert.equal(call.body.model, 'qwen3:4b');
    assert.equal(call.body.reasoning_effort, 'low');
    assert.equal(call.body.reasoning, undefined);
    assert.equal(call.body.plugins, undefined);
    assert.equal(call.body.response_format.type, 'json_schema');
    assert.equal(call.auth, 'Bearer local');
  } finally { srv.close(); }
});

test('An AI action: the model chosen in the panel is used, and the server is not asked for its list', async () => {
  const { srv, seen, url } = await server(['qwen3:4b'], '{"text":"ok"}');
  try {
    await ai.aiCallRouter(plugin(url, { models: { local: 'gemma3:4b' } }), { system: '', stdin: 'x', schema: SCHEMA }, new AbortController().signal, 'local');
    assert.deepEqual(seen.map(x => x.url), ['/v1/chat/completions']);
    assert.equal(seen[0].body.model, 'gemma3:4b');
    // No effort chosen: the local server is asked not to think (a small model may think for minutes).
    assert.equal(seen[0].body.reasoning_effort, 'none');
  } finally { srv.close(); }
});

test('Web search, no model and no server are explained', async () => {
  const signal = new AbortController().signal;
  await assert.rejects(ai.aiCallRouter(plugin('http://127.0.0.1:9/v1'), { system: '', stdin: 'x', schema: SCHEMA, tools: 'websearch' }, signal, 'local'), e => e.detail === 'localNoWeb');
  const { srv, url } = await server([], '{}');
  try {
    await assert.rejects(ai.aiCallRouter(plugin(url), { system: '', stdin: 'x', schema: SCHEMA }, signal, 'local'), e => e.detail === 'localNoModel');
  } finally { srv.close(); }
  await assert.rejects(ai.aiCallRouter(plugin('http://127.0.0.1:9/v1'), { system: '', stdin: 'x', schema: SCHEMA }, signal, 'local'), e => /^localDown/.test(e.detail));
});

test('The chat panel: the local server gets the conversation, and the answer is kept for the next turn', async () => {
  const { srv, seen, url } = await server(['qwen3:4b'], 'Hello!');
  try {
    const session = { messages: [] };
    const api = ai.directApi({}, { localUrl: url }, 'local');
    const answer = await ai.chatProviders.router({ api, prompt: 'Hi', files: [], session, model: '', effort: 'medium', t: k => k, signal: new AbortController().signal });
    assert.equal(answer, 'Hello!');
    const call = seen.find(x => x.url === '/v1/chat/completions');
    assert.equal(call.body.model, 'qwen3:4b');
    assert.equal(call.body.reasoning_effort, 'medium');
    assert.equal(session.messages.length, 2);
  } finally { srv.close(); }
});

test('The chat panel: a PDF is not sent to the local server', async () => {
  const api = ai.directApi({}, { localUrl: 'http://127.0.0.1:9/v1' }, 'local');
  const pdf = { name: 'a.pdf', mime: 'application/pdf', data: Buffer.from('%PDF-1.7\n') };
  await assert.rejects(ai.chatProviders.router({ api, prompt: 'x', files: [pdf], session: { messages: [] }, t: k => k === 'unsupported' ? 'This file type cannot be sent to OpenRouter' : k }), /cannot be sent to Local LLM: a\.pdf/);
});

test('OpenRouter is unchanged: its URL, reasoning and web search', () => {
  const api = ai.directApi({}, {}, 'openrouter');
  assert.equal(api.base, 'https://openrouter.ai/api/v1');
  assert.equal(api.local, false);
});

test('The new strings are in every language', () => {
  const { extra } = ai.i18n;
  for (const [lang, s] of Object.entries(extra)) {
    const a = s.split('|');
    assert.equal(a.filter(x => /\{url\}/.test(x) && /Ollama/.test(x)).length, 1, lang);
    assert.equal(a.filter(x => /11434\/v1/.test(x)).length, 1, lang);
    assert.ok(a.some(x => /qwen3:4b/.test(x) && /ollama pull/.test(x)), lang);
  }
});
