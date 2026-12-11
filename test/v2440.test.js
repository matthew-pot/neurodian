// Tests for 2.44.0: the catalog of models for the local server, downloaded through Ollama.
// Run: node --test test/*.test.js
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

test('The catalog: names only, no sizes or versions to keep up to date', () => {
  const ids = ai.LOCAL_CATALOG.map(m => m.id);
  for (const id of ['gpt-oss', 'gemma4', 'llama4', 'qwen3.5', 'ministral-3', 'qwen3-coder-next', 'deepseek-r1', 'phi4', 'qwen3', 'nemotron-3-nano', 'qwen2.5-coder', 'qwen3-coder', 'devstral-small-2', 'glm-4.7-flash', 'gemma3', 'llama3.3']) assert.ok(ids.includes(id), id);
  assert.ok(ids.some(i => /plamo-2-translate/i.test(i)) && ids.some(i => /Nemotron-Nano-9B-v2-Japanese/i.test(i)) && ids.some(i => /ELYZA-JP-8B/i.test(i)));
  for (const m of ai.LOCAL_CATALOG) {
    assert.ok(!/:/.test(m.id.replace(/^hf\.co\//, '')), m.id + ': no tag');
    assert.deepEqual(Object.keys(m).sort(), ['id', 'name'], m.id);
  }
  assert.equal(new Set(ids).size, ids.length);
});

test('The lists: the server’s models first, then the catalog’s it lacks, marked', () => {
  const have = ['gemma3:1b', 'qwen3:latest'];
  const c = ai.localChoices(have);
  assert.deepEqual(c.slice(0, 2), have);
  assert.ok(!c.includes('qwen3'), 'qwen3:latest is qwen3');
  assert.ok(c.includes('gemma3'), 'gemma3:1b is not gemma3 (its default)');
  const p = { t: k => ({ localGet: 'to download' })[k] || k, modelChoices: { local: have } };
  assert.equal(ai.localShown(p, 'gpt-oss'), 'GPT-OSS · gpt-oss (to download)');
  assert.equal(ai.localShown(p, 'gemma3:1b'), 'gemma3:1b');
  p.modelChoices.local = [...have, 'gpt-oss:latest'];
  assert.equal(ai.localShown(p, 'gpt-oss'), 'GPT-OSS · gpt-oss');
  assert.equal(ai.ollamaRoot('http://localhost:11434/v1'), 'http://localhost:11434');
});

test('Wired: the panel, the windows and the settings ask Ollama for a missing model', () => {
  assert.match(SRC, /if\(p==='local'\)localEnsure\(this,s\.models\.local\);/);
  assert.match(SRC, /if\(prov==='local' && v\)localEnsure\(p,v\);/);
  assert.match(SRC, /x\.inputEl\.addEventListener\('change',\(\)=>localEnsure\(p,models\[a\.id\]\)\)/);
  assert.match(SRC, /ollamaRoot\(api\.base\)\+'\/api\/pull'/);
});

test('2.45.0: models added by name: in the lists after the server’s, before the catalog’s; kept when downloaded', () => {
  const p = { s: { localAdded: ['gemma4:31b', 'hf.co/x/y-GGUF', 3, ''] }, t: k => ({ localGet: 'to download' })[k] || k, modelChoices: { local: ['qwen3:4b'] } };
  assert.deepEqual(ai.localAdded(p), ['gemma4:31b', 'hf.co/x/y-GGUF']);
  const c = ai.localChoices(['qwen3:4b'], ai.localAdded(p));
  assert.deepEqual(c.slice(0, 3), ['qwen3:4b', 'gemma4:31b', 'hf.co/x/y-GGUF']);
  assert.equal(ai.localShown(p, 'gemma4:31b'), 'gemma4:31b (to download)');
  assert.equal(ai.localShown(p, 'qwen3:4b'), 'qwen3:4b');
  // Any name is offered for download, not only the catalog's; a downloaded one is kept.
  assert.match(SRC, /const m=LOCAL_BY\.get\(id\)\|\|\(id && !AI_TIER_EFFORT\[id\]\?\{name:id,id\}:null\);/);
  assert.match(SRC, /if\(!LOCAL_BY\.has\(m\.id\) && !localAdded\(p\)\.includes\(m\.id\)\)\{p\.s\.localAdded=\[\.\.\.localAdded\(p\),m\.id\];/);
  assert.match(SRC, /setName\(t\('localAdd'\)\)\.setDesc\(t\('localAddDesc'\)\)/);
});

test('2.45.0: API gateways added by name and URL: found, listed before Custom API, no key required', () => {
  const s = { gwService: 'add-k1', gwUrls: {}, gwAdded: [{ id: 'add-k1', name: 'My GW', url: 'https://gw.example.com/v1/' }, { id: 'bad', name: 'x', url: 'y' }] };
  assert.deepEqual(ai.gwAdded(s).map(g => g.id), ['add-k1']);
  const g = ai.gwInfo(s);
  assert.deepEqual([g.id, g.name, g.self, g.added], ['add-k1', 'My GW', true, true]);
  assert.equal(ai.gwBase(s), 'https://gw.example.com/v1');
  s.gwUrls['add-k1'] = 'https://other.example.com/v1';
  assert.equal(ai.gwBase(s), 'https://other.example.com/v1', 'its URL can be changed like the others');
  // A removed one: OpenRouter.
  assert.equal(ai.gwInfo({ gwService: 'add-gone', gwAdded: [] }).id, 'openrouter');
  assert.match(SRC, /all\.splice\(all\.findIndex\(g=>g\.id==='custom'\),0,\.\.\.gwAdded\(s\)\);/);
});

test('2.45.0: speech recognition services added: in cloudVoice and the methods of Transcribe, no key required', () => {
  const s = { voiceAdded: [{ id: 'vadd-a1', name: 'My STT', url: 'http://localhost:8000/v1', model: 'whisper-1' }, { id: 'vadd-b2', name: 'No URL', url: '' }] };
  ai.voiceSync(s);
  assert.deepEqual(ai.cloudVoice['vadd-a1'], { label: 'My STT', secret: 'voice-vadd-a1', model: 'whisper-1', url: 'http://localhost:8000/v1', added: true });
  assert.ok(!ai.cloudVoice['vadd-b2']);
  assert.ok(ai.ND_ENGINES.includes('vadd-a1'));
  assert.equal(ai.voiceNoKey({}, 'vadd-a1'), false);
  // Removed: gone from both, and synced twice it is there once.
  ai.voiceSync(s);
  assert.equal(ai.ND_ENGINES.filter(e => e === 'vadd-a1').length, 1);
  ai.voiceSync({});
  assert.ok(!ai.cloudVoice['vadd-a1'] && !ai.ND_ENGINES.includes('vadd-a1'));
  assert.ok(ai.cloudVoice.openai && ai.ND_ENGINES.includes('openai'), 'the others stay');
  assert.match(SRC, /const url=\/\\\/audio\\\/transcriptions\$\/\.test\(spec\.url\)\?spec\.url:spec\.url\+'\/audio\/transcriptions';/);
});

test('2.45.1: the OpenRouter key is shown only where it is used, or when saved', () => {
  const p = (s, saved = '') => ({ s: { gwService: 'openrouter', ai: { provider: 'claude' }, provider: 'claude', ...s }, app: { secretStorage: { getSecret: n => /openrouter$/.test(n) ? saved : '' } } });
  assert.equal(ai.routerKeyShown(p({})), true, 'OpenRouter is the API gateway');
  assert.equal(ai.routerKeyShown(p({ gwService: 'vercel' })), false);
  assert.equal(ai.routerKeyShown(p({ gwService: 'vercel', claudeAuth: 'openrouter' })), true, 'Claude Code through OpenRouter');
  assert.equal(ai.routerKeyShown(p({ gwService: 'vercel', ai: { provider: 'openrouter' } })), true, 'images go to OpenRouter');
  assert.equal(ai.routerKeyShown(p({ gwService: 'vercel' }, 'sk-or-x')), true, 'a saved key can be seen and cleared');
  assert.match(SRC, /if\(routerKeyShown\(p\)\)\{const k=keyField\(t\('key'\),'openrouter'\);if\(!gw\.router\)k\.setDesc\(t\('routerKeyDesc'\)\);\}/);
});

test('2.45.2: 302.AI among the API gateways of mainland China, after SiliconFlow', () => {
  const g = ai.GATEWAYS.find(x => x.id === '302ai');
  assert.deepEqual(g, { region: 'cn', id: '302ai', name: '302.AI', url: 'https://api.302.ai/v1' });
  assert.deepEqual(ai.GATEWAYS.filter(x => x.region === 'cn').map(x => x.id), ['volcengine', 'alibaba', 'qianfan', 'siliconflow', '302ai']);
  assert.equal(ai.gwInfo({ gwService: '302ai' }).name, '302.AI');
  assert.equal(ai.gwBase({ gwService: '302ai' }), 'https://api.302.ai/v1');
});

test('2.45.2: Write code offers VBA, next to Visual Basic', () => {
  const ids = ai.AI_CODE_LANGS.map(v => v.id);
  assert.equal(ids.indexOf('vba'), ids.indexOf('vbnet') + 1);
  const v = ai.AI_CODE_LANGS.find(x => x.id === 'vba');
  assert.equal(v.cat, 'enterprise');
  assert.equal(v.name, 'VBA');
  assert.ok(!ai.AI_CODE_LANGS.find(x => x.id === 'vbnet').alias.includes('vba'), 'VBA is no longer an alias of Visual Basic');
  assert.match(ai.aiAction('ai-code').buildPrompt('x', {}, 'vba').system, /^Write VBA \(Visual Basic for Applications; for Excel unless/);
});

test('2.45.3: the note open in Obsidian: the editor in front, else the last opened still in a tab, else one in a tab', () => {
  const a = { path: 'A.md', extension: 'md' }, b = { path: 'dir/B.md', extension: 'md' }, pdf = { path: 'x.pdf', extension: 'pdf' };
  const P = (front, tabs, last) => ({ lastNote: last, app: { workspace: { getActiveViewOfType: () => front ? { file: front } : null, getLeavesOfType: () => tabs.map(file => ({ view: { file } })) } } });
  assert.equal(ai.ndOpenNote(P(b, [a, b], a)), b, 'the editor in front');
  assert.equal(ai.ndOpenNote(P(null, [a, b], b)), b, 'the chat in front: the last note opened');
  assert.equal(ai.ndOpenNote(P(null, [a], b)), a, 'the last one was closed: a note in a tab');
  assert.equal(ai.ndOpenNote(P(null, [pdf], null)), null, 'no note open');
});

test('2.45.3: Claude Code and Codex are told the open note, written to a note or not', () => {
  const a = { path: 'dir/A "1".md' }, b = { path: 'B.md' };
  assert.equal(ai.ndNoteLine(null, null), '');
  const off = ai.ndNoteLine(a, null);
  assert.match(off, /^\[Neurodian\] The note the user has open in Obsidian: "dir\/A \\"1\\"\.md" \(relative to the vault/);
  assert.ok(off.endsWith('\n\n') && !/writes this conversation/.test(off));
  assert.match(ai.ndNoteLine(a, a), / Neurodian writes this conversation into it\.\n\n$/);
  assert.match(ai.ndNoteLine(a, b), / Neurodian writes this conversation into "B\.md"\.\n\n$/);
  assert.match(SRC, /if\(!isDirect\(provider\) && !\/\^\\\/\/\.test\(text\)\)ctx\.prompt=ndNoteLine\(ndOpenNote\(this\),log\?target:null\)\+ctx\.prompt;/);
  assert.match(SRC, /on\('file-open',f=>\{if\(f instanceof TFile && f\.extension==='md'\)this\.lastNote=f;/);
});
