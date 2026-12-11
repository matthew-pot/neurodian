// Tests for 2.38.0: Automatic sign-in for Claude Code and Codex: the subscription first, then an API key saved in
// Neurodian, then the environment's; an API gateway never by itself. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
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
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

test('Claude Code: the subscription first, even with a key in the environment', () => {
  const sub = { loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty' };
  assert.deepEqual(ai.claudeAuthPick(sub, 'saved', 'env'), { mode: 'subscription' });
  // Not signed in: the key saved in Neurodian, then the environment's.
  const out = { loggedIn: false, apiProvider: 'firstParty' };
  assert.deepEqual(ai.claudeAuthPick(out, 'saved', 'env'), { mode: 'apikey' });
  assert.deepEqual(ai.claudeAuthPick(out, '', 'env'), { mode: 'apikey', env: 'ANTHROPIC_API_KEY' });
  // Signed in another way (a Console key Claude Code keeps), or Bedrock and Vertex: Claude Code decides.
  assert.deepEqual(ai.claudeAuthPick({ loggedIn: true, authMethod: 'console', apiProvider: 'firstParty' }, '', ''), { mode: 'own' });
  assert.deepEqual(ai.claudeAuthPick({ loggedIn: true, authMethod: 'claude.ai', apiProvider: 'bedrock' }, 'saved', ''), { mode: 'own' });
  assert.deepEqual(ai.claudeAuthPick(out, '', ''), { mode: 'none' });
  // No answer from claude (not installed): a key if there is one.
  assert.deepEqual(ai.claudeAuthPick(null, 'saved', ''), { mode: 'apikey' });
});

test('Codex: the ChatGPT sign-in first, then the keys', () => {
  assert.deepEqual(ai.codexAuthPick('Logged in using ChatGPT', 'saved', 'env'), { mode: 'login' });
  assert.deepEqual(ai.codexAuthPick('Not logged in', 'saved', 'env'), { mode: 'apikey' });
  assert.deepEqual(ai.codexAuthPick('Not logged in', '', 'env'), { mode: 'apikey', env: 'OPENAI_API_KEY' });
  // A key Codex keeps itself is used when no key is given here.
  assert.deepEqual(ai.codexAuthPick('Logged in using an API key - sk-***', '', ''), { mode: 'own' });
  assert.deepEqual(ai.codexAuthPick('Not logged in', '', ''), { mode: 'none' });
});

const plugin = (claudeAuth, codexAuth, found, secrets = {}) => ({
  s: { claudeAuth, codexAuth, claude: '', codex: '' }, authAuto: found,
  app: { secretStorage: { getSecret: n => secrets[n.replace(/^(claude-)?note-cli-/, '')] || '', setSecret() {} } }, t: k => k,
});

test('Automatic in use: the subscription takes the environment’s key away; an API key is given with the scrub', () => {
  const was = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = 'sk-ant-env';
  try {
    const sub = ai.claudeEnv(plugin('auto', 'auto', { claude: { mode: 'subscription' } }));
    assert.equal(sub.ANTHROPIC_API_KEY, undefined);
    const key = ai.claudeEnv(plugin('auto', 'auto', { claude: { mode: 'apikey' } }, { anthropic: 'sk-ant-saved' }));
    assert.equal(key.ANTHROPIC_API_KEY, 'sk-ant-saved');
    assert.equal(key.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
    // Not known yet, or the program's own sign-in: the environment as it is, as before 2.38.0.
    assert.equal(ai.claudeEnv(plugin('auto', 'auto', null)).ANTHROPIC_API_KEY, 'sk-ant-env');
    assert.equal(ai.claudeEnv(plugin('auto', 'auto', { claude: { mode: 'own' } })).ANTHROPIC_API_KEY, 'sk-ant-env');
    // A way chosen by hand is kept.
    assert.equal(ai.claudeMode(plugin('apikey', 'auto', { claude: { mode: 'subscription' } })), 'apikey');
  } finally { if (was == null) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = was; }
});

test('Codex on Automatic: the ChatGPT sign-in unless a key is what was found; never the API gateway', () => {
  assert.equal(ai.codexMode(plugin('auto', 'auto', null)), 'login');
  assert.equal(ai.codexMode(plugin('auto', 'auto', { codex: { mode: 'login' } })), 'login');
  assert.equal(ai.codexMode(plugin('auto', 'auto', { codex: { mode: 'apikey' } })), 'apikey');
  assert.equal(ai.codexMode(plugin('auto', 'auto', { codex: { mode: 'none' } })), 'login');
  assert.equal(ai.codexMode(plugin('auto', 'gateway', { codex: { mode: 'login' } })), 'gateway');
  for (const f of ['subscription', 'apikey', 'own', 'none']) assert.notEqual(ai.claudeMode(plugin('auto', 'auto', { claude: { mode: f } })), 'openrouter');
});

test('Codex’s ChatGPT sign-in becomes Automatic once, and new settings start on Automatic', () => {
  assert.match(SRC, /codexAuth:'auto'/);
  assert.match(SRC, /if\(this\.s\.codexAuth==='login'\)this\.s\.codexAuth='auto';/);
  // The programs are asked once the plugin has started.
  assert.match(SRC, /window\.setTimeout\(\(\)=>\{if\(!this\.dead\)authRefresh\(this,true\);\},3000\);/);
});

test('The new strings are in every language, with their placeholders', () => {
  const { extra } = ai.i18n;
  for (const [lang, s] of Object.entries(extra)) {
    const a = s.split('|');
    assert.ok(a.some(x => /\{sub\}/.test(x)), lang);
    assert.ok(a.some(x => /\{mode\}/.test(x)), lang);
    assert.ok(a.some(x => /\{cmd\}/.test(x)), lang);
  }
});
