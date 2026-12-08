// Tests for the speech recognition services of 2.19.0 (XV in main.js), against stand-ins of their HTTP and
// WebSocket APIs built from the official documents. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const main = require('../main.js');
const ai = main.aiInternals;

// A 16 kHz WAV of the given seconds (silence), as wave() makes it.
function wav(sec) {
  const n = Math.round(sec * 16000), b = Buffer.alloc(44 + 2 * n);
  b.write('RIFF'); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40);
  return b;
}
const secrets = { amivoice: 'AK', daglo: 'DK', sarvam: 'SK', volcengine: 'VK', 'xfyun-key': 'XK', 'xfyun-appid': 'APP', 'xfyun-secret': 'XS', clova: 'CK', 'clova-url': 'https://clovaspeech-gw.ncloud.com/external/v1/1/abc/', amberscript: 'BK', happyscribe: 'HK', deepl: 'LK' };
const plugin = { app: { secretStorage: { getSecret: k => secrets[k.replace(/^claude-note-cli-/, '')] || '' } }, s: { voiceModels: {} } };
const sig = () => new AbortController().signal;
const text = async (o) => Buffer.from(o.body).toString('latin1');
function serve(routes) {
  const seen = [];
  obsidian.requestUrl = async o => {
    seen.push(o);
    for (const [re, fn] of routes) if (re.test(o.url)) { const r = await fn(o, seen); return { status: 200, headers: {}, ...r, json: r.json, text: r.text ?? JSON.stringify(r.json ?? '') }; }
    return { status: 404, json: { message: 'no route' }, text: 'no route' };
  };
  return seen;
}
const fast = async f => { const st = global.setTimeout; global.setTimeout = (fn, ms, ...a) => st(fn, 0, ...a); try { return await f(); } finally { global.setTimeout = st; } };

test('xvParts: WAVs of at most the given seconds, each with a valid header', () => {
  const parts = ai.xvParts(wav(65), 29);
  assert.equal(parts.length, 3);
  for (const p of parts) { assert.equal(p.toString('latin1', 0, 4), 'RIFF'); assert.equal(p.readUInt32LE(40), p.length - 44); assert.equal(p.readUInt32LE(4), p.length - 8); }
  assert.deepEqual(parts.map(p => (p.length - 44) / 32000), [29, 29, 7]);
  assert.equal(ai.xvParts(wav(0), 29).length, 1, 'empty audio is one part');
});

test('AmiVoice: sync multipart without logs, the engine of the language, d before a; parts of 4 minutes', async () => {
  const seen = serve([[/amivoice\.com\/v1\/nolog\/recognize$/, () => ({ json: { text: 'こんにちは。', code: '', message: '' } })]]);
  assert.equal(await ai.xvTranscribe(plugin, 'amivoice', wav(300), 'ja', 'ja-JP', 'AK', sig()), 'こんにちは。こんにちは。');
  assert.equal(seen.length, 2);
  assert.equal(seen[0].headers.Authorization, 'Bearer AK');
  const body = await text(seen[0]);
  assert.ok(body.indexOf('name="d"') < body.indexOf('name="a"'), 'the audio is the last part');
  assert.match(body, /name="d"\r\n\r\ngrammarFileNames=-a-general\r\n/);
  serve([[/amivoice/, () => ({ json: { text: '', code: '-', message: 'received illegal service authorization' } })]]);
  await assert.rejects(ai.xvTranscribe(plugin, 'amivoice', wav(1), 'en', 'en', 'AK', sig()), /AmiVoice -: received illegal/);
  serve([[/amivoice/, () => ({ json: { text: '', code: 'o', message: 'no speech' } })]]);
  assert.equal(await ai.xvTranscribe(plugin, 'amivoice', wav(1), 'en', 'en', 'AK', sig()), '', 'no speech is no text');
});

test('Daglo: an async job with the language in sttConfig, polled until transcribed', async () => {
  let polls = 0;
  const seen = serve([
    [/async\/transcripts$/, () => ({ json: { rid: 'r1' } })],
    [/async\/transcripts\/r1$/, () => (++polls < 2 ? { json: { status: 'transcribing' } } : { json: { status: 'transcribed', sttResults: [{ transcript: '一行目' }, { transcript: '二行目' }] } })],
  ]);
  assert.equal(await fast(() => ai.xvTranscribe(plugin, 'daglo', wav(2), 'ja', 'ja-JP', 'DK', sig())), '一行目\n二行目');
  assert.equal(seen[0].headers.Authorization, 'Bearer DK');
  assert.match(await text(seen[0]), /name="sttConfig"\r\n\r\n\{"language":"ja-JP"\}/);
  serve([[/async\/transcripts$/, () => ({ json: { rid: 'r2' } })], [/r2$/, () => ({ json: { status: 'file_error', message: 'bad file' } })]]);
  await assert.rejects(fast(() => ai.xvTranscribe(plugin, 'daglo', wav(1), 'ko', 'ko', 'DK', sig())), /Daglo file_error: bad file/);
});

