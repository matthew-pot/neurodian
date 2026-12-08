// Tests for Write a score or chords (specification rev. I, 5.13 and 12.3). Run: node --test test/score.test.js
// Everything here runs without a network, without Obsidian and without the AI: reading and writing ABC, beats,
// note names, keys, chords, scales, named progressions, lyrics, the local reading of requests and of changes, the
// checks of the AI's answers, and the texts in 15 languages. The window itself runs only inside Obsidian.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const MPR = { codeBlockPostProcessors: {} };
const obsidian = new Proxy({ MarkdownPreviewRenderer: MPR, normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, requestUrl: async () => { throw new Error('no network in tests'); } },
  { get: (t, k) => (k in t ? t[k] : Stub) });
const load = Module._load;
Module._load = function (request, ...rest) { return request === 'obsidian' ? obsidian : load.call(this, request, ...rest); };
const main = require('../main.js');
const S = main.scoreInternals, ai = main.aiInternals;
const plugin = (lang = 'en', a = {}) => ({ lang, s: { ai: { scoreHint: false, ...a } }, save() {} });
const body = abc => abc.split('\n').filter(l => !/^[XMLKTQ%]:?/.test(l) || /^w:/.test(l)).join('\n');
const local = (text, dlg = {}) => {
  const r = S.scLocalCreate(text, dlg);
  assert.ok(r, 'read without AI: ' + text);
  assert.ok(!r.error, 'no error: ' + text + ' ' + (r.error && r.error.kind));
  assert.deepEqual(S.scCheck(r.score).errors, [], 'beats add up: ' + text);
  return S.scWrite(r.score, { barsPerLine: 4 });
};

test('ABC: read and written again in the normal form (header, spaces at bars, 4 measures a line)', () => {
  const abc = S.scWrite(S.scParse('X:1\nT:Test\nM:3/4\nL:1/8\nK:G\nG2 A2 B2|c6|"D7"d2 c2 A2|G6|]'), { barsPerLine: 4 });
  assert.equal(abc, 'X:1\nT:Test\nM:3/4\nL:1/8\nK:G\nG2 A2 B2 | c6 | "D7"d2 c2 A2 | G6 |]');
  // Written again, the same.
  assert.equal(S.scWrite(S.scParse(abc), { barsPerLine: 4 }), abc);
  // Other unit lengths are written in eighths; accidentals are written only where needed.
  assert.equal(body(S.scWrite(S.scParse('M:4/4\nL:1/4\nK:D\nD ^F A d|'), {})), 'D2 F2 A2 d2 |]');
});

test('Beats are counted exactly: over, under, a pickup, triplets', () => {
  const ck = abc => S.scCheck(S.scParse(abc));
  assert.deepEqual(ck('M:4/4\nL:1/8\nK:C\nC8|D6|').errors.map(e => [e.m, e.kind, e.d]), [[2, 'under', '1/4']]);
  assert.deepEqual(ck('M:4/4\nL:1/8\nK:C\nC8|D10|').errors.map(e => [e.m, e.kind]), [[2, 'over']]);
  const pickup = ck('M:3/4\nL:1/8\nK:C\nG2|c6|');
  assert.equal(pickup.pickup, true);
  assert.deepEqual(pickup.errors, []);
  assert.deepEqual(ck('M:2/4\nL:1/8\nK:C\n(3CDE C2|').errors, []);
  // Far from the staff: more than 4 ledger lines.
  assert.ok(ck("M:4/4\nL:1/8\nK:C\nc''''8|").far.length > 0);
});

test('Not supported: several voices, unknown chord names', () => {
  assert.throws(() => S.scParse('M:4/4\nL:1/8\nK:C\nV:1\nC8|'), e => e instanceof S.ScErr && e.kind === 'voices');
  assert.equal(S.scChordParse('Hxyz'), null);
});

test('Chord names: qualities, slash bass, tones', () => {
  for (const n of ['C', 'Am7', 'Cmaj7', 'G/B', 'F#m7b5', 'Bdim', 'Esus4', 'Bb7', 'Cadd9', 'D6'])
    assert.equal(S.scChordText(S.scChordParse(n)), n, n);
  assert.deepEqual(S.scChordTones(S.scChordParse('Am7')).map(S.scPitchName).map(x => x.replace(/\d/, '')), ['A', 'C', 'E', 'G']);
});

