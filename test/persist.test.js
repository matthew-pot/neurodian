// Tests for Lasting conversations (2.12.18). Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, SuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub, ItemView: Stub, Menu: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  return load.call(this, request, parent, isMain);
};
const main = require('../main.js');
const ps = main.persistInternals;
const patch = main.patchTurn;
const ID = '4f1c2a3b-1111-4222-8333-944455556666';

const turn = (text, id, q, a, session) => {
  const e = { id, user: 'You', question: q, provider: 'Claude Code · Opus 5.5', date: '2026/12/08 14:03 (JST)', answer: null };
  return patch(patch(text, e), { ...e, answer: a, session });
};

test('Lasting conversations: the session is written after the answer, only for a valid id', () => {
  const done = turn('', 't1', 'Q', 'A', { provider: 'claude', id: ID });
  assert.match(done, /<!-- neurodian:t1:complete -->\n<!-- neurodian-session provider=claude id=4f1c2a3b-1111-4222-8333-944455556666 -->\n$/);
  assert.equal(turn('', 't1', 'Q', 'A'), turn('', 't1', 'Q', 'A', null));
  assert.doesNotMatch(turn('', 't1', 'Q', 'A', { provider: 'claude', id: '../../x' }), /neurodian-session/);
  assert.doesNotMatch(turn('', 't1', 'Q', 'A', { provider: 'openrouter', id: ID }), /neurodian-session/);
  // An answer already written is not written again.
  assert.equal(patch(done, { id: 't1', user: 'You', question: 'Q', provider: 'X', answer: 'B', session: { provider: 'codex', id: ID } }), done);
});

test('Lasting conversations: turns and sessions are read back from the note', () => {
  let note = '# Trip\n\nsome text\n';
  note = turn(note, 't1', 'First question', 'First answer\n\nwith two paragraphs', { provider: 'claude', id: ID });
  note = turn(note, 't2', 'Second\n-----\nquestion', 'Second answer', { provider: 'codex', id: 'aaaabbbb-cccc' });
  note += '\n-----\n\n**You**\n\nunanswered\n\n<!-- neurodian:t3:pending -->\n';
  const turns = ps.psTurns(note);
  assert.equal(turns.length, 2);
  assert.deepEqual(turns[0], { user: 'You', question: 'First question', who: 'Claude Code · Opus 5.5', answer: 'First answer\n\nwith two paragraphs' });
  assert.equal(turns[1].question, 'Second\n-----\nquestion');
  assert.deepEqual(ps.psSessions(note).map(s => [s.provider, s.id]), [['claude', ID], ['codex', 'aaaabbbb-cccc']]);
  // Notes written before 1.7.2 and with Windows line ends.
  const old = '-----\n\n**You**\n\nq\n\n=====\n\n**Claude**\n\na\n\n=====\n<!-- claude-note-cli:x:complete -->\n';
  assert.equal(ps.psTurns(old.replace(/\n/g, '\r\n'))[0].answer, 'a');
  // 2.14.1: answers are set off by seven = (=======); a note with turns of both kinds is read whole.
  const both = turn(old, 't9', 'q2', 'b');
  assert.match(both, /\n\n=======\n\n\*\*Claude Code/);
  assert.deepEqual(ps.psTurns(both).map(t => t.answer), ['a', 'b']);
});

test('Lasting conversations: the newest turns that fit are sent, the oldest are said to be left out', () => {
  const turns = Array.from({ length: 10 }, (_, i) => ({ user: 'You', question: 'q' + i, who: 'AI', answer: 'x'.repeat(100) }));
  const p = ps.psPreamble(turns, 'Notes/a.md', 400);
  assert.equal(p.total, 10);
  assert.ok(p.kept >= 1 && p.kept < 10);
  assert.match(p.text, /the \d+ oldest are left out/);
  assert.match(p.text, /q9/);
  assert.doesNotMatch(p.text, /q0\n/);
  assert.match(p.text, /New message:\n$/);
  // One turn larger than the limit is cut, never dropped.
  const big = ps.psRecent([{ user: 'You', question: 'q', who: 'AI', answer: 'y'.repeat(5000) }], 1000);
  assert.equal(big.length, 1);
  assert.ok(big[0].answer.length <= 750);
  assert.deepEqual(ps.psMessages(turns.slice(0, 1)), [{ role: 'user', content: 'q0' }, { role: 'assistant', content: 'x'.repeat(100) }]);
});

