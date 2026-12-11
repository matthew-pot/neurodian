// Tests for 2.40.0: AI actions can follow the provider of the chat panel (Same as the panel), the default of a new
// install; a vault set up before keeps its provider. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('module');
class Stub { constructor() {} }
const obsidian = new Proxy({}, { get: (t, k) => k === 'getLanguage' ? () => 'en' : k === 'normalizePath' ? s => s : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const ai = require('../main.js').aiInternals;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

test('Same as the panel: the actions run on the panel’s provider, and follow it', () => {
  const p = { s: { provider: 'local', ai: { provider: 'panel' } } };
  assert.equal(ai.aiProvider(p), 'local');
  p.s.provider = 'codex';
  assert.equal(ai.aiProvider(p), 'codex');
  // A provider the actions do not have: Claude Code.
  p.s.provider = 'something';
  assert.equal(ai.aiProvider(p), 'claude');
  // One chosen by hand stays, whatever the panel uses.
  assert.equal(ai.aiProvider({ s: { provider: 'local', ai: { provider: 'claude' } } }), 'claude');
});

test('A new install follows the panel; Claude Code saved before 2.42.0 becomes Same as the panel once', () => {
  assert.equal(ai.aiDefaults.provider, 'panel');
  assert.match(SRC, /if\(!ai\.panel242\)\{ai\.panel242=true;if\(!ai\.provider\|\|ai\.provider==='claude'\)ai\.provider='panel';\}/);
});

test('The choice is in the settings, named after the panel’s provider, in every language', () => {
  assert.match(SRC, /x\.addOption\('panel',T\('providerPanel',\{name:AI_PROVIDER_NAMES\[/);
  for (const [lang, t] of Object.entries(ai.aiText)) assert.match(t.providerPanel || '', /\{name\}/, lang);
});

test('The windows name what the actions really run on', () => {
  const node = () => { const n = { kids: [], text: '', createDiv() { const c = node(); n.kids.push(c); return c; }, createEl(t, o) { const c = node(); c.text = o?.text || ''; n.kids.push(c); return c; }, createSpan(o) { return n.createEl('span', o); }, addEventListener() {}, addClass() {} }; return n; };
  const texts = n => [n.text, ...n.kids.flatMap(texts)].filter(Boolean);
  const root = node();
  ai.aiTuneRow({ s: { provider: 'local', ai: { provider: 'panel' }, models: { local: 'gemma3:1b' } }, t: k => ({ model: 'Model', effort: 'Effort' })[k] || k, modelChoices: {} }, root, 'ai-translate');
  assert.deepEqual(texts(root).slice(0, 2), ['Model (Local LLM)', 'Same as the panel (gemma3:1b)']);
});