test('Numerals and keys', () => {
  assert.equal(S.scChordText(S.scNumeralChord(S.scNumeralParse('V7'), S.scKeyParse('D'))), 'A7');
  assert.equal(S.scChordText(S.scNumeralChord(S.scNumeralParse('ii7'), S.scKeyParse('Bb'))), 'Cm7');
  assert.equal(S.scChordText(S.scNumeralChord(S.scNumeralParse('bVII'), S.scKeyParse('C'))), 'Bb');
  assert.equal(S.scKeyName({ lang: 'ja' }, S.scKeyParse('F#m')), '嬰ヘ短調');
  assert.equal(S.scKeyName({ lang: 'en' }, S.scKeyParse('Eb')), 'E♭ major');
});

test('Local: chord lists with bar lines share the beats; "." holds a chord', () => {
  assert.equal(body(local('C | Am7 | Dm7 G7 | C')), '"C"x8 | "Am7"x8 | "Dm7"x4 "G7"x4 | "C"x8 |]');
  assert.equal(body(local('Gm7 C7 . . | F')), '"Gm7"x2 "C7"x6 | "F"x8 |]');
  // With the chord tones.
  assert.match(local('C | G', { voiced: true }), /"C"\[/);
});

test('Local: numerals in a key, named progressions, measures', () => {
  assert.equal(body(local('ニ長調 I V vi iii')), '"D"x8 | "A"x8 | "Bm"x8 | "F#m"x8 |]');
  assert.equal(body(local('D major I V vi iii')), '"D"x8 | "A"x8 | "Bm"x8 | "F#m"x8 |]');
  assert.match(local('カノン進行'), /^"C"x8 \| "G"x8 \| "Am"x8 \| "Em"x8 \|$/m);
  assert.equal(local('12小節のブルース in F').match(/x8/g).length, 12);
  assert.match(local('two-five-one in Bb'), /"Cm7"x8 \| "F7"x8 \| "Bbmaj7"x8/);
  assert.match(local('ii-V-I in Bb'), /"Cm"x8 \| "F"x8 \| "Bb"x8/);
});

test('Local: scales, chords and arpeggios in Japanese and English', () => {
  assert.equal(body(local('ハ長調の音階')), 'C2 D2 E2 F2 | G2 A2 B2 c2 |]');
  assert.match(local('D major scale two octaves'), /K:D\n/);
  assert.match(local('ニ長調の和声的短音階'), /\^c2 d2/);
  assert.match(local('A minor pentatonic'), /A2 c2 d2 e2/);
  assert.match(local('Cの和音 第1転回形'), /\[EGc\]/);
  assert.match(local('Cmaj7 arpeggio'), /"Cmaj7"CE GB/);
  assert.match(local('ハ長調の音階 下行 4分音符'), /c2 B2 A2 G2/);
});

test('Local: note names in letters, solfège and ハニホヘトイロ, the nearest octave', () => {
  assert.equal(body(local('ドレミファソ')), 'C2 D2 E2 F2 | G2 z6 |]');
  assert.equal(body(local('ハニホヘト')), 'C2 D2 E2 F2 | G2 z6 |]');
  assert.equal(body(local('C4 B3 C4 D4')), 'C2 B,2 C2 D2 |]');
  assert.deepEqual(S.scNotesRead('ド シ', 'treble').map(S.scPitchName), ['C4', 'B3']);
  assert.deepEqual(S.scNotesRead('嬰ハ 変ロ', 'treble').map(S.scPitchName), ['C#4', 'Bb3']);
});

test('Local: what the rules cannot read goes to the AI', () => {
  for (const t of ['明るいメロディ', 'a sad melody in A minor', '春の歌を作って', 'Cの和音 もっと切なく'])
    assert.equal(S.scLocalCreate(t, {}), null, t);
  assert.equal(S.scLocalCreate('', {}).error.kind, 'empty');
});

test('Lyrics: syllables on the notes, the rest counted', () => {
  assert.deepEqual(S.scSyllables('twin-kle twin-kle').map(x => x.t), ['twin', 'kle', 'twin', 'kle']);
  assert.deepEqual(S.scSyllables('きゃべつ').map(x => x.t), ['きゃ', 'べ', 'つ']);
  assert.match(local('ドレミ 歌詞「ど れ み」'), /\nw: ど れ み/);
});

test('Changes without AI: transpose, octave, note values, chords, lyrics', () => {
  const sc = S.scParse('X:1\nM:4/4\nL:1/8\nK:C\n"C"C2 E2 G2 c2|"G"B4 G4|');
  const run = t => { const ops = S.scEditRead(t); assert.ok(ops, t); return body(S.scWrite(S.scApplyOps(sc, ops, {}), {})); };
  assert.equal(run('ト長調に移調'), '"G"G,2 B,2 D2 G2 | "D"F4 D4 |]');
  assert.equal(run('transpose up a major second'), '"D"D2 F2 A2 d2 | "A"c4 A4 |]');
  assert.equal(run('2小節目を1オクターブ上げて'), '"C"C2 E2 G2 c2 | "G"b4 g4 |]');
  assert.equal(run('音価を半分に'), '"C"CE Gc "G"B2 G2 |]');
  assert.equal(run('コードを「F | C」に差し替えて'), '"F"C2 E2 G2 c2 | "C"B4 G4 |]');
  assert.match(run('lyrics "la la la"'), /w: la la la/);
  assert.equal(S.scEditRead('もっと切なく'), null);
  assert.deepEqual(S.scChangedMeasures(sc, S.scApplyOps(sc, S.scEditRead('2小節目を1オクターブ上げて'), {})).map(Number), [2]);
});

test('AI answers: a melody is checked, marked as AI and asked again when the beats are wrong', () => {
  const ev = (p, d, more = {}) => ({ type: 'note', pitches: [p], duration: d, dots: 0, tuplet: '', tieToNext: false, chordSymbol: '', lyric: '', ...more });
  const ok = S.scFromAi({ route: 'melody', title: '', unmetRequests: [], melody: { meter: '3/4', key: 'G', mode: 'major', clef: 'treble', measures: [{ events: [ev('D4', '1/4')] }, { events: [ev('G4', '1/2', { dots: 1, chordSymbol: 'G', lyric: 'la' })] }] } }, {});
  const abc = S.scWrite(ok.score, {});
  assert.match(abc, /^% neurodian: ai-generated\n/);
  assert.match(abc, /D2 \| "G"G6 \|\]/);
  const bad = S.scFromAi({ route: 'melody', title: '', unmetRequests: [], melody: { meter: '4/4', key: 'C', mode: 'major', clef: '', measures: [{ events: [ev('C4', '1/1')] }, { events: [ev('C4', '1/2')] }, { events: [ev('C4', '1/1')] }] } }, {});
  assert.ok(bad.problems && /Measure 2/.test(bad.problems[0]), String(bad.problems));
  assert.ok(S.scFromAi({ route: 'melody', unmetRequests: [], melody: { measures: [{ events: [ev('Q9', '1/4')] }] } }, {}).problems);
  // Existing songs are refused.
  assert.deepEqual(S.scFromAi({ route: 'song', unmetRequests: ['x'] }, {}), { stop: true, song: true, unmet: ['x'] });
});

