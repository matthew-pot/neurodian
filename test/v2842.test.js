'use strict';
// 2.84.2: text written while an input method is composing left the editor composing for good, and Live Preview then
// drew nothing of the note. A result waits for the composition, and one left behind is ended.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const path = require('node:path');
const fs = require('node:fs');

class Stub { constructor() {} }
const obsidian = new Proxy({ normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {} }, { get: (t, k) => (k in t ? t[k] : Stub) });
let handlers, listener;
const view = { EditorView: { domEventHandlers: h => (handlers = h, 'h'), updateListener: { of: f => (listener = f, 'l') } } };
const load = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'obsidian') return obsidian;
  if (request === '@codemirror/view') return view;
  return load.call(this, request, ...rest);
};
const { ND_IME, ndImeWait, ndImeEnd, ndImeExtension } = require('../main.js').aiInternals;
Object.assign(ND_IME, { idle: 60, wait: 120, most: 400, step: 5 });
ndImeExtension();
Module._load = load;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// An editor as the guard sees it; like CodeMirror, it stops composing on compositionend.
function editor({ focused = true, composing = true } = {}) {
  const v = { composing, ended: 0, dom: { isConnected: true }, root: { activeElement: null } };
  v.contentDOM = {
    ownerDocument: { defaultView: { CompositionEvent: class { constructor(type) { this.type = type; } } } },
    dispatchEvent(e) { assert.equal(e.type, 'compositionend'); v.ended++; v.composing = false; },
  };
  v.focus = on => { v.root.activeElement = on ? v.contentDOM : {}; };
  v.focus(focused);
  return v;
}
const change = (v, event) => listener({ docChanged: true, view: v, transactions: [{ docChanged: true, isUserEvent: e => event === e || event.startsWith(e + '.') }] });

test('2.84.2: a result is written at once when nothing is being composed, or no editor is open', async () => {
  const v = editor({ composing: false }), t = Date.now();
  await ndImeWait(v); await ndImeWait(null);
  assert.ok(Date.now() - t < 40);
  assert.equal(v.ended, 0);
});

test('2.84.2: a result waits for the word being composed, and does not end it', async () => {
  const v = editor();
  handlers.compositionstart({}, v);
  let done = false;
  const wait = ndImeWait(v).then(() => { done = true; });
  await sleep(40);
  assert.equal(done, false);
  v.composing = false;
  await wait;
  assert.equal(v.ended, 0);
});

test('2.84.2: a composition left behind does not hold a result back', async () => {
  const away = editor({ focused: false });
  await ndImeWait(away);
  assert.equal(away.ended, 1);
  const quiet = editor(), t = Date.now();
  handlers.compositionupdate({}, quiet);
  await ndImeWait(quiet);
  assert.equal(quiet.ended, 1);
  assert.ok(Date.now() - t >= 100);
});

test('2.84.2: composing without a pause does not hold a result back for ever', async () => {
  const v = editor();
  handlers.compositionstart({}, v);
  const keys = setInterval(() => handlers.compositionupdate({}, v), 20), t = Date.now();
  await ndImeWait(v);
  clearInterval(keys);
  assert.equal(v.ended, 1);
  assert.ok(Date.now() - t >= 390);
});

test('2.84.2: after a change that is not typing, a composition nobody is in is ended', async () => {
  const away = editor({ focused: false });
  change(away, 'input');
  await sleep(20);
  assert.equal(away.ended, 1);
  const here = editor();
  handlers.compositionupdate({}, here);
  change(here, 'undo');
  await sleep(20);
  assert.equal(here.ended, 0);
  await sleep(90);
  assert.equal(here.ended, 1);
});

test('2.84.2: typing itself never ends a composition', async () => {
  const v = editor();
  change(v, 'input.type.compose');
  await sleep(90);
  assert.equal(v.ended, 0);
});

test('2.84.2: leaving the editor ends a composition, switching to another app does not', async () => {
  const away = editor(), app = editor();
  handlers.blur({}, away); away.focus(false);
  handlers.blur({}, app);
  await sleep(90);
  assert.equal(away.ended, 1);
  assert.equal(app.ended, 0);
});

test('2.84.2: a closed editor is left alone', () => {
  const v = editor(); v.dom.isConnected = false;
  ndImeEnd(v);
  assert.equal(v.ended, 0);
});

test('2.84.2: every function that writes a result waits first, and looks up the editor after the wait', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  for (const name of ['aiWrite', 'aiWriteNear', 'aiApplyEdits']) {
    const at = src.indexOf('async function ' + name + '('), body = src.slice(at, src.indexOf('\n}', at));
    const wait = body.indexOf('await ndImeWait('), live = body.search(/const (?:v|view)=aiLive\(p,job\);\n/);
    assert.ok(wait > 0 && live > wait, name);
  }
  assert.match(src, /registerEditorExtension\(ndImeExtension\(\)\)/);
});