test('Lasting conversations: a slash command never takes the turns of the note', () => {
  const c = { preamble: 'P:' };
  const a = { prompt: '/compact' };
  assert.equal(ps.psBeforeSend(c, a), false);
  assert.equal(a.prompt, '/compact');
  const b = { prompt: 'hello' };
  assert.equal(ps.psBeforeSend(c, b), true);
  assert.equal(b.prompt, 'P:hello');
  assert.equal(ps.psBeforeSend({}, { prompt: 'x' }), false);
});

test('Lasting conversations: paths are changed where a path ends, in values and keys, never in hashed records', () => {
  const from = '/Users/a/Vault', to = '/Users/b/Documents/My Notes';
  const lines = [
    { type: 'user', uuid: 'u1', parentUuid: null, sessionId: ID, cwd: from, message: { content: [{ type: 'tool_use', input: { file_path: from + '/note.md' } }] } },
    { type: 'assistant', uuid: 'u2', parentUuid: 'u1', sessionId: ID, cwd: from, text: 'see ' + from + 'Other/x and "' + from + '"' },
    { type: 'file-history-snapshot', snapshot: { trackedFileBackups: { [from + '/note.md']: { v: 1 } } } },
    { type: 'api-request-blob', hash: 'abc', message: { content: from } },
    { type: 'user', uuid: 'u3', parentUuid: 'u2', toolUseResult: { persistedOutputPath: '/h/.claude/projects/-Users-a-Vault/' + ID + '/tool-results/r.txt' } },
  ].map(o => JSON.stringify(o));
  const r = ps.psRelocateJsonl(lines.join('\n') + '\nnot json\n', [[from, to], ['-Users-a-Vault', '-Users-b-Documents-My-Notes']]);
  const out = r.text.split('\n');
  const o0 = JSON.parse(out[0]), o1 = JSON.parse(out[1]), o2 = JSON.parse(out[2]), o4 = JSON.parse(out[4]);
  assert.equal(o0.cwd, to);
  assert.equal(o0.message.content[0].input.file_path, to + '/note.md');
  assert.equal(o1.text, 'see ' + from + 'Other/x and "' + to + '"', '/Users/a/VaultOther is another folder');
  assert.deepEqual(Object.keys(o2.snapshot.trackedFileBackups), [to + '/note.md']);
  assert.equal(out[3], lines[3], 'a hashed record is kept byte for byte');
  assert.equal(o4.toolUseResult.persistedOutputPath, '/h/.claude/projects/-Users-b-Documents-My-Notes/' + ID + '/tool-results/r.txt');
  assert.equal(out[5], 'not json');
  assert.deepEqual([r.opaque, r.bad, r.residual], [1, 1, 0]);
  assert.deepEqual([o0.uuid, o1.parentUuid, o4.parentUuid], ['u1', 'u1', 'u2']);
  // Windows paths end at a backslash too.
  const w = ps.psSub([['C:\\Users\\a\\Vault', 'D:\\V']]);
  assert.equal(w.sub('C:\\Users\\a\\Vault\\n.md C:\\Users\\a\\VaultX'), 'D:\\V\\n.md C:\\Users\\a\\VaultX');
  assert.equal(ps.psSub([[from, from]]).sub(from), from);
});

test('Lasting conversations: sealed sessions open only with their key and unchanged', () => {
  const key = crypto.randomBytes(32), other = crypto.randomBytes(32);
  const files = [{ rel: ID + '.jsonl', data: Buffer.from('{"cwd":"/a"}\n') }, { rel: ID + '/tool-results/r.txt', data: Buffer.from([0, 1, 2]) }];
  const sealed = ps.psSeal(ps.psBundle(ID, '/a', '-a', files), key);
  assert.equal(sealed.subarray(0, 4).toString(), 'NDS1');
  assert.doesNotMatch(sealed.toString('latin1'), /cwd/);
  const b = ps.psUnbundle(ps.psOpen(sealed, key), ID);
  assert.equal(b.root, '/a');
  assert.deepEqual(b.files.map(f => [f.rel, [...f.data]]), files.map(f => [f.rel, [...f.data]]));
  assert.throws(() => ps.psOpen(sealed, other));
  const bad = Buffer.from(sealed); bad[bad.length - 1] ^= 1;
  assert.throws(() => ps.psOpen(bad, key));
  assert.throws(() => ps.psUnbundle(ps.psOpen(sealed, key), 'another-id-1234'));
  assert.throws(() => ps.psOpen(Buffer.from('nope'), key));
});