test('AI answers: a reading by the rules is not marked, and is shown in words', () => {
  const r = S.scFromAi({ route: 'generate', title: '', unmetRequests: [], generate: { rule: 'scale', key: 'D', mode: 'dorian', octaves: 1, start: '', direction: 'updown', duration: '', numerals: [], named: '', measures: 0, chord: '', inversion: 0 } }, {});
  assert.equal(S.scInterpText({ lang: 'ja' }, r.args), '音階／D ドリア旋法／上行と下行');
  assert.doesNotMatch(S.scWrite(r.score, {}), /ai-generated/);
  assert.ok(S.scFromAi({ route: 'generate', unmetRequests: [], generate: { rule: 'named-progression', named: 'no-such' } }, {}).problems);
});

test('Prompts: the request is inside tags, the fixed choices are passed, existing songs are refused', () => {
  const stdin = S.scAiStdin({ input: 'a waltz', request: 'mostly quarter notes', kind: 'melody', key: S.scKeyParse('F'), meter: null, clef: 'bass' });
  assert.match(stdin, /<request>\na waltz\n<\/request>/);
  assert.match(stdin, /<fixed>\nkind: a melody\nkey: F \(major\)\nclef: bass\n<\/fixed>/);
  assert.match(S.scAiSystem(), /Never write any part of an existing song/);
});