test('Sarvam AI: api-subscription-key, saaras:v4, Indian language codes or unknown, parts of 29 seconds', async () => {
  const seen = serve([[/api\.sarvam\.ai\/speech-to-text$/, () => ({ json: { request_id: 'x', transcript: 'नमस्ते', language_code: 'hi-IN' } })]]);
  assert.equal(await ai.xvTranscribe(plugin, 'sarvam', wav(40), 'hi', 'hi-IN', 'SK', sig()), 'नमस्ते नमस्ते');
  assert.equal(seen[0].headers['api-subscription-key'], 'SK');
  const body = await text(seen[0]);
  for (const [k, v] of [['model', 'saaras:v4'], ['mode', 'transcribe'], ['language_code', 'hi-IN']]) assert.match(body, new RegExp('name="' + k + '"\r\n\r\n' + v + '\r\n'));
  await ai.xvTranscribe(plugin, 'sarvam', wav(1), 'ja', 'ja-JP', 'SK', sig());
  assert.match(await text(seen.at(-1)), /name="language_code"\r\n\r\nunknown\r\n/);
  await ai.xvTranscribe(plugin, 'sarvam', wav(1), 'or', 'or-IN', 'SK', sig());
  assert.match(await text(seen.at(-1)), /name="language_code"\r\n\r\nod-IN\r\n/, 'Odia is od-IN');
});

test('Doubao (Volcengine): flash recognition with base64 WAV; the status is read from the headers', async () => {
  const seen = serve([[/recognize\/flash$/, () => ({ headers: { 'X-Api-Status-Code': '20000000' }, json: { audio_info: { duration: 1000 }, result: { text: '你好。' } } })]]);
  assert.equal(await ai.xvTranscribe(plugin, 'doubao', wav(1), 'zh', 'zh-CN', 'VK', sig()), '你好。');
  const h = seen[0].headers, body = JSON.parse(seen[0].body);
  assert.equal(h['X-Api-Key'], 'VK'); assert.equal(h['X-Api-Resource-Id'], 'volc.bigasr.auc_turbo'); assert.equal(h['X-Api-Sequence'], '-1');
  assert.match(h['X-Api-Request-Id'], /^[0-9a-f-]{36}$/);
  assert.equal(Buffer.from(body.audio.data, 'base64').toString('latin1', 0, 4), 'RIFF');
  assert.equal(body.request.model_name, 'bigmodel');
  serve([[/flash/, () => ({ headers: { 'x-api-status-code': '20000003' }, json: {} })]]);
  assert.equal(await ai.xvTranscribe(plugin, 'doubao', wav(1), 'zh', 'zh', 'VK', sig()), '', 'silence');
  serve([[/flash/, () => ({ headers: { 'x-api-status-code': '45000151', 'x-api-message': 'invalid audio format' }, json: {} })]]);
  await assert.rejects(ai.xvTranscribe(plugin, 'doubao', wav(1), 'zh', 'zh', 'VK', sig()), /Doubao 45000151: invalid audio format/);
});

// A stand-in WebSocket: the test's server(ws, message) answers what the client sends.
function fakeSocket(server) {
  const made = [];
  global.WebSocket = class {
    constructor(url) { this.url = url; this.sent = []; made.push(this); setImmediate(() => this.onopen?.()); }
    send(d) { this.sent.push(JSON.parse(d)); server(this, this.sent.at(-1)); }
    reply(j) { setImmediate(() => this.onmessage?.({ data: JSON.stringify(j) })); }
    close() { this.closed = true; }
  };
  return made;
}

