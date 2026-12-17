// Tests for 2.69.0: opening a note starts a new chat for it. Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
class TFile { constructor(path) { this.path = path; this.basename = path.replace(/\.md$/, ''); this.extension = 'md'; } }
const notices = [];
const obsidian = new Proxy({ getLanguage: () => 'en', normalizePath: s => s, setIcon: () => {}, TFile, Notice: class { constructor(m) { notices.push(m); } } }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, parent, isMain) { return request === 'obsidian' ? obsidian : load.call(this, request, parent, isMain); };
const J = require('../main.js').revjInternals;

const A = new TFile('A.md'), B = new TFile('B.md'), C = new TFile('C.md');
function panel(target = A) {
  const P = {
    _s: { provider: 'claude', models: {}, efforts: {}, history: true, ai: { lang: 'en' } }, lang: 'en', saved: 0, focused: 0,
    save() { this.saved++; }, paint() {}, paintTabs() {}, input: { focus() { P.focused++; } },
    app: { workspace: { getLeavesOfType: () => [] }, vault: { getAbstractFileByPath: x => [A, B, C].find(f => f.path === x) || null } },
  };
  P.s = P._s; P.P = P;
  P.tabs = [J.ndNewSession(P, null, target)]; P.S = P.tabs[0]; P.chatNote = target;
  return P;
}
const talk = (S, at = 1) => { S.chats.set('claude', { rows: [{ kind: 'user' }, { kind: 'reply' }], messages: [], id: 's' + at }); S.sentAt = at; return S; };

test('2.69.0: an empty chat follows the note; one with a conversation stays in its tab and a new one starts', () => {
  const P = panel(), first = P.S;
  assert.equal(J.ndChatOpened(P, B), true);
  assert.equal(P.tabs.length, 1); assert.equal(first.target, B);
  talk(first);
  first.controller = {}; // also while its answer is on its way
  assert.equal(J.ndChatOpened(P, C), true);
  assert.equal(P.tabs.length, 2);
  assert.notEqual(P.S, first); assert.equal(P.S.target, C); assert.ok(J.ndTabFollows(P.S));
  assert.equal(first.target, B); assert.ok(first.controller); assert.equal(first.chats.size, 1);
  assert.equal(P.focused, 0, 'the focus stays in the editor');
  // The new chat, still empty, follows on: no more tabs.
  J.ndChatOpened(P, A);
  assert.equal(P.tabs.length, 2); assert.equal(P.S.target, A);
});

test('2.69.0: the chat stays for its own note, the same note again, and what is not sent yet', () => {
  const P = panel(), S = talk(P.S);
  assert.equal(J.ndChatOpened(P, A), false);
  S.draft = 'half a question'; assert.equal(J.ndChatOpened(P, B), false);
  S.draft = ''; assert.equal(J.ndChatOpened(P, B), false, 'B was already open: only its pane came to the front');
  S.files = [{}]; assert.equal(J.ndChatOpened(P, C), false);
  S.files = []; P.voiceTab = S; assert.equal(J.ndChatOpened(P, B), false);
  P.voiceTab = null; assert.equal(P.S, S); assert.equal(P.tabs.length, 1);
  assert.equal(J.ndChatOpened(P, C), true);
});

test('2.69.0: an empty tab left behind is replaced; /help is not a conversation', () => {
  const P = panel(), S = talk(P.S);
  J.ndChatOpened(P, B);
  const empty = P.S;
  empty.chats.set('claude', { rows: [{ kind: 'system' }], messages: [], id: null });
  assert.ok(J.ndTabFollows(empty));
  P.S = S;
  J.ndChatOpened(P, C);
  assert.equal(P.tabs.length, 2); assert.ok(!P.tabs.includes(empty)); assert.equal(P.S.target, C);
  // A conversation to be continued from a note is one, before its first message.
  assert.equal(J.ndTabFollows({ chats: new Map([['claude', { rows: [{ kind: 'system' }], messages: [], id: null, preamble: 'x' }]]) }), false);
});