test('Lasting conversations: a session is written into the project folder of the new place, never outside it', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-ps-'));
  try {
    const fromRoot = '/Users/a/Vault', toRoot = path.join(home, 'Other Vault');
    const src = path.join(home, 'projects', '-Users-a-Vault');
    fs.mkdirSync(path.join(src, ID, 'tool-results'), { recursive: true });
    fs.writeFileSync(path.join(src, ID + '.jsonl'), JSON.stringify({ type: 'user', uuid: 'u1', cwd: fromRoot, sessionId: ID }) + '\n');
    fs.writeFileSync(path.join(src, ID, 'tool-results', 'r.txt'), 'read ' + fromRoot + '/n.md\n');
    fs.writeFileSync(path.join(src, ID, 'tool-results', 'img.bin'), Buffer.from([0, 255, 0]));
    assert.equal(await ps.psFindClaude(home, ID), path.join(src, ID + '.jsonl'));
    assert.equal(await ps.psFindClaude(home, '../../etc/passwd'), null);
    const files = await ps.psReadSession(path.join(src, ID + '.jsonl'));
    assert.deepEqual(files.map(f => f.rel).sort(), [ID + '.jsonl', ID + '/tool-results/img.bin', ID + '/tool-results/r.txt']);
    assert.equal(ps.psRootOf(files[0].data.toString()), fromRoot);
    files.push({ rel: ID + '/../../escape.txt', data: Buffer.from('x') }, { rel: 'other.jsonl', data: Buffer.from('x') });
    const project = await ps.psProjectDir(home, toRoot);
    assert.equal(path.basename(project), ps.psEncodeProject(toRoot));
    const st = await ps.psWriteSession(project, ID, files, [[fromRoot, toRoot], ['-Users-a-Vault', path.basename(project)]]);
    assert.equal(st.residual, 0);
    assert.equal(JSON.parse(fs.readFileSync(path.join(project, ID + '.jsonl'), 'utf8')).cwd, toRoot);
    assert.equal(fs.readFileSync(path.join(project, ID, 'tool-results', 'r.txt'), 'utf8'), 'read ' + toRoot + '/n.md\n');
    assert.deepEqual([...fs.readFileSync(path.join(project, ID, 'tool-results', 'img.bin'))], [0, 255, 0]);
    assert.ok(!fs.existsSync(path.join(home, 'escape.txt')) && !fs.existsSync(path.join(project, 'other.jsonl')));
    assert.deepEqual(fs.readdirSync(project).filter(f => f.startsWith('.neurodian-')), [], 'no temporary folder is left');
    await assert.rejects(ps.psWriteSession(project, ID, files, []), /already there/);
    // A project folder whose name is not the encoded path is learned from a session started there.
    const odd = path.join(home, 'projects', 'renamed-by-cli');
    fs.mkdirSync(odd);
    fs.writeFileSync(path.join(odd, 'x.jsonl'), JSON.stringify({ type: 'user', cwd: '/Some/Where' }) + '\n');
    assert.equal(await ps.psProjectDir(home, '/Some/Where'), odd);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('Lasting conversations: Codex threads are found by their id; the folder setting stays inside the vault', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-cx-'));
  try {
    const d = path.join(home, 'sessions', '2026', '12', '08');
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'rollout-2026-12-08T10-00-00-' + ID + '.jsonl'), '{}\n');
    assert.ok((await ps.psFindCodex(home, ID)).endsWith(ID + '.jsonl'));
    assert.equal(await ps.psFindCodex(home, '0000aaaa-0000'), null);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
  const p = s => ({ _s: { persist: { archive: false, folder: s } } });
  assert.equal(ps.psFolder(p('')), ps.PS_FOLDER);
  assert.equal(ps.psFolder(p('../outside')), ps.PS_FOLDER);
  assert.equal(ps.psFolder(p('/Sessions/kept/')), 'Sessions/kept');
  const q = { _s: {} };
  assert.deepEqual(ps.psS(q), { archive: false, folder: '' });
});