test('iFlytek: a signed WebSocket URL, PCM frames in base64, the words of the results joined', async () => {
  const made = fakeSocket((ws, m) => {
    if (m.data.status === 0) ws.reply({ code: 0, data: { status: 1, result: { ws: [{ cw: [{ w: '你好' }] }] } } });
    if (m.data.status === 2) ws.reply({ code: 0, data: { status: 2, result: { ws: [{ cw: [{ w: '。' }] }] } } });
  });
  try {
    assert.equal(await fast(() => ai.xvTranscribe(plugin, 'iflytek', wav(0.2), 'zh', 'zh-CN', 'XK', sig())), '你好。');
    const u = new URL(made[0].url);
    assert.equal(u.origin + u.pathname, 'wss://iat-api.xfyun.cn/v2/iat');
    const date = u.searchParams.get('date'), auth = Buffer.from(u.searchParams.get('authorization'), 'base64').toString();
    const hmac = require('crypto').createHmac('sha256', 'XS').update('host: iat-api.xfyun.cn\ndate: ' + date + '\nGET /v2/iat HTTP/1.1').digest('base64');
    assert.equal(auth, 'api_key="XK", algorithm="hmac-sha256", headers="host date request-line", signature="' + hmac + '"');
    const first = made[0].sent[0];
    assert.deepEqual(first.common, { app_id: 'APP' });
    assert.equal(first.business.language, 'zh_cn');
    assert.equal(first.data.format, 'audio/L16;rate=16000');
    assert.equal(Buffer.from(first.data.audio, 'base64').length, 1280);
    assert.equal(made[0].sent.at(-1).data.status, 2);
    assert.equal(made[0].sent.reduce((n, m) => n + Buffer.from(m.data.audio, 'base64').length, 0), 0.2 * 32000, 'all the audio is sent');
    fakeSocket(ws => ws.reply({ code: 10165, message: 'invalid handle' }));
    await assert.rejects(fast(() => ai.xvTranscribe(plugin, 'iflytek', wav(0.1), 'en', 'en', 'XK', sig())), /iFlytek 10165: invalid handle/);
    await assert.rejects(ai.xvTranscribe(plugin, 'iflytek', wav(0.1), 'ja', 'ja-JP', 'XK', sig()), /iFlytek: ja-JP/);
  } finally { delete global.WebSocket; }
});

test('CLOVA Speech: sync upload to the Invoke URL with media and params', async () => {
  const seen = serve([[/\/external\/v1\/1\/abc\/recognizer\/upload$/, () => ({ json: { result: 'COMPLETED', text: '안녕하세요' } })]]);
  assert.equal(await ai.xvTranscribe(plugin, 'clova', wav(1), 'ko', 'ko-KR', 'CK', sig()), '안녕하세요');
  assert.equal(seen[0].headers['X-CLOVASPEECH-API-KEY'], 'CK');
  const body = await text(seen[0]);
  assert.match(body, /name="media"; filename="audio\.wav"/);
  const params = JSON.parse(body.match(/name="params"\r\n\r\n(.*)\r\n/)[1]);
  assert.equal(params.language, 'ko-KR'); assert.equal(params.completion, 'sync');
  await ai.xvTranscribe(plugin, 'clova', wav(1), 'zh', 'zh-TW', 'CK', sig());
  assert.equal(JSON.parse((await text(seen.at(-1))).match(/name="params"\r\n\r\n(.*)\r\n/)[1]).language, 'zh-tw');
});

test('Amberscript: upload with apiKey, poll the status, export plain text', async () => {
  let polls = 0;
  const seen = serve([
    [/jobs\/upload-media\?/, () => ({ json: { jobStatus: { jobId: 'J1', status: 'OPEN' } } })],
    [/jobs\/status\?/, () => ({ json: { jobStatus: { jobId: 'J1', status: ++polls < 2 ? 'OPEN' : 'DONE' } } })],
    [/jobs\/export-txt\?/, () => ({ text: 'Hello there.\n' })],
  ]);
  assert.equal(await fast(() => ai.xvTranscribe(plugin, 'amberscript', wav(1), 'en', 'en-US', 'BK', sig())), 'Hello there.');
  const up = new URL(seen[0].url);
  assert.equal(up.searchParams.get('apiKey'), 'BK'); assert.equal(up.searchParams.get('language'), 'en'); assert.equal(up.searchParams.get('jobType'), 'direct');
  assert.match(await text(seen[0]), /name="file"; filename="audio\.wav"/);
  const ex = new URL(seen.at(-1).url);
  assert.equal(ex.searchParams.get('jobId'), 'J1'); assert.equal(ex.searchParams.get('includeTimestamps'), 'false');
});