test('2.69.0: at eight tabs only a conversation wholly in its note closes, the oldest first', () => {
  const P = panel();
  P.tabs = Array.from({ length: 8 }, (_, i) => talk(J.ndNewSession(P, null, A), i + 1));
  const [named, unlogged, failed, running, oldest] = P.tabs;
  named.name = 'Keep'; unlogged.unlogged = true; failed.failed = true; running.controller = {};
  P.S = P.tabs[7];
  assert.equal(J.ndChatOpened(P, B), true);
  assert.equal(P.tabs.length, 8); assert.ok(!P.tabs.includes(oldest));
  for (const x of [named, unlogged, failed, running]) assert.ok(P.tabs.includes(x));
  // Nothing may close: said once, and the chat in front stays.
  for (const x of P.tabs) { talk(x); x.unlogged = true; }
  const front = P.S; notices.length = 0;
  assert.equal(J.ndChatOpened(P, C), false); assert.equal(J.ndChatOpened(P, new TFile('D.md')), false);
  assert.equal(P.S, front); assert.equal(notices.length, 1);
});

test('2.69.0: at the start, a new chat when another note is open; tabs saved earlier are never closed for room', () => {
  const start = (note, extra) => {
    const P = panel();
    P._s.tabs = [{ id: 'x', provider: 'claude', history: true, target: 'A.md', ids: { claude: { id: 's1' } }, ...extra }];
    J.ndTabsRestore(P, note);
    return P;
  };
  const same = start(A); assert.equal(same.tabs.length, 1); assert.equal(same.S.id, 'x'); assert.equal(same.S.unlogged, true);
  const other = start(B, { unlogged: false });
  assert.equal(other.tabs.length, 2); assert.equal(other.S.target, B); assert.equal(other.tabs[0].unlogged, false);
  J.ndTabsStore(other);
  assert.equal(other._s.tabs[0].unlogged, false); assert.equal(other._s.tabFront, 1);
  assert.equal(start(null).tabs.length, 1);
});

test('2.69.0: back on a note, its conversation comes back, the one sent to last', () => {
  const P = panel(), first = talk(P.S, 1);
  J.ndChatOpened(P, B);
  const empty = P.S;
  first.unread = true;
  assert.equal(J.ndChatOpened(P, A), true);
  assert.equal(P.S, first); assert.equal(first.unread, false);
  assert.ok(!P.tabs.includes(empty), 'the empty chat does not stay behind'); assert.equal(P.focused, 0);
  // Two conversations on A; B has one too.
  const later = talk(J.ndNewSession(P, null, A), 5); P.tabs.unshift(later);
  J.ndChatOpened(P, B); const b = talk(P.S, 3);
  J.ndChatOpened(P, A); assert.equal(P.S, later);
  J.ndChatOpened(P, B); assert.equal(P.S, b);
  assert.equal(P.tabs.length, 3);
  // What is written but not sent keeps its chat; one shown in the editor area is not taken from there.
  b.draft = 'x'; assert.equal(J.ndChatOpened(P, A), false); b.draft = '';
  J.ndChatOpened(P, C); later.panel = {}; first.panel = {};
  J.ndChatOpened(P, A); assert.ok(J.ndTabFollows(P.S)); assert.equal(P.S.target, A);
});

test('2.69.0: a new chat made by hand on a note stays while the note does', () => {
  const P = panel(), first = talk(P.S);
  const made = J.ndNewSession(P, first, A); P.tabs.push(made); P.S = made;
  J.ndChatOpened(P, A);
  assert.equal(P.S, made);
});

test('2.69.0: a conversation written to a note of its own comes back from both notes, also after a restart', () => {
  const P = panel(), S = talk(P.S, 7);
  S.from = A; S.target = S.own = C; P.chatNote = A;
  assert.equal(J.ndChatOpened(P, C), false);
  assert.equal(J.ndChatOpened(P, A), false);
  J.ndChatOpened(P, B); assert.notEqual(P.S, S);
  J.ndTabsStore(P);
  const R = panel(); R.chatNote = undefined; R._s.tabs = JSON.parse(JSON.stringify(P._s.tabs)); R._s.tabFront = P._s.tabFront;
  J.ndTabsRestore(R, A);
  assert.equal(R.S.id, S.id); assert.equal(R.S.from, A); assert.equal(R.S.sentAt, 7);
});
