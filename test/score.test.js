// Tests for Write a score or chords (specification rev. I, 5.13 and 12.3). Run: node --test test/score.test.js
// Everything here runs without a network, without Obsidian and without the AI: reading and writing ABC, beats,
// note names, keys, chords, scales, named progressions, lyrics, the local reading of requests and of changes, the
// checks of the AI's answers, and the texts in 15 languages. The window itself runs only inside Obsidian.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, requestUrl: async () => { throw new Error('no network in tests'); } },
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
  const p = plugin('en', { scoreHint: true, scoreHintShown: false });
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
  assert.equal(m[m.indexOf('ai-math-input') + 1], 'ai-score');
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
  assert.equal(t.ja.score, '楽譜・コード進行を書く');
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