test('Running: what the rules made is written as a music-abc block without asking the AI', async () => {
  const p = plugin('en', { scoreHint: true, scoreHintShown: false, scoreRender: 'off' });
  const r = await S.aiScoreExecute('', { plugin: p }, { local: { md: '```music-abc\nX:1\n```', notes: [] } });
  assert.equal(r.markdown, '```music-abc\nX:1\n```');
  assert.match(r.info, /ABC Music Notation/);
  // The hint is given once.
  assert.equal(p.s.ai.scoreHintShown, true);
  const again = await S.aiScoreExecute('', { plugin: p }, { local: { md: 'x', notes: [] } });
  assert.equal(again.info, '');
  assert.equal(S.AI_SCORE.needsCli('', { local: {} }), false);
  assert.equal(S.AI_SCORE.needsCli('', { input: 'x' }), true);
});

test('Footnote of an AI score: numbered when written', () => {
  const f = S.aiFootnoteFill('text[^1]\n\n[^1]: a', { replace: 'B\n[^@]', footer: '[^@]: AI', footnote: true });
  assert.equal(f.replace, 'B\n[^2]');
  assert.equal(f.footer, '[^2]: AI');
});

test('Menu, command and settings', () => {
  const m = ai.AI_MENU_DEFAULT;
  // 2.12.14: Make a chart is between Enter a formula and Write a score.
  assert.equal(m[m.indexOf('ai-math-input') + 2], 'ai-score');
  assert.equal(ai.aiAction('ai-score').noCommand, true);
  assert.equal(ai.aiDefaults.scoreBarsPerLine, 4);
  assert.equal(ai.aiDefaults.scoreHint, true);
});

test('Texts: 15 languages, the same keys and placeholders, no "…" in the label', () => {
  const t = ai.aiText;
  const keys = Object.keys(t.en).filter(k => k === 'score' || /^sc[A-Z]/.test(k));
  assert.ok(keys.length > 100);
  const langs = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];
  for (const lang of langs) for (const k of keys) {
    assert.equal(typeof t[lang][k], 'string', lang + ' ' + k);
    assert.deepEqual((t[lang][k].match(/\{\w+\}/g) || []).sort(), (t.en[k].match(/\{\w+\}/g) || []).sort(), lang + ' ' + k);
  }
  for (const lang of langs) assert.doesNotMatch(t[lang].score, /…$/, lang);
  // 2.12.8: not "chords", which could be read as program code.
  assert.equal(t.ja.score, '楽譜を書く');
  assert.equal(t.en.score, 'Write a score');
  // Every error kind the code can raise has its text.
  for (const k of ['unsupported', 'over', 'under', 'badChord', 'badKey', 'badMeter', 'badNote', 'voices', 'tuplet3', 'empty']) assert.ok(t.en['scErr_' + k], k);
});

test('Writing an AI score into the file: the block below the text, its footnote numbered at the end', async () => {
  const file = { path: 'n.md' };
  const p = { dead: false, lang: 'en', ai: { views: new Set(), field: {}, notices: new Set() },
    app: { vault: { data: 'see[^1]\n\nwaltz\n\n[^1]: a\n', getAbstractFileByPath: () => file, async process(f, fn) { this.data = fn(this.data); } } } };
  const md = { replace: '```music-abc\nX:1\n```\n[^@]', append: '```music-abc\nX:1\n```\n[^@]', footer: '[^@]: Score written by AI', footnote: true };
  assert.equal(await ai.aiWrite(p, { id: 'j', text: 'waltz', mode: 'append', from: 0, to: 0, file }, md), 'ok');
  assert.equal(p.app.vault.data, 'see[^1]\n\nwaltz\n\n```music-abc\nX:1\n```\n[^2]\n\n[^1]: a\n\n[^2]: Score written by AI\n');
});

// ---------- Drawing (rev. K) ----------
// A small stand-in for the DOM of Obsidian: elements with attributes, children and text.
class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.textContent = ''; this.cls = []; this.ownerDocument = doc; }
  setAttribute(k, v) { this.attrs[k] = v; }
  appendChild(x) { this.children.push(x); x.parent = this; return x; }
  addClass(c) { this.cls.push(c); }
  createDiv(o = {}) { const d = new El('div'); if (o.cls) d.cls.push(o.cls); if (o.text) d.textContent = o.text; return this.appendChild(d); }
  createEl(tag, o = {}) { const d = new El(tag); if (o.text) d.textContent = o.text; return this.appendChild(d); }
  remove() { const i = this.parent.children.indexOf(this); if (i >= 0) this.parent.children.splice(i, 1); }
  all(tag) { return [...(this.tag === tag ? [this] : []), ...this.children.flatMap(c => c.all(tag))]; }
}
const doc = { createElementNS: (ns, tag) => new El(tag) };
const twinkle = 'X:1\nT:Twinkle\nM:4/4\nL:1/8\nQ:1/4=100\nK:C\n"C"C2 C2 G2 G2|"F"A2 A2 "C"G4|"F"F2 F2 "C"E2 E2|"G7"D2 D2 "C"C4|]\nw: twin-kle twin-kle lit-tle star how I won-der what you are';
const count = (m, f) => m.items.filter(f).length;