test('Happy Scribe: organization, signed upload, order, export, download', async () => {
  let order = 0, exp = 0;
  const seen = serve([
    [/\/organizations$/, () => ({ json: { results: [{ id: 'org1' }] } })],
    [/\/uploads\/new\?filename=/, () => ({ json: { signedUrl: 'https://s3.example/put?sig=1' } })],
    [/s3\.example/, () => ({ json: {} })],
    [/\/orders$/, () => ({ json: { id: 'o1', state: 'submitted' } })],
    [/\/orders\/o1$/, () => ({ json: ++order < 2 ? { state: 'submitted' } : { state: 'fulfilled', transcriptions: [{ id: 't1' }] } })],
    [/\/exports$/, () => ({ json: { id: 'e1', state: 'pending' } })],
    [/\/exports\/e1$/, () => ({ json: ++exp < 2 ? { state: 'processing' } : { state: 'ready', download_link: 'https://dl.example/t.txt' } })],
    [/dl\.example/, () => ({ text: 'こんにちは。\n' })],
  ]);
  assert.equal(await fast(() => ai.xvTranscribe(plugin, 'happyscribe', wav(1), 'ja', 'ja', 'HK', sig())), 'こんにちは。');
  assert.equal(seen[0].headers.Authorization, 'Bearer HK');
  const put = seen.find(o => /s3\.example/.test(o.url));
  assert.equal(put.method, 'PUT'); assert.equal(Buffer.from(put.body).toString('latin1', 0, 4), 'RIFF');
  const o = JSON.parse(seen.find(o => /\/orders$/.test(o.url)).body).order;
  assert.equal(o.url, 'https://s3.example/put?sig=1'); assert.equal(o.language, 'ja-JP'); assert.equal(o.organization_id, 'org1'); assert.equal(o.confirm, true);
  assert.deepEqual(JSON.parse(seen.find(o => /\/exports$/.test(o.url)).body).export.transcription_ids, ['t1']);
  serve([[/\/organizations$/, () => ({ json: [{ id: 7 }] })], [/uploads/, () => ({ json: { signedUrl: 'https://s3.example/x' } })], [/s3/, () => ({ json: {} })],
    [/\/orders$/, () => ({ json: { id: 'o2' } })], [/\/orders\/o2$/, () => ({ json: { state: 'locked' } })]]);
  await assert.rejects(fast(() => ai.xvTranscribe(plugin, 'happyscribe', wav(1), 'en', 'en-US', 'HK', sig())), /Happy Scribe: locked/);
});

test('DeepL Voice: a session, then PCM chunks over the WebSocket and the concluded segments', async () => {
  const seen = serve([[/v3\/voice\/realtime$/, () => ({ json: { session_id: 's', streaming_url: 'wss://api.deepl.com/v3/voice/realtime/connect', token: 'T/1' } })]]);
  const made = fakeSocket((ws, m) => {
    if (m.source_media_chunk && ws.sent.length === 1) ws.reply({ source_transcript_update: { concluded: [{ text: 'Guten' }], tentative: [{ text: 'Tag' }] } });
    if (m.end_of_source_media) { ws.reply({ source_transcript_update: { concluded: [{ text: 'Tag.' }], tentative: [] } }); setImmediate(() => ws.reply({ end_of_stream: {} })); }
  });
  try {
    assert.equal(await fast(() => ai.xvTranscribe(plugin, 'deepl', wav(0.6), 'de', 'de-DE', 'LK', sig())), 'Guten Tag.');
    assert.equal(seen[0].headers.Authorization, 'DeepL-Auth-Key LK');
    const s = JSON.parse(seen[0].body);
    assert.equal(s.source_media_content_type, 'audio/pcm;encoding=s16le;rate=16000'); assert.equal(s.source_language, 'de'); assert.deepEqual(s.target_languages, []);
    assert.equal(made[0].url, 'wss://api.deepl.com/v3/voice/realtime/connect?token=T%2F1');
    const chunks = made[0].sent.filter(m => m.source_media_chunk);
    assert.equal(chunks.length, 3); assert.ok(chunks.every(c => Buffer.from(c.source_media_chunk.data, 'base64').length <= 8000));
  } finally { delete global.WebSocket; }
});

test('every service is listed for files, with a part length, a speed and a settings text in every language', () => {
  const xv = Object.keys(ai.XV);
  assert.deepEqual(xv, ['amivoice', 'daglo', 'sarvam', 'doubao', 'iflytek', 'clova', 'amberscript', 'happyscribe', 'deepl']);
  for (const k of xv) { assert.ok(ai.ND_ENGINES.includes(k), k); assert.ok(ai.ND_VOICE_PART[k] > 0, k); }
  const ND_TEXT = require('fs').readFileSync(require('path').join(__dirname, '../tools/text/aiTextVoiceMore.json'), 'utf8');
  const t = JSON.parse(ND_TEXT);
  assert.equal(Object.keys(t).length, 15);
  for (const lang of Object.keys(t)) for (const k of xv) assert.ok(t[lang]['xv_' + k], lang + ' ' + k);
});

