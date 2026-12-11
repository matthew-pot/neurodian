// Tests for 2.37.0: Codex through the API gateway chosen in the settings (OpenRouter or another service), as a model
// provider given with -c. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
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

const app = secrets => ({ secretStorage: { getSecret: n => secrets[n.replace(/^(claude-)?note-cli-/, '')] || '', setSecret() {} } });
const plugin = (service, url, secrets = {}, extra = {}) => ({
  s: { codexAuth: 'gateway', gwService: service, gwUrls: url ? { [service]: url } : {}, models: {}, ai: {}, ...extra },
  app: app(secrets), t: k => k + ' {name}', lang: 'en',
});
// The value of a -c option.
const opt = (args, key) => { for (let i = 0; i < args.length - 1; i++) if (args[i] === '-c' && args[i + 1].startsWith(key + '=')) return args[i + 1].slice(key.length + 1); return null; };

test('The provider of Codex: the service’s URL, the Responses API, the key and headers by environment variables', () => {
  const g = ai.codexGateway(plugin('vercel', '', { 'gw-vercel': 'vk-1', 'gw-vercel-headers': 'X-Team: notes\nAuthorization: Bearer other' }));
  assert.equal(g.name, 'Vercel AI Gateway');
  const prov = opt(g.args, 'model_providers.neurodian');
  assert.equal(prov, '{name="Neurodian API gateway",base_url="https://ai-gateway.vercel.sh/v1",wire_api="responses",env_key="NEURODIAN_GW_KEY",env_http_headers={"X-Team"="NEURODIAN_GW_TOKEN_1"}}');
  assert.equal(opt(g.args, 'model_provider'), '"neurodian"');
  // The commands Codex runs do not get them.
  assert.equal(opt(g.args, 'shell_environment_policy.exclude'), '["NEURODIAN_*"]');
  assert.deepEqual(g.env, { NEURODIAN_GW_KEY: 'vk-1', NEURODIAN_GW_TOKEN_1: 'notes' });
  // No secret is in the arguments, which other processes can read.
  assert.ok(!g.args.join(' ').includes('vk-1') && !g.args.join(' ').includes('notes'));
});

test('OpenRouter itself, and a server run oneself without a key', () => {
  const or = ai.codexGateway(plugin('openrouter', '', { openrouter: 'sk-or' }));
  assert.match(opt(or.args, 'model_providers.neurodian'), /base_url="https:\/\/openrouter\.ai\/api\/v1"/);
  assert.equal(or.env.NEURODIAN_GW_KEY, 'sk-or');
  const own = ai.codexGateway(plugin('litellm', ''));
  assert.doesNotMatch(opt(own.args, 'model_providers.neurodian'), /env_key/);
  assert.deepEqual(own.env, {});
});

test('A missing key or a URL to complete is said before Codex starts', () => {
  assert.throws(() => ai.codexGateway(plugin('together', '')), /gwNoKey Together AI/);
  assert.throws(() => ai.codexGateway(plugin('cloudflare', '', { 'gw-cloudflare': 'k' })), /gwNoUrl Cloudflare AI Gateway/);
});

test('The launch: a CODEX_HOME of its own, the provider in the arguments, the API gateway’s model', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-home-')), was = process.env.HOME;
  process.env.HOME = home;
  try {
    const l = ai.codexLaunch(plugin('litellm', 'http://127.0.0.1:4000/v1', {}, { models: { openrouter: 'gpt-5-mini' } }));
    assert.equal(l.home, path.join(home, '.claude-note-cli', 'codex-gateway'));
    assert.equal(l.env.CODEX_HOME, l.home);
    assert.ok(fs.statSync(l.home).isDirectory());
    assert.equal(opt(l.args, 'model_provider'), '"neurodian"');
    assert.equal(l.model, 'gpt-5-mini');
    assert.equal(l.apiKey, undefined);
    // The ChatGPT sign-in is untouched: no gateway arguments.
    const login = ai.codexLaunch({ ...plugin('litellm', ''), s: { codexAuth: 'login' } });
    assert.equal(login.args, undefined);
  } finally { process.env.HOME = was; fs.rmSync(home, { recursive: true, force: true }); }
});

test('codex exec: the provider before the instructions, which end with the input from stdin', () => {
  const extra = ['-c', 'model_provider="neurodian"'];
  const args = ai.aiCodexArgs({ system: 'Fix it.' }, '/tmp/s.json', { model: 'openai/gpt-5.1-codex', effort: 'medium' }, extra);
  const i = args.indexOf('model_provider="neurodian"'), j = args.findIndex(a => a.startsWith('developer_instructions='));
  assert.ok(i > 0 && i < j);
  assert.equal(args.at(-1), '-');
  assert.equal(args[args.indexOf('--model') + 1], 'openai/gpt-5.1-codex');
  // Without a gateway, as before.
  assert.ok(!ai.aiCodexArgs({ system: '' }, '/tmp/s.json', {}).includes('model_provider="neurodian"'));
});

test('The new strings are in every language', () => {
  const { extra } = ai.i18n;
  for (const [lang, s] of Object.entries(extra)) {
    const a = s.split('|');
    assert.ok(a.some(x => /\{name\}/.test(x) && /Responses[- ]API/.test(x) && /openai\/gpt-5\.1-codex/.test(x)), lang);
  }
  // The Japanese interface writes APIゲートウェイ as APIキー.
  assert.ok(!extra.ja.includes('API ゲートウェイ'));
});