test('Shapes: 37 outlines from abcjs, each with its box', () => {
  assert.equal(Object.keys(S.SC_GLYPHS).length, 37);
  for (const [k, [d, box]] of Object.entries(S.SC_GLYPHS)) {
    assert.match(d, /^M/, k);
    assert.equal(box.length, 4, k);
    assert.ok(box[2] > box[0] && box[3] > box[1], k);
  }
});

test('Drawing: note values, dots and lengths that are not one value', () => {
  assert.deepEqual(S.scBaseOf(S.scQ(1, 4)), { base: 0.25, dots: 0 });
  assert.deepEqual(S.scBaseOf(S.scQ(3, 8)), { base: 0.25, dots: 1 });
  assert.deepEqual(S.scBaseOf(S.scQ(7, 16)), { base: 0.25, dots: 2 });
  assert.deepEqual(S.scBaseOf(S.scQ(2)), { base: 2, dots: 0 });
  assert.equal(S.scBaseOf(S.scQ(5, 8)), null);
  // 11 eighths: a whole note tied to a dotted quarter.
  const m = S.scLayout(S.scParse('M:4/4\nL:1/8\nK:C\nC11 z5|'), {});
  assert.equal(count(m, a => a[0] === 'g' && a[1] === 'noteheads.whole'), 1);
  assert.equal(count(m, a => a[0] === 'g' && a[1] === 'noteheads.quarter'), 1);
  assert.ok(count(m, a => a[0] === 'f') >= 1, 'the tie');
});

test('Drawing: heads, ledger lines, chord names, lyrics and the title', () => {
  const m = S.scLayout(S.scParse(twinkle), { barsPerLine: 4 });
  assert.equal(count(m, a => a[0] === 'g' && /^noteheads/.test(a[1])), 14);
  assert.equal(count(m, a => a[0] === 'g' && a[1] === 'clefs.G'), m.lines);
  // Middle C has one ledger line (twice C, and the last C).
  const ledgers = m.items.filter(a => a[0] === 'l' && a[5] === 0.9 && a[2] === a[4] && a[3] - a[1] < 20);
  assert.equal(ledgers.length, 3);
  const texts = m.items.filter(a => a[0] === 't').map(a => a[3]);
  for (const t of ['Twinkle', '♩ = 100', 'C', 'F', 'G7', 'twin', 'kle', 'star', '-']) assert.ok(texts.includes(t), t);
  // Everything is inside the drawing.
  for (const a of m.items) if (a[0] === 'g' || a[0] === 't') { assert.ok(a[a[0] === 'g' ? 2 : 1] <= m.w + 1); assert.ok(a[a[0] === 'g' ? 3 : 2] <= m.h); }
});

test('Drawing: beams, flags, tuplets, repeats, endings, accidentals and changes of time', () => {
  const m = S.scLayout(S.scParse('X:1\nM:6/8\nL:1/8\nK:D\nA|dfa agf|(3def gfe d2:|\n|:^gab c\'3|[1 [A,CE]3 z3:|[2 d6|]'), { barsPerLine: 4 });
  assert.ok(count(m, a => a[0] === 'f') >= 4, 'beams');
  assert.equal(count(m, a => a[0] === 'g' && /^flags\./.test(a[1])), 1, 'the pickup has a flag');
  const texts = m.items.filter(a => a[0] === 't').map(a => a[3]);
  for (const t of ['3', '1.', '2.']) assert.ok(texts.includes(t), t);
  assert.equal(count(m, a => a[0] === 'g' && a[1] === 'accidentals.sharp'), 2 * m.lines + 1, 'key signature on each line and the ♯ of G');
  assert.ok(count(m, a => a[0] === 'g' && a[1] === 'dots.dot') >= 4, 'repeat dots');
  const t = S.scLayout(S.scParse('M:2/4\nL:1/16\nK:C\nGABc dBGB|[M:3/4] B12|]'), {});
  assert.ok(t.items.some(a => a[0] === 'g' && a[1] === '3'), 'the new time');
  assert.equal(count(t, a => a[0] === 'g' && /^flags/.test(a[1])), 0, 'sixteenths are beamed');
});

