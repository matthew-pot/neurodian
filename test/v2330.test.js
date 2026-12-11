// Tests for 2.33.0: Claude Code through OpenRouter (Claude Code sign-in: OpenRouter).
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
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

const plugin = (mode, secrets = {}) => ({
  s: { claudeAuth: mode },
  app: { secretStorage: { getSecret: k => secrets[k] || '' } },
  t: k => k,
});
const ENV_KEYS = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'OPENROUTER_API_KEY', 'ANTHROPIC_DEFAULT_OPUS_MODEL'];
function withEnv(vars, fn) {
  const saved = Object.fromEntries(ENV_KEYS.map(k => [k, process.env[k]]));
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, vars);
  try { return fn(); } finally { for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
}

test('OpenRouter mode: base URL, the OpenRouter key as bearer token, an empty API key', () => withEnv({ ANTHROPIC_API_KEY: 'sk-ant-real' }, () => {
  const e = ai.claudeEnv(plugin('openrouter', { 'claude-note-cli-openrouter': 'sk-or-v1-abc' }));
  assert.equal(e.ANTHROPIC_BASE_URL, 'https://openrouter.ai/api');
  assert.equal(e.ANTHROPIC_AUTH_TOKEN, 'sk-or-v1-abc');
  assert.equal(e.ANTHROPIC_API_KEY, '');
  assert.equal(e.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
}));

test('OpenRouter mode: the aliases become OpenRouter’s latest models, unless already set', () => withEnv({ ANTHROPIC_DEFAULT_OPUS_MODEL: 'anthropic/claude-opus-5.5[1m]' }, () => {
  const e = ai.claudeEnv(plugin('openrouter', { 'claude-note-cli-openrouter': 'k' }));
  assert.equal(e.ANTHROPIC_DEFAULT_OPUS_MODEL, 'anthropic/claude-opus-5.5[1m]');
  assert.equal(e.ANTHROPIC_DEFAULT_SONNET_MODEL, '~anthropic/claude-sonnet-latest[1m]');
  assert.equal(e.ANTHROPIC_DEFAULT_HAIKU_MODEL, '~anthropic/claude-haiku-latest[1m]');
  assert.equal(e.ANTHROPIC_DEFAULT_FABLE_MODEL, '~anthropic/claude-fable-latest[1m]');
}));

test('OpenRouter mode: OPENROUTER_API_KEY is used without a saved key; no key at all is an error', () => {
  withEnv({ OPENROUTER_API_KEY: 'sk-or-env' }, () => assert.equal(ai.claudeEnv(plugin('openrouter')).ANTHROPIC_AUTH_TOKEN, 'sk-or-env'));
  withEnv({}, () => assert.throws(() => ai.claudeEnv(plugin('openrouter')), /^Error: key$/));
});

test('Other modes do not touch the base URL or scrub', () => withEnv({}, () => {
  for (const mode of ['auto', 'subscription']) { const e = ai.claudeEnv(plugin(mode)); assert.equal(e.ANTHROPIC_BASE_URL, undefined); assert.equal(e.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, process.env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB); }
}));

test('The description of OpenRouter mode is in every language', () => {
  const { extra } = ai.i18n;
  for (const [lang, s] of Object.entries(extra)) {
    const d = s.split('|').find(x => /ANTHROPIC_DEFAULT_OPUS_MODEL/.test(x));
    assert.ok(d, lang);
    assert.match(d, /OpenRouter/, lang);
  }
});

test('2.33.1: API key mode also keeps the key out of the commands Claude Code runs', () => withEnv({}, () => {
  const e = ai.claudeEnv(plugin('apikey', { 'claude-note-cli-anthropic': 'sk-ant-abc' }));
  assert.equal(e.ANTHROPIC_API_KEY, 'sk-ant-abc');
  assert.equal(e.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
  assert.equal(e.ANTHROPIC_BASE_URL, undefined);
}));
