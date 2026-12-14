// Tests for 2.58.0: every window that starts an AI action offers the model and the thinking effort.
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
const src = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

// The body of a class, up to the next top-level class or function.
const classBody = name => {
  const at = src.indexOf('\nclass ' + name + ' ');
  assert.ok(at >= 0, name);
  const end = src.slice(at + 1).search(/\n(class |function |async function |const [A-Z_]+=)/);
  return src.slice(at, at + 1 + end);
};

test('2.58.0: the start windows of AI actions have the model and the thinking effort', () => {
  const windows = {
    AIDiagramModal: "aiTuneRow(p,c,'ai-diagram')", AIPfRunModal: "aiTuneRow(p,c,rw?'ai-rewrite':'ai-review')",
    AIThinkModal: 'aiTuneRow(p,c,a.id)', AIDocModal: "aiTuneRow(P,h,'ai-document')", AILatestModal: "aiTuneRow(P,h,'ai-latest')",
    AIMakeImageModal: "aiTuneRow(p,c,'ai-make-image')", AIPageModal: "aiTuneRow(p,h,'ai-page')", TasksModal: "aiTuneRow(p,c,'ai-tasks')",
    VCInstructModal: "aiTuneRow(p,this.contentEl,'ai-voice')", AISiteModal: 'aiTuneRow(p,c,tune)', FDStartModal: 'aiTuneRow(P,h,tune)',
    // Already there before 2.58.0.
    AITranslateModal: "aiTuneRow(p,c,'ai-translate')", AIDebugModal: "aiTuneRow(p,c,'ai-debug')", AIPromptModal: "aiTuneRow(p,this.contentEl,'ai-prompt')",
    AIScoreModal: "aiTuneRow(p,c,'ai-score')", IMModal: "aiTuneRow(P,h,'ai-improve')"
  };
  for (const [name, call] of Object.entries(windows)) assert.ok(classBody(name).includes(call), name);
  // The forms of PDF to Markdown and of reading text or transcribing.
  assert.ok(src.includes("const tune=aiTuneRow(p,h,'ai-pdf-markdown');"));
  assert.ok(src.includes("tune=aiTuneRow(p,h,'ai-transcribe');"));
});

test('2.58.0: an embed that asks for its site passes its own action to the window', () => {
  assert.ok(src.includes('new AISiteModal(p,a.sitePicker,id=>aiRun(p,a,editor,info,tg,id),a.id)'));
  for (const id of ['ai-video', 'ai-map', 'ai-link-card', 'ai-podcast', 'ai-code']) {
    const a = ai.aiAction(id);
    if (a) assert.ok(a.sitePicker && ai.aiTuneInWindow(a), id);
  }
});

test('2.58.0: a folder run chooses the model of the action it runs', () => {
  assert.deepEqual(ai.FD_TUNE, {
    tags: 'ai-tags-links', retitle: 'ai-retitle', structure: 'ai-structure', summary: 'ai-summarize', highlight: 'ai-highlight',
    moc: 'ai-moc', organize: 'ai-structure', cleanup: 'ai-structure'
  });
  for (const id of Object.values(ai.FD_TUNE)) assert.ok(ai.aiAction(id), id);
});

test('2.58.0: several notes: the start window has the choice only when the action has no window of its own', () => {
  for (const id of ['ai-prompt', 'ai-translate', 'ai-diagram', 'ai-document', 'ai-improve', 'ai-debug']) assert.equal(ai.aiTuneInWindow(ai.aiAction(id)), true, id);
  // One-click actions, and those that ask with a list or a submenu.
  for (const id of ['ai-highlight', 'ai-structure', 'ai-tags-links', 'ai-summarize', 'ai-proofread', 'ai-ruby', 'ai-quiz', 'ai-retitle']) assert.equal(ai.aiTuneInWindow(ai.aiAction(id)), false, id);
  assert.equal(ai.aiTuneInWindow(null), false);
});