test('Drawing: lines follow the setting and the width', () => {
  const abc = S.scWrite(S.scLocalCreate('12小節のブルース in F', {}).score, {});
  assert.equal(S.scLayout(S.scParse(abc), { barsPerLine: 4 }).lines, 3);
  assert.equal(S.scLayout(S.scParse(abc), { barsPerLine: 2 }).lines, 6);
  // Many sixteenths do not fit four measures in one line.
  const busy = S.scLayout(S.scParse('M:4/4\nL:1/16\nK:C\n' + 'CDEF GABc dcBA GFED|'.repeat(4)), { barsPerLine: 4 });
  assert.ok(busy.lines > 1);
  assert.ok(busy.w <= 760);
});

test('Drawing: every score the rules make is drawn without NaN', () => {
  for (const t of ['C | Am7 | Dm7 G7 | C', 'カノン進行', 'ハ長調の音階', 'D major scale two octaves', 'Cmaj7 arpeggio two octaves ascending and descending', 'ニ長調の和声的短音階', 'chromatic scale', 'B major scale 16th notes', 'ドレミ 歌詞「ど れ み」', 'Cの和音 第1転回形'])
    for (const voiced of [false, true]) {
      const m = S.scLayout(S.scParse(S.scWrite(S.scLocalCreate(t, { voiced }).score, {})), {});
      assert.doesNotMatch(JSON.stringify(m), /NaN|null|Infinity/, t);
    }
});

test('Drawing: SVG elements with a label for screen readers, in the colour of the text', () => {
  const box = new El('div');
  S.scSvg(box, S.scLayout(S.scParse(twinkle), {}), 'Score: C major');
  const svg = box.children[0];
  assert.equal(svg.tag, 'svg');
  assert.equal(svg.attrs.role, 'img');
  assert.equal(svg.attrs['aria-label'], 'Score: C major');
  assert.equal(svg.all('title')[0].textContent, 'Score: C major');
  assert.equal(svg.children[1].attrs.fill, 'currentColor');
  assert.equal(svg.all('path').length, 17, '14 heads, the clef and the two digits');
  // The source writes elements, never HTML.
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  const part = src.slice(src.indexOf('// ---- Drawing the score'), src.indexOf('// ---- Running the action'));
  assert.doesNotMatch(part, /innerHTML|outerHTML|insertAdjacentHTML/);
});

test('A music-abc block in a note: drawn, marked when AI wrote it, or the reason it cannot be', () => {
  const p = plugin('ja');
  const ok = new El('div');
  S.scRenderBlock(p, '% neurodian: ai-generated\n' + twinkle, ok);
  assert.equal(ok.all('svg').length, 1);
  assert.match(ok.all('svg')[0].attrs['aria-label'], /^楽譜：ハ長調、4\/4、4小節 — Twinkle$/);
  assert.ok(ok.children.some(c => c.cls.includes('nd-score-ai')));
  const bad = new El('div');
  S.scRenderBlock(p, 'X:1\nK:C\nV:1\nC', bad);
  assert.equal(bad.all('svg').length, 0);
  assert.match(bad.children[0].textContent, /この楽譜は描けません/);
  assert.equal(bad.all('pre')[0].textContent, 'X:1\nK:C\nV:1\nC');
});

test('Drawing in notes: automatic only when no other plugin draws music-abc; off draws nothing', () => {
  const host = mode => {
    const reg = [];
    const p = { ...plugin('en', { scoreRender: mode }), dead: false,
      registerMarkdownCodeBlockProcessor: (lang, f) => reg.push(lang),
      app: { workspace: { onLayoutReady: f => f(), iterateAllLeaves: () => {} } } };
    S.scRegisterRender(p);
    return { reg, p };
  };
  assert.deepEqual(host('auto').reg, ['music-abc']);
  assert.deepEqual(host('off').reg, []);
  MPR.codeBlockPostProcessors['music-abc'] = () => {};
  try {
    assert.deepEqual(host('auto').reg, []);
    assert.deepEqual(host('on').reg, ['music-abc']);
  } finally { delete MPR.codeBlockPostProcessors['music-abc']; }
  // The hint that a plugin is needed: only when nothing draws the scores.
  const drawn = host('auto').p;
  drawn.s.ai.scoreHint = true;
  assert.equal(S.scHintOnce(drawn), '');
  assert.match(S.scHintOnce(plugin('en', { scoreRender: 'off', scoreHint: true })), /does not draw scores now/);
});