test('an error the API gives as a string is shown as it is (Happy Scribe)', async () => {
  obsidian.requestUrl = async () => ({ status: 401, json: { error: 'Invalid API key.', status: 401 }, text: '{}' });
  await assert.rejects(ai.xvTranscribe(plugin, 'happyscribe', wav(1), 'en', 'en', 'HK', sig()), /Happy Scribe 401: Invalid API key\./);
});

test('voiceSort (2.19.1): the default first (Apple Speech on macOS, Wispr Flow elsewhere), the others in alphabetical order whatever their case', () => {
  const list = [['whisper', 'whisper.cpp'], ['openai', 'OpenAI'], ['amberscript', 'Amberscript'], ['wispr', 'Wispr Flow']];
  assert.deepEqual(ai.voiceSort(list, 'wispr').map(x => x[0]), ['wispr', 'amberscript', 'openai', 'whisper']);
  const plat = Object.getOwnPropertyDescriptor(process, 'platform');
  try {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    assert.equal(ai.voiceDefault({}), 'wispr', 'Wispr Flow on Windows and Linux');
    assert.equal(ai.voiceDefault({ voiceModel: '/m/ggml-base.bin' }), 'whisper', 'a whisper.cpp set up before stays');
    assert.equal(ai.voiceSort(list)[0][0], 'wispr');
    // Obsidian in Simplified Chinese: iFlytek; Traditional Chinese keeps Wispr Flow.
    const lang = obsidian.getLanguage;
    try {
      obsidian.getLanguage = () => 'zh';
      assert.equal(ai.voiceDefault({}), 'iflytek');
      assert.equal(ai.voiceSort([...list, ['iflytek', 'iFlytek (xfyun)']])[0][0], 'iflytek');
      assert.equal(ai.voiceDefault({ voiceModel: 'x' }), 'whisper');
      obsidian.getLanguage = () => 'zh-TW';
      assert.equal(ai.voiceDefault({}), 'wispr');
      Object.defineProperty(process, 'platform', { value: 'darwin' });
      obsidian.getLanguage = () => 'zh';
      assert.equal(ai.voiceDefault({}), 'mac', 'macOS keeps Apple Speech');
      Object.defineProperty(process, 'platform', { value: 'win32' });
    } finally { obsidian.getLanguage = lang; }
    Object.defineProperty(process, 'platform', { value: 'darwin' });
    assert.equal(ai.voiceDefault({ voiceModel: 'x' }), 'mac');
  } finally { Object.defineProperty(process, 'platform', plat); }
  const sorted = ai.voiceSort([['whisper', 'whisper.cpp'], ['openai', 'OpenAI'], ['mac', 'macOS: Apple Speech'], ['amivoice', 'AmiVoice'], ['amberscript', 'Amberscript'], ['iflytek', 'iFlytek (xfyun)'], ['deepl', 'DeepL Voice'], ['deepgram', 'Deepgram'], ['wispr', 'Wispr Flow'], ['superwhisper', 'Superwhisper (app)']], 'mac');
  assert.deepEqual(sorted.map(x => x[0]), ['mac', 'amberscript', 'amivoice', 'deepgram', 'deepl', 'iflytek', 'openai', 'superwhisper', 'whisper', 'wispr']);
});

test('VoiceInk (2.19.1): the microphone runs the shortcut that toggles its recorder, twice to stop', async () => {
  const cp = require('child_process'), saved = cp.execFile, calls = [];
  cp.execFile = (f, args, o, cb) => { calls.push([f, ...args]); (cb || o)(null); };
  try {
    const P = { repaintAll() {} }, focus = [];
    const view = { voiceEngine: () => 'voiceink', P, S: {}, input: { focus: () => focus.push(1) }, s: { voiceInkShortcut: 'My VI' } };
    await main.prototype.voice.call(view);
    assert.equal(view.extVoice, 'voiceink'); assert.equal(view.voicePhase, 'recording');
    await main.prototype.voice.call(view);
    assert.equal(view.extVoice, false); assert.equal(view.voicePhase, null);
    assert.deepEqual(calls, [['/usr/bin/shortcuts', 'run', 'My VI'], ['/usr/bin/shortcuts', 'run', 'My VI']]);
    assert.equal(focus.length, 2);
    calls.length = 0; delete view.s.voiceInkShortcut;
    await main.prototype.voice.call(view);
    assert.deepEqual(calls[0], ['/usr/bin/shortcuts', 'run', 'VoiceInk Toggle'], 'the default name');
  } finally { cp.execFile = saved; }
  assert.equal(ai.ndFileEngine ? ai.ndFileEngine({ voiceEngine: () => 'voiceink', s: {} }) : 'mac', process.platform === 'darwin' ? 'mac' : 'wispr');
});
