// Tests for 2.39.1: the model of an action's window and menu names the provider the action runs on, which may not be
// the panel's. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;

const node = () => { const n = { kids: [], text: '', createDiv() { const c = node(); n.kids.push(c); return c; }, createEl(t, o) { const c = node(); c.text = o?.text || ''; n.kids.push(c); return c; }, createSpan(o) { return n.createEl('span', o); }, addEventListener() {}, addClass() {} }; return n; };
const texts = n => [n.text, ...n.kids.flatMap(texts)].filter(Boolean);
const plugin = (actions, panel, lang = "en") => ({ lang, s: { provider: panel, ai: { provider: actions }, models: { local: 'gemma3:1b', claude: 'opus' } }, t: k => ({ model: 'Model', effort: 'Effort' })[k] || k, modelChoices: {} });

test('The panel on Local LLM, the actions on Claude Code: the window says Claude Code', () => {
  const root = node();
  ai.aiTuneRow(plugin('claude', 'local'), root, 'ai-prompt');
  const t = texts(root);
  assert.equal(t[0], 'Model (Claude Code)');
  assert.match(t[1], /Opus/);
});

test('The actions on Local LLM: its model, never a Claude one', () => {
  const root = node();
  ai.aiTuneRow(plugin('local', 'local'), root, 'ai-improve');
  const t = texts(root);
  assert.equal(t[0], 'Model (Local LLM)');
  assert.ok(t.every(x => !/Opus|Sonnet|Haiku|Fable/.test(x)), t.join(' | '));
  const titles = [];
  const m = { addItem(f) { const i = { setTitle(x) { titles.push(x); return i; }, setIcon() { return i; }, setSubmenu() { return null; } }; f(i); return m; } };
  ai.aiTuneMenus(plugin('local', 'claude'), m, 'ai-run-instruction');
  assert.match(titles[0], /Local LLM · .*gemma3:1b/);
});

test('Japanese: full-width brackets', () => {
  const root = node();
  ai.aiTuneRow({ ...plugin('local', 'local', 'ja'), t: k => ({ model: 'モデル' })[k] || k }, root, 'ai-prompt');
  assert.equal(texts(root)[0], 'モデル（Local LLM）');
});

// API gateways: the route is named, and the default is what really runs.
const gw = (s) => { ai.gwRename({ gwService: 'openrouter', ...s }); return { s: { gwUrls: {}, ...s }, t: k => ({ model: 'Model', effort: 'Effort', auto: 'Auto' })[k] || k, modelChoices: { openrouter: ['openai/gpt-5.1-codex'], codex: ['gpt-5.5'] } }; };
const row = p => { const root = node(); ai.aiTuneRow(p, root, 'ai-prompt'); return texts(root); };

test('API gateways: the service, Claude Code and Codex through one, and no Auto where there is none', () => {
  try {
    let t = row(gw({ ai: { provider: 'openrouter' }, gwService: 'vercel', models: {} }));
    assert.deepEqual(t.slice(0, 2), ['Model (Vercel AI Gateway)', 'Same as the panel (not set: choose a model)']);
    t = row(gw({ ai: { provider: 'openrouter' }, gwService: 'openrouter', models: {} }));
    assert.deepEqual(t.slice(0, 2), ['Model (OpenRouter)', 'Same as the panel (openrouter/auto)']);
    t = row(gw({ ai: { provider: 'claude' }, claudeAuth: 'openrouter', models: {} }));
    assert.equal(t[0], 'Model (Claude Code → OpenRouter)');
    // Codex through a gateway: the gateway's model and the gateway's names, not Codex's classes.
    t = row(gw({ ai: { provider: 'codex' }, codexAuth: 'gateway', gwService: 'vercel', models: { openrouter: 'openai/gpt-5.1-codex' } }));
    assert.deepEqual(t.slice(0, 4), ['Model (Codex → Vercel AI Gateway)', 'Same as the panel (openai/gpt-5.1-codex)', 'Recommended for this action (openai/gpt-5.1-codex)', 'openai/gpt-5.1-codex']);
    assert.ok(!t.includes('gpt-5.5'));
  } finally { ai.gwRename({ gwService: 'openrouter' }); }
});

test('Codex through a gateway: the model chosen for Codex first, then the gateway’s', () => {
  assert.equal(ai.aiCodexGwModel({ s: { models: { codex: ' my/model ', openrouter: 'gw/model' } } }), 'my/model');
  assert.equal(ai.aiCodexGwModel({ s: { models: { openrouter: 'gw/model' } } }), 'gw/model');
  assert.equal(ai.aiCodexGwModel({ s: { models: {} } }), '');
});
