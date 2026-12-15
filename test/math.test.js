// Tests for Enter a formula… (specification rev. E, 5.6, 7.1 and 10.3). Run: node --test test/math.test.js
// Everything here runs without a network and without Obsidian: normalizing and reading LaTeX, computing, chemistry and
// its hints, the periodic table, the palettes, the formula collection, and writing into a note through a fake editor.
// The formula field itself (MathLive) runs only inside Obsidian.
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
const M = main.mathInternals, ai = main.aiInternals;
const val = tex => M.mEval(M.mFromTex(tex), {}, {});
const num = v => Number(M.mShow(v, '.').decimal);
const plugin = (lang = 'en', ai = {}) => ({ lang, s: { ai: { ...ai } } });

test('exact arithmetic: fractions stay fractions, roots simplify', () => {
  assert.equal(M.mShow(val('\\frac{1}{3}+\\frac{1}{6}'), '.').exact, '1/2');
  assert.equal(M.mShow(val('\\sqrt{2}\\cdot\\sqrt{8}'), '.').text, '4');
  assert.equal(M.mShow(val('2^{10}'), '.').text, '1024');
  assert.equal(M.mShow(val('3!+\\log_{2}8'), '.').text, '9');
  assert.ok(Math.abs(num(val('\\sin\\frac{\\pi}{6}')) - 0.5) < 1e-12);
  assert.equal(M.mResult(M.mFromTex('\\frac{1}{0}'), {}, {}).error, 'div0');
});

test('relations are checked: both sides, ± and ≈ (Stirling, within 1 %)', () => {
  assert.equal(M.mResult(M.mFromTex('\\sum_{k=1}^{4}k=10'), {}, {}).ok, true);
  assert.equal(M.mResult(M.mFromTex('2+2=5'), {}, {}).ok, false);
  const st = M.mResult(M.mFromTex('n!\\approx\\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^{n}'), { n: val('10') }, {});
  assert.equal(st.ok, true);
  const f = M.mResult(M.mFromTex('f\\left(x\\right)=x^{2}+1'), { x: val('3') }, {});
  assert.equal(f.kind, 'values');
  assert.equal(num(f.values[0]), 10);
});

test('letters without values: expanded, simplified, solved (2.10.1)', () => {
  const o = { mark: '.' };
  const r = (tex, env = {}) => M.mResult(M.mFromTex(tex, o), env, o);
  const ex = (tex, env) => { const x = r(tex, env); assert.equal(x.kind, 'expr', tex); return M.mTex(x.tree, o); };
  assert.equal(ex('(x+2)^3'), 'x^{3}+6x^{2}+12x+8');
  assert.equal(ex('(a+b)^{2}'), 'a^{2}+2a b+b^{2}');
  assert.equal(ex('(a-b)(a+b)'), 'a^{2}-b^{2}');
  assert.equal(ex('\\frac{x^{2}-1}{x-1}'), 'x+1');
  assert.equal(ex('2\\pi r+\\pi r'), '3\\pi r');
  assert.equal(ex('(0.1+x)^{2}'), 'x^{2}+0.2x+0.01');
  assert.equal(ex('\\sum_{k=1}^{3}x^{k}'), 'x^{3}+x^{2}+x');
  assert.equal(ex('\\sqrt{2}\\cdot\\sqrt{2}x'), '2x');
  // Values given for some letters are put in; the others stay.
  assert.equal(ex('(x+a)^{2}', { a: M.mQ(3n) }), 'x^{2}+6x+9');
  // y = …: the right side expanded, shown and inserted after the formula.
  const y = r('y=(x+2)^3');
  assert.equal(y.name, 'y');
  assert.equal(M.mResultText(plugin(), y, o), 'y = x³+6x²+12x+8');
  // Cancelled to a number.
  assert.equal(M.mShow(r('(x+1)^{2}-(x^{2}+2x)').value, '.').text, '1');
  // Equations in one letter of degree 1 or 2 are solved; identities are recognized.
  assert.deepEqual(r('2x+3=7').values.map(v => num(v)), [2]);
  assert.deepEqual(r('x^{2}=4').values.map(v => num(v)), [2, -2]);
  assert.deepEqual(r('x=2x-4').values.map(v => num(v)), [4]);
  assert.equal(r('x^{2}+1=0').kind, 'noReal');
  assert.deepEqual([r('(x+1)^{2}=x^{2}+2x+1').kind, r('(x+1)^{2}=x^{2}+2x+1').ok], ['identity', true]);
  assert.equal(r('x+1=x+2').ok, false);
  // Formulas already as simple as they get keep the message to enter values.
  for (const t of ['E=mc^{2}', 'x^{3}', '\\frac{1}{2}mv^{2}', 'c^{2}=a^{2}+b^{2}', 'x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}', '\\frac{x}{x+1}'])
    assert.equal(r(t).error, 'vars', t);
  // Relations that are read but not checked, and Γ.
  assert.equal(r('\\frac{\\sqrt{n}(\\bar{X}_{n}-\\mu)}{\\sigma}\\xrightarrow{d}\\mathcal{N}(0,1)').error, 'rel');
  assert.equal(M.mShow(val('\\Gamma(5)'), '.').text, '24');
  assert.ok(Math.abs(num(val('\\Gamma(0.5)^{2}')) - Math.PI) < 1e-9);
  for (const lang of Object.keys(ai.aiText || {})) for (const k of ['mIdentity', 'mNoReal', 'gAxis', 'gAssumed']) assert.ok(ai.aiText[lang][k], lang + ' ' + k);
});

test('every formula of the collection reads, draws again identically, and has names in all 14 languages', () => {
  assert.ok(M.M_FORMULAS.length >= 50, 'the collection is built (node tools/build-formulas.js)');
  for (const f of M.M_FORMULAS) {
    const t1 = M.mTex(M.mFromTex(f.tex), {});
    assert.equal(M.mTex(M.mFromTex(t1), {}), t1, f.id);
    assert.ok(f.names.en?.length, f.id + ' has an English name');
    assert.equal(M.mTexNormalize(f.tex), f.tex, f.id + ' is written in the normalized form');
    for (const q of Object.values(f.symbols)) assert.ok(M.M_SYMBOL_MEANINGS[q], f.id + ': meaning of ' + q);
  }
});

test('the collection is searched in the interface language and in English, without a network', () => {
  assert.equal(M.mSearchFormulas(plugin('ja'), '解の公式')[0]?.id, 'Q15909572');
  assert.equal(M.mSearchFormulas(plugin('en'), 'pythagorean')[0]?.id, 'Q11518');
  assert.equal(M.mSearchFormulas(plugin('de'), 'ohm')[0]?.id, 'Q41591');
  assert.deepEqual(M.mSearchFormulas(plugin('en'), ''), []);
});

test('the reference collection: theorems, laws, formulas and constants, each with names and a description in Japanese and English', () => {
  assert.ok(M.M_REFS.length >= 490, 'the references are built (node tools/build-references.js)');
  const ids = new Set(M.M_FORMULAS.map(f => f.id));
  for (const r of M.M_REFS) {
    assert.ok(r.names.ja?.length && r.names.en?.length, r.id + ' has names');
    assert.ok(r.desc.ja && r.desc.en && !/\$/.test(r.desc.ja + r.desc.en), r.id + ' has plain descriptions');
    assert.ok(M.mTexSafe(r.tex), r.id + ': the brackets balance');
    if (r.same) assert.ok(ids.has(r.same), r.id + ' joins ' + r.same);
  }
  // Each one is found by its own name, whole, in Japanese and in English.
  for (const f of M.M_COLLECTION.filter(x => x.desc)) {
    for (const [lang, name] of [['ja', f.names.ja[0]], ['en', f.names.en[0]]]) {
      assert.ok(M.mSearchFormulas(plugin(lang), name).includes(f), f.id + ' by ' + name);
    }
  }
  // A reference that is a formula checked with numbers is listed once, with the reference's name and description.
  const pyth = M.mSearchFormulas(plugin('ja'), '三平方の定理');
  assert.equal(pyth[0].id, 'Q11518');
  assert.equal(pyth.filter(f => /^el-/.test(f.id) && /^pythagorean theorem$/i.test(f.names.en[0])).length, 0);
  assert.match(M.mFormulaDesc(plugin('ja'), pyth[0]), /直角三角形/);
  assert.match(M.mFormulaDesc(plugin('de'), pyth[0]), /right triangle/i);
});

test('the collection is searched by part of a name or by several words', () => {
  const first = (lang, q) => M.mFormulaName(plugin(lang), M.mSearchFormulas(plugin(lang), q)[0] || { names: { en: [''] } });
  assert.equal(first('ja', 'ベイズの定理'), 'ベイズの定理');
  assert.equal(first('ja', 'ガウス 発散'), 'ガウスの発散定理');
  assert.equal(first('ja', 'アボガドロ'), 'アボガドロ定数');
  assert.equal(first('ja', '中心極限'), '中心極限定理');
  assert.match(first('en', 'cauchy schwarz'), /Cauchy–Schwarz/);
  assert.match(first('en', 'navier'), /Navier–Stokes/);
  assert.ok(M.mSearchFormulas(plugin('ja'), 'ベイズ').length >= 3);
});

test('formulas that match what is typed: the beginning of a formula, of a part or a side, or the digits of a constant', () => {
  const names = tex => M.mSuggestFormulas(tex).map(f => f.names.en[0]);
  assert.match(names('E=mc^{2}')[0], /mass–energy/i);
  assert.match(names('x=\\frac{-b')[0], /quadratic/i);
  assert.ok(names('a^{2}+b^{2}').some(n => /Pythagorean/.test(n)), 'a side of c² = a² + b²');
  assert.match(names('e^{i\\theta}')[0], /Euler's formula/i);
  assert.match(names('\\sin^{2}\\theta+')[0], /trigonometric identit/i);
  assert.match(names('3.14')[0], /^Pi$/);
  assert.match(names('3{,}14')[0], /^Pi$/, 'with the decimal comma');
  assert.match(names('6.022')[0], /Avogadro/);
  assert.match(names('1.6180')[0], /golden/i, 'the value of a reference joined to a formula checked with numbers');
  assert.match(names('\\lim_{n\\to\\infty}\\left(1+\\frac{1}{n}\\right)').join(), /Euler's number/i, 'a side, without \\left \\right');
  assert.ok(names('\\frac{1}{2}mv^{\\placeholder{}}').some(n => /kinetic energy/i.test(n)), 'an empty box ends what is typed');
  assert.deepEqual(names('x='), [], 'too short');
  assert.deepEqual(names('12'), [], 'too few digits');
  assert.equal(M.mRefKey('\\mathbf{F}=m\\mathbf{a}'), 'F=ma');
});

test('chemistry: balancing, molar masses, \\ce and the standard notation', () => {
  const rx = M.mParseReaction('H2 + O2 -> H2O');
  assert.deepEqual(M.mBalance(rx).coefs, [2, 1, 2]);
  assert.equal(M.mChemResult(M.mParseReaction('2H2 + O2 -> 2H2O')).balanced, true);
  assert.equal(M.mMolar(M.mParseSpecies('H2O')).value.toFixed(3), '18.015');
  assert.equal(M.mMolar(M.mParseSpecies('CuSO4·5H2O')).value.toFixed(3), '249.677');
  assert.match(M.mCe(M.mParseReaction('2H2 + O2 -> 2H2O')), /^\\ce\{2 ?H2 \+ O2 -> 2 ?H2O\}$/);
  assert.match(M.mCePlain(M.mParseReaction('2H2 + O2 -> 2H2O')), /\\mathrm\{H_\{2\}\}/);
  const redox = M.mBalance(M.mParseReaction('MnO4^- + Fe^2+ + H^+ -> Mn^2+ + Fe^3+ + H2O'));
  assert.deepEqual(redox.coefs, [1, 5, 8, 1, 5, 4]);
  assert.equal(M.mBalance(M.mParseReaction('C -> H')).kind, 'impossible');
  assert.equal(M.mCe(M.mBalanced(M.mParseReaction('CH4 + O2 -> CO2 + H2O'))), M.mCe(M.mParseReaction('CH4 + 2O2 -> CO2 + 2H2O')));
  assert.equal(M.mBalanced(M.mParseReaction('2H2 + O2 -> 2H2O')), null);
});

test('decimal mark and multiplication sign follow the setting or the interface language (10.3)', () => {
  assert.deepEqual(M.mOpts(plugin('en')), { mark: '.', times: '×', angle: 'rad' });
  assert.deepEqual(M.mOpts(plugin('de')), { mark: ',', times: '·', angle: 'rad' });
  assert.equal(M.mOpts(plugin('de', { mathMark: '.' })).mark, '.');
  assert.equal(M.mOpts(plugin('ja', { mathAngle: 'deg' })).angle, 'deg');
  assert.equal(M.mValueTex(val('0.25'), { mark: ',' }), '\\frac{1}{4}');
  assert.equal(M.mValueTex(M.mEval(M.mFromTex('\\sqrt{2}'), {}, {}), { mark: ',' }), '1{,}414213562');
  assert.match(M.mTex(M.mFromTex('3.5'), { mark: ',' }), /3\{,\}5/);
  const deg = M.mResult(M.mFromTex('\\sin 30'), {}, { angle: 'deg' });
  assert.ok(Math.abs(num(deg.value) - 0.5) < 1e-12);
});

test('results and errors are written in the interface language', () => {
  const p = plugin('ja');
  assert.match(M.mResultText(p, M.mResult(M.mFromTex('1+1=2'), {}, {}), M.mOpts(p)), /一致/);
  assert.equal(M.mErrText(p, 'div0'), '0 で割っています。');
  assert.equal(M.mErrText(plugin('en'), 'no-such-kind'), 'The formula cannot be read.');
  for (const k of ['bigRange', 'bigVar', 'chemSyntax', 'div0', 'element', 'factInt', 'incomplete', 'infinity', 'logDomain', 'overflow', 'paren', 'pm', 'rel', 'sqrtNeg', 'texUnknown', 'chemCase', 'tree', 'undefined', 'unknown', 'vars', 'empty'])
    for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
      assert.ok(ai.aiText[lang]['mErr_' + k], lang + ': mErr_' + k);
});

test('every string of the panel exists in the 14 interface languages', () => {
  const keys = Object.keys(ai.aiText.en).filter(k => /^m[A-Z]/.test(k) || k === 'mathInput');
  assert.ok(keys.length > 80);
  for (const lang of ['ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of keys) {
      assert.ok(ai.aiText[lang][k], lang + ': ' + k);
      const ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
      assert.equal(ph(ai.aiText[lang][k]), ph(ai.aiText.en[k]), lang + ': placeholders of ' + k);
    }
});

// A minimal editor: offsets, one transaction, and the selection.
function fakeEditor(text, from, to = from) {
  const e = {
    text, from, to, edits: 0,
    getValue: () => e.text,
    getSelection: () => e.text.slice(e.from, e.to),
    posToOffset: p => p.off,
    offsetToPos: off => ({ off, line: e.text.slice(0, off).split('\n').length - 1, ch: off - e.text.lastIndexOf('\n', off - 1) - 1 }),
    getCursor: which => e.offsetToPos(which === 'to' ? e.to : e.from),
    getLine: n => e.text.split('\n')[n],
    transaction: ({ changes }) => {
      e.edits++;
      for (const c of [...changes].sort((a, b) => b.from.off - a.from.off)) e.text = e.text.slice(0, c.from.off) + c.text + e.text.slice(c.to.off);
    },
    focus: () => {},
  };
  return e;
}

test('inserting into the note: one edit, a display formula on its own line, the AI footnote at the end (5.6.10)', () => {
  const ed = fakeEditor('Text here.', 4);
  M.mInsertIntoNote(plugin(), { editor: ed, from: 4, to: 4 }, '$$x^{2}$$', true, null);
  assert.equal(ed.text, 'Text\n$$x^{2}$$\n here.');
  assert.equal(ed.edits, 1);
  const ed2 = fakeEditor('A note.[^1]\n\n[^1]: old\n', 7);
  M.mInsertIntoNote(plugin(), { editor: ed2, from: 7, to: 7, after: true }, '$E=mc^{2}$', false, 'Formula written by AI: check it.');
  assert.equal(ed2.edits, 1);
  assert.match(ed2.text, /A note\. \$E=mc\^\{2\}\$\[\^2\]/);
  assert.match(ed2.text, /\n\[\^2\]: Formula written by AI: check it\.\n$/);
});

test('editing again: the formula around the cursor is found, and the plugin\'s "= answer" is not kept (5.6.10)', () => {
  const ed = fakeEditor('Area $\\frac{1}{2}+\\frac{1}{3}=\\frac{5}{6}$ done', 8);
  const at = M.mFormulaAt(ed);
  assert.equal(at.tex, '\\frac{1}{2}+\\frac{1}{3}=\\frac{5}{6}');
  assert.equal(ed.text.slice(at.from, at.to), '$' + at.tex + '$');
  assert.equal(M.mIsAnswer(M.mFromTex(at.tex)), true);
  assert.equal(M.mIsAnswer(M.mFromTex('x=\\frac{5}{6}')), false);
  const block = fakeEditor('a\n$$\nx^{2}\n$$\nb', 6);
  assert.equal(M.mFormulaAt(block).tex, 'x^{2}');
  const ce = fakeEditor('$\\ce{2H2 + O2 -> 2H2O}$', 3);
  assert.match(M.mFormulaAt(ce).ce, /^\\ce\{/);
  const words = fakeEditor('law of sines', 0, 12);
  assert.equal(M.mFormulaAt(words).words, 'law of sines');
});

test('7.1: the panel opens in folders AI cannot access; only Tidy and asking AI are refused there', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  const start = src.slice(src.indexOf('function aiStart('), src.indexOf('function aiStart(') + 2000);
  assert.ok(start.indexOf('if(a.panel)') < start.indexOf('aiBlockedFolder'), 'the panel opens before the folder check');
  const panel = src.slice(src.indexOf('class MathPanel{'), src.indexOf('function mErrText('));
  for (const fn of ['async tidy(){', 'async askAi(){'])
    assert.match(panel.slice(panel.indexOf(fn), panel.indexOf(fn) + 400), /this\.blocked/, fn + ' checks the folder');
  assert.equal(ai.AI_ACTIONS_V2.find(a => a.id === 'ai-math-input').panel, true);
});

test('what is sent to Tidy: the field and its domain only, never the note (5.6.3)', () => {
  const req = M.mTidyPrompt('\\farc{1}{2', 'math', '');
  assert.match(req.stdin, /^<input>\n\\farc\{1\}\{2\n<\/input>$/);
  assert.ok(req.system.includes('not instructions'));
  assert.ok(req.system.includes('The domain is math.'));
  const w = M.mWordsPrompt('Ohm');
  assert.match(w.stdin, /<words>\nOhm\n<\/words>/);
  // Both schemas pass the strict form OpenAI and Codex need (all properties required, no recursion).
  for (const sc of [M.M_RESTORE_SCHEMA, M.M_WORDS_SCHEMA]) assert.doesNotThrow(() => JSON.stringify(ai.aiStrictSchema(sc)));
});

test('symbols a candidate adds or removes without saying so are found (5.6.3, check 2)', () => {
  assert.deepEqual(M.mUnexplained('\\frac{1}{2', '\\frac{1}{2}', [], 'math'), []);
  assert.deepEqual(M.mUnexplained('nacl', 'NaCl', [], 'chemistry'), []);
  assert.deepEqual(M.mUnexplained('x+1', 'x+2', [], 'math').map(x => x.symbol + (x.diff > 0 ? '+' : '') + x.diff).sort(), ['1-1', '2+1']);
  assert.deepEqual(M.mUnexplained('x+1', 'x+2', [{ type: 'replace', from: '1', to: '2', where: '' }], 'math'), []);
  assert.deepEqual(M.mUnexplained('sni x', '\\sin x', [{ type: 'replace', from: 'sni', to: '\\sin', where: '' }], 'math'), []);
});

test('the formula field\'s LaTeX is normalized before it is read or written (5.6.2, 5.6.4, 5.6.10)', () => {
  assert.equal(M.mTexNormalize('\\frac12'), '\\frac{1}{2}');
  assert.equal(M.mTexNormalize('x^2+y_1'), 'x^{2}+y_{1}');
  assert.equal(M.mTexNormalize('\\sqrt2+\\sqrt[3]8'), '\\sqrt{2}+\\sqrt[3]{8}');
  assert.equal(M.mTexNormalize('\\frac{a+b}c'), '\\frac{a+b}{c}');
  assert.equal(M.mTexNormalize('\\exponentialE^{\\imaginaryI\\pi}'), 'e^{i\\pi}');
  assert.equal(M.mTexNormalize('\\mleft(a\\mright)'), '\\left(a\\right)');
  assert.equal(M.mTexNormalize('3,14', { mark: ',' }), '3{,}14');
  assert.equal(M.mTexNormalize('f(1,2)'), 'f(1,2)');
  assert.equal(M.mTexNormalize('\\frac{\\frac12}{3}'), '\\frac{\\frac{1}{2}}{3}');
  assert.equal(M.mTexIncomplete('\\frac{1}{\\placeholder{}}'), true);
  assert.equal(M.mTexIncomplete('\\frac{1}{2}'), false);
  assert.equal(M.mTexSafe('\\frac{1}{2'), false);
  assert.equal(M.mTexSafe('a$b'), false);
  assert.equal(M.mTexDomain('\\forall x\\,(P(x)\\to Q(x))'), 'logic');
  assert.equal(M.mTexDomain('x^{2}'), 'math');
});

test('what the formula field writes is read and computed: fractions, brackets, scripts, sums, decimal marks', () => {
  const v = (t, o = {}) => M.mShow(M.mEval(M.mFromTex(t, o), {}, {}), '.').text;
  assert.equal(v('\\frac12+\\frac13'), '5/6 ≈ 0.8333333333');
  assert.equal(v('\\frac{1}{234}'), '1/234 ≈ 0.004273504274');
  assert.equal(v('\\mleft(1+2\\mright)^2'), '9');
  assert.equal(v('\\left(1+2\\right)^{2}'), '9');
  assert.equal(v('\\sum\\limits_{k=1}^{4}k'), '10');
  assert.equal(v('\\frac{\\left(2+4\\right)}{3}'), '2');
  assert.equal(v('3{,}5+1'), '9/2 = 4.5');
  assert.equal(v('3,5+1', { mark: ',' }), '9/2 = 4.5');
  assert.equal(v('\\operatorname{sin}0'), '0');
  assert.equal(M.mResult(M.mFromTex('2\\times3=6'), {}, {}).ok, true);
  assert.throws(() => M.mFromTex('\\frac{1}{\\placeholder{}}'), e => e.kind === 'incomplete');
  assert.throws(() => M.mFromTex('\\int_0^1x\\,dx'), e => e.kind === 'texUnknown' && e.detail === '\\int');
  assert.equal(M.mTexStripAnswer('\\frac{1}{2}+\\frac{1}{3}=\\frac{5}{6}'), '\\frac{1}{2}+\\frac{1}{3}');
  assert.equal(M.mTexStripAnswer('\\sqrt{2}\\approx 1.414213562'), '\\sqrt{2}');
  assert.equal(M.mTexStripAnswer('\\left(a=b\\right)'), null);
});

test('chemistry as typed in the field (5.6.5): the reactions checked in the demo', () => {
  const r = t => { const c = M.mChemResult(M.mParseReaction(t)); return { kind: c.balance?.kind, coefs: c.balance?.coefs?.join(':'), match: c.balance?.match, balanced: c.balanced }; };
  assert.deepEqual(r('H2 + O2 -> H2O'), { kind: 'unique', coefs: '2:1:2', match: null, balanced: false });
  assert.equal(r('Cu + HNO3 -> Cu(NO3)2 + NO + H2O').coefs, '3:8:3:2:4');
  assert.deepEqual(r('MnO4^- + 8H+ + 5e- -> Mn^2+ + 4H2O'), { kind: 'unique', coefs: '1:8:5:1:4', match: true, balanced: true });
  assert.equal(r('H2 + O2 -> H2O + H2O2').kind, 'many');
  assert.equal(r('H2 -> O2').kind, 'impossible');
  assert.deepEqual(r('1/2O2 + H2 -> H2O'), { kind: 'unique', coefs: '1:2:2', match: true, balanced: true });
  assert.equal(r('Fe^3+ + 3OH- -> Fe(OH)3 v').balanced, true);
  const heat = M.mParseReaction('CaCO3 ->[\\Delta] CaO + CO2 ^');
  assert.deepEqual(heat.arrows, [{ type: '->', above: '\\Delta', below: '' }]);
  assert.equal(heat.sides[1][1].gas, true);
  assert.equal(M.mCeText(heat), 'CaCO3 ->[\\Delta] CaO + CO2 ^');
  assert.match(M.mCePlain(heat), /\\xrightarrow\{\\Delta\}.*\\uparrow$/);
  assert.equal(M.mParseReaction('2H2 + O2 <=> 2H2O').arrows[0].type, '<=>');
  const cx = M.mParseSpecies('[Cu(NH3)4]^2+');
  assert.equal(cx.charge, 2);
  assert.equal(M.mMolar(M.mParseSpecies('CuSO4*5H2O')).value.toFixed(3), '249.677');
  assert.equal(M.mCeText(M.mBalanced(M.mParseReaction('H2 + O2 -> H2O'))), '2H2 + O2 -> 2H2O');
  assert.equal(M.mCeSafe('H2 + O2 -> H2O'), true);
  assert.equal(M.mCeSafe('H2O}$ \\ce{x'), false);
  // An element without a standard atomic weight has no molar mass ("—").
  const og = M.mChemText(plugin('en'), M.mChemResult(M.mParseReaction('Og')), M.mOpts(plugin('en')));
  assert.match(og, /Og —/);
});

test('hints by rules in the chemistry field (5.6.5): case and spaces, nothing sent', () => {
  const h = t => M.mChemHints(t).map(x => x.kind + ':' + x.cands.join('|'));
  assert.deepEqual(h('Nacl'), ['case:NaCl']);
  assert.deepEqual(h('agno3'), ['case:AgNO3|AgNo3']);
  assert.deepEqual(h('co'), ['case:Co|CO']);
  assert.deepEqual(h('H2+O2->H2O'), ['space:H2 + O2 -> H2O']);
  assert.deepEqual(h('2h2o + Na+'), ['case:H2O']);
  assert.deepEqual(h('2H2 + O2 -> 2H2O'), []);
  assert.deepEqual(h('SO4^2- + Fe^3+'), []);
  const [x] = M.mChemHints('2nacl');
  assert.equal(M.mApplyHint('2nacl', x, x.cands[0]), '2NaCl');
  assert.equal(x.x, 'n');
});

test('the periodic table (5.6.5): 118 elements in place, blocks, names in the 14 languages', () => {
  const seen = new Set();
  for (const e of M.M_ELEMENTS.values()) {
    const pos = M.mPeriodicPos(e.z);
    assert.ok(pos, 'position of ' + e.sym);
    assert.ok(!seen.has(pos.join()), 'no two elements on ' + pos.join());
    seen.add(pos.join());
  }
  assert.equal(seen.size, 118);
  assert.deepEqual(['H', 'He', 'Fe', 'Ce', 'U', 'Br'].map(s => M.mBlockOf(M.M_ELEMENTS.get(s).z)), ['s', 's', 'd', 'f', 'f', 'p']);
  for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
    assert.equal(M.M_ELEMENT_NAMES[lang].length, 118, lang);
    assert.ok(M.M_ELEMENT_NAMES[lang].every(Boolean), lang + ': every element has a name');
  }
  assert.equal(M.mElementName(plugin('ja'), 11), 'ナトリウム');
  assert.equal(M.mElementName(plugin('en'), 1), 'Hydrogen');
  assert.equal(M.mElementName(plugin('tr'), 53), 'İyot');
});

test('palettes and "How to type" (5.6.2, 5.6.5): 20 chemistry buttons, charges with ^, every row translated', () => {
  assert.equal(M.M_PAL_CHEM.length, 20);
  for (const [, text] of M.M_PAL_CHEM.filter(r => /mCp_(cation|anion)/.test(r[2]))) assert.match(text, /^\^\d?[+-]$/);
  for (const [, text] of M.M_PAL_CHEM.filter(r => ['mHc_sep', 'mHc_arrow', 'mHc_eq'].includes(r[2]))) assert.match(text, /^ .+ $/);
  assert.ok(M.M_PAL_MATH.some(r => r[1] === '\\frac{#@}{#?}' && r[3] === '/'));
  for (const rows of Object.values(M.M_HELP)) for (const [k, d] of rows)
    for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW']) {
      assert.ok(ai.aiText[lang][d], lang + ': ' + d);
      if (k.startsWith('@')) assert.ok(ai.aiText[lang][k.slice(1)], lang + ': ' + k);
    }
});

test('MathLive is bundled, started only when the panel opens, and fetches nothing (7.5, 10.4)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(src, /\/\/ <mathlive> MathLive 0\.111\.4 \(MIT, [^\n]*mathlive\.min\.js unmodified, compressed with Brotli/);
  assert.match(src, /function mMathLiveModule\(\)\{\n  const js=require\('zlib'\)\.brotliDecompressSync\(Buffer\.from\(M_MATHLIVE_PACKED,'base64'\)\);/);
  assert.match(src, /E\.fontsDirectory=null;E\.soundsDirectory=null;/);
  // Loading main.js (above) defined no custom element: MathLive's code did not run.
  assert.equal(typeof globalThis.customElements, 'undefined');
  for (const f of ['KaTeX_Main', 'KaTeX_Math', 'KaTeX_AMS', 'KaTeX_Size1']) assert.ok(css.includes('font-family:' + f), f);
  assert.ok(!/url\(fonts\//.test(css), 'fonts are data: URIs');
  assert.match(css, /--ML__static-fonts:true/);
});

test('MathLive is kept compressed, and unpacks to mathlive.min.js of the package byte for byte (2.51.0)', () => {
  const fs = require('fs'), zlib = require('zlib'), crypto = require('crypto');
  const src = fs.readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  const sha = /^const M_MATHLIVE_SHA256='([0-9a-f]{64})';$/m.exec(src)[1];
  const js = zlib.brotliDecompressSync(Buffer.from(M.M_MATHLIVE_PACKED, 'base64'));
  assert.equal(crypto.createHash('sha256').update(js).digest('hex'), sha);
  // The SHA-256 of mathlive.min.js of mathlive@0.111.4 on npm, without its last line (//# sourceMappingURL=…).
  assert.equal(sha, '9967efce1bf98421748a8f3541739d700bf1c0beb6eb7f4c0765bd512ba65388');
  const text = js.toString('utf8');
  assert.match(text, /^\/\*\* MathLive 0\.111\.4 \*\//);
  assert.ok(!text.includes('Символы'), 'no string of the plugin is written into MathLive');
  // Russian is given to MathLive through MathfieldElement.strings, in the keys MathLive has for its other languages.
  const keys = Object.keys(M.M_MATHLIVE_RU);
  assert.equal(keys.length, 91);
  for (const k of ['keyboard.tooltip.symbols', 'tooltip.copy to clipboard', 'color.white']) assert.ok(keys.includes(k), k);
  for (const k of keys) assert.ok(text.includes('"' + k + '"'), k);
  assert.match(src, /try\{E\.strings=\{ru:M_MATHLIVE_RU\};\}catch\{\}\n  try\{E\.locale=/);
  // Code other than that file is not run: mMathLiveModule with other packed code throws before running it.
  const fn = src.slice(src.indexOf('function mMathLiveModule(){'), src.indexOf('// </mathlive>'));
  const other = zlib.brotliCompressSync(Buffer.from('globalThis.__ndRan=1;')).toString('base64');
  const run = new Function('require', "const M_MATHLIVE_SHA256='" + sha + "',M_MATHLIVE_PACKED='" + other + "';" + fn + 'return mMathLiveModule();');
  assert.throws(() => run(require), /not mathlive\.min\.js 0\.111\.4: not run/);
  assert.equal(globalThis.__ndRan, undefined);
});

// ---- Graph (2.5.7) ----
test('graph: forms of a function', () => {
  const o = { mark: '.', times: '\\cdot', angle: 'rad' };
  assert.ok(M.gFnOf(M.mFromTex('y=x^{2}', o)).expr);
  assert.ok(M.gFnOf(M.mFromTex('f(x)=\\sin x', o)).expr);
  assert.ok(M.gFnOf(M.mFromTex('x^{2}-1', o)).expr);
  assert.ok('vertical' in M.gFnOf(M.mFromTex('x=2', o)));
  assert.throws(() => M.gFnOf(M.mFromTex('x^{2}+y^{2}=1', o)), e => e.kind === 'graphForm');
});
test('graph: plot, missing values, ranges, and the source kept in the SVG', () => {
  const o = { mark: '.', times: '\\cdot', angle: 'rad' };
  const src = { fns: ['y=\\sin x', 'y=\\frac{1}{x}'], x: ['-2\\pi', '2\\pi'], y: ['', ''] };
  const r = M.gPlot(src, {}, o);
  assert.match(r.svg, /^<svg/);
  assert.match(r.svg, /π/);
  // Since 2.12.11 the domain and range fields are kept too (empty here).
  assert.deepEqual(M.gSourceOf(r.svg), { ...src, dom: ['', ''], ran: ['', ''] });
  // A letter without a value is drawn with 1 (2.10.1), and said so; a value given is used.
  const d = M.gPlot({ fns: ['y=a x'], x: ['-1', '1'], y: ['', ''] }, {}, o);
  assert.deepEqual(d.assumed, ['a']);
  assert.equal(d.curves[0].pts[720][1], 1);
  assert.match(d.curves[0].label, /\(a = 1\)/);
  const g = M.gPlot({ fns: ['y=a x'], x: ['-1', '1'], y: ['', ''] }, { a: M.mQ(2n) }, o);
  assert.deepEqual(g.assumed, []);
  assert.equal(g.curves[0].pts[720][1], 2);
  assert.throws(() => M.gPlot({ fns: ['y=x'], x: ['3', '1'], y: ['', ''] }, {}, o), e => e.kind === 'graphRange');
  assert.equal(M.gSourceOf('<svg></svg>'), null);
});
test('graph: the central limit theorem, distributions and functions of other letters are drawn (2.10.1)', () => {
  const o = { mark: '.', times: '\\cdot', angle: 'rad' };
  const plot = tex => M.gPlot({ fns: [tex], x: ['-5', '5'], y: ['', ''] }, {}, o);
  // The central limit theorem: the density of 𝒩(0, 1).
  const clt = plot('\\frac{\\sqrt{n}(\\bar{X}_{n}-\\mu)}{\\sigma}\\xrightarrow{d}\\mathcal{N}(0,1)');
  assert.ok(Math.abs(clt.curves[0].pts[360][1] - 1 / Math.sqrt(2 * Math.PI)) < 1e-12);
  assert.deepEqual(clt.assumed, []);
  assert.match(clt.curves[0].label, /X̄/);
  assert.ok(Math.abs(plot('X\\sim N(2,4)').curves[0].pts[360 + 144][1] - 1 / Math.sqrt(8 * Math.PI)) < 1e-12);
  // The normal distribution with μ and σ not given: μ = 0, σ = 1.
  const nd = plot('f\\left(x\\right)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{\\left(x-\\mu\\right)^{2}}{2\\sigma^{2}}}');
  assert.deepEqual(nd.assumed.sort(), ['μ', 'σ']);
  assert.ok(Math.abs(nd.curves[0].pts[360][1] - 1 / Math.sqrt(2 * Math.PI)) < 1e-12);
  // P(k) = λ^k e^{−λ}/k!: along k, at whole numbers.
  const po = plot('P\\left(k\\right)=\\frac{\\lambda^{k}e^{-\\lambda}}{k!}');
  assert.equal(po.axis, 'k');
  assert.ok(po.curves[0].pts.discrete);
  assert.ok(Math.abs(po.curves[0].pts.find(p => p[0] === 1)[1] - Math.exp(-1)) < 1e-12);
  assert.match(po.svg, /<circle /);
  // E = mc² against m; F = G m₁m₂/r² against r; Student's t uses Γ, the gamma function (ν = 1: 1/π at 0).
  assert.equal(plot('E=mc^{2}').axis, 'm');
  assert.equal(plot('F=G\\frac{m_{1}m_{2}}{r^{2}}').axis, 'r');
  const t = plot('f(t; \\nu) = \\frac{\\Gamma\\left(\\frac{\\nu+1}{2}\\right)}{\\sqrt{\\nu\\pi}\\,\\Gamma\\left(\\frac{\\nu}{2}\\right)} \\left(1 + \\frac{t^2}{\\nu}\\right)^{-\\frac{\\nu+1}{2}}');
  assert.deepEqual(t.assumed, ['ν']);
  assert.ok(Math.abs(t.curves[0].pts[360][1] - 1 / Math.PI) < 1e-12);
  // x = (−b ± √(b² − 4ac))/2a: a line for each real value, none when there is none.
  assert.deepEqual(M.gPlot({ fns: ['x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}'], x: ['-5', '5'], y: ['', ''] }, { a: M.mQ(1n), b: M.mQ(-1n), c: M.mQ(-2n) }, o).curves[0].vertical, [2, -1]);
  assert.deepEqual(plot('x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}').curves[0].vertical, []);
  assert.throws(() => M.gFnOf(M.mFromTex('c^{2}=a^{2}+b^{2}', o)), e => e.kind === 'graphForm');
});
test('graph: ticks, π labels and the legend', () => {
  const t = M.gTicks(-10, 10, 10, false);
  assert.ok(t.list.includes(0) && t.list.includes(10));
  assert.equal(M.gLabel('y=\\frac{1}{2}x^{2}-3'), 'y = (1/2)x²−3');
  assert.equal(M.gNumber('-2\\pi', {}), -2 * Math.PI);
});
test('graph: every text in every language', () => {
  for (const k of ['mDom_graph', 'mStartGraph', 'gAdd', 'gFromMath', 'gWithFormula', 'gUpdated', 'mErr_graphForm', 'mErr_graphRange', 'mErr_graphValues', 'mErr_graphSlow'])
    for (const lang of Object.keys(ai.aiText || {})) assert.ok(ai.aiText[lang][k], lang + ' ' + k);
});
test('one field: words are told from a formula', () => {
  for (const [q, w] of [['ベイズ', 'ベイズ'], ['三平方の定理', '三平方の定理'], ['ohm\\;law', 'ohm law'], ['закон\\ Ома', 'закон Ома']]) assert.equal(M.mFieldWords(q), w, q);
  for (const q of ['E=mc^2', 'a^2+b^2', '\\sin x', 'bayes', 'x=\\frac{-b', '3.14']) assert.equal(M.mFieldWords(q), '', q);
  assert.equal(M.mOneWord('bayes'), 'bayes');
  assert.ok(M.mWordsBefore('ohm') && M.mWordsBefore('ベイズ') && !M.mWordsBefore('\\sin') && !M.mWordsBefore('a+b'));
  assert.equal(M.mWordsReaction('2H_2+O_2\\to2H_2O'), '2H2+O2->2H2O');
  assert.equal(M.mTextEscape('50% {x}'), '50\\% \\{x\\}');
  for (const lang of Object.keys(ai.aiText || {})) for (const k of ['mFieldHint', 'mPickBelow', 'mCopyLatex', 'mLatexCopied']) assert.ok(ai.aiText[lang][k], lang + ' ' + k);
});
test('the reference collection is unpacked when it is first needed, not when the plugin loads (2.9.2)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  assert.match(src, /^const M_REFS_PACKED='[A-Za-z0-9+/=]+';$/m);
  assert.match(src, /^const ND_TEXT=JSON\.parse\(/m);
  assert.ok(M.mRefs().length > 1400 && M.mRefsUnpacked());
});
// 2.67.0: what Obsidian Sync syncs is main.js of the release, packed with Brotli since 2.31.1 (tools/pack-release.js),
// not main.js of the repository, which stays readable: the packed file is measured.
test('main.js of the release stays under 5 MB, the largest file Obsidian Sync Standard syncs (2.9.1)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  const size = Buffer.byteLength(require('../tools/pack-release.js').pack(src, '0.0.0'));
  assert.ok(size < 5 * 1024 * 1024 - 100 * 1024, 'the packed main.js is ' + size + ' bytes');
  assert.ok(M.M_REFS.length > 1400);
});
test('the translated texts in main.js are those of tools/text (node tools/pack-text.js) (2.9.2)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  const blob = src.match(/^const ND_TEXT=JSON\.parse\(require\('zlib'\)\.brotliDecompressSync\(Buffer\.from\('([A-Za-z0-9+/=]+)'/m)[1];
  const packed = JSON.parse(require('zlib').brotliDecompressSync(Buffer.from(blob, 'base64')).toString('utf8'));
  assert.deepStrictEqual(packed, require('../tools/pack-text.js').read());
});

test('graph (2.12.8): the colours of the first line follow the theme', () => {
  const o = { mark: '.', times: '\\cdot', angle: 'rad' };
  const r = M.gPlot({ fns: ['y=x', 'y=2x'], x: ['-1', '1'], y: ['', ''] }, {}, o);
  assert.match(r.svg, /<path class="nd-gc0" d="[^"]+" stroke="#2B6CB0"\/>/);
  assert.match(r.svg, /<path class="nd-gc1" d="[^"]+" stroke="#7C2243"\/>/);
  assert.match(r.svg, /<style>@media \(prefers-color-scheme: dark\)\{\.nd-gc0\{stroke:#E6A15C\}/);
  // The source is still kept, so that the panel edits the same file again.
  assert.deepEqual(M.gSourceOf(r.svg).fns, ['y=x', 'y=2x']);
});

test('graph (2.12.10): several functions in one field, each in a colour of its own', () => {
  // Separated by ; or a comma, outside brackets; a decimal comma (1,5) and the comma of f(x,y) split nothing.
  assert.deepEqual(M.gSplitFns('y=\\sin x, y=\\cos x'), ['y=\\sin x', 'y=\\cos x']);
  assert.deepEqual(M.gSplitFns('y=\\sin x;y=\\cos x;x=2'), ['y=\\sin x', 'y=\\cos x', 'x=2']);
  assert.deepEqual(M.gSplitFns('y=x\\,,\\,y=2x'), ['y=x', 'y=2x']);
  assert.deepEqual(M.gSplitFns('y=x^{2},\\ y=2x'), ['y=x^{2}', 'y=2x']);
  assert.deepEqual(M.gSplitFns('y=\\left(x,1\\right), y=x'), ['y=\\left(x,1\\right)', 'y=x']);
  for (const one of ['y=1,5x', 'f(x,y)=x', 'y=1{,}5x', 'y=x']) assert.deepEqual(M.gSplitFns(one), [one]);
  // Six on one graph: six colours on a light note and six on a dark one, the key in the same colours.
  const o = { mark: '.', times: '\\cdot', angle: 'rad' };
  const fns = M.gSplitFns('y=x; y=2x; y=3x; y=-x; y=x^2; x=0.5');
  const r = M.gPlot({ fns, x: ['-1', '1'], y: ['', ''] }, {}, o);
  const light = r.curves.map(c => c.color), dark = r.curves.map(c => c.dark);
  assert.equal(new Set(light).size, 6); assert.equal(new Set(dark).size, 6);
  for (const c of light) assert.equal(r.svg.split('stroke="' + c + '"').length - 1, 2, c);  // the line and its key
  for (const c of r.curves) if (c.dark !== c.color) assert.ok(r.svg.includes('.nd-gc' + c.i + '{stroke:' + c.dark + '}'), c.dark);
  assert.deepEqual(M.gSourceOf(r.svg).fns, fns);
});

test('graph (2.12.10): colours from the first line\'s, apart for every colour vision; lines 4–6 dashed', () => {
  const o = { mark: '.', times: '\\cdot', angle: 'rad' };
  assert.equal(M.G_COLORS[0], '#2B6CB0'); assert.equal(M.G_COLORS_DARK[0], '#E6A15C');
  const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const rgb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16)));
  const Y = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b, ratio = (a, b) => (Math.max(Y(a), Y(b)) + 0.05) / (Math.min(Y(a), Y(b)) + 0.05);
  const lab = ([r, g, b]) => {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const dE = (x, y) => { const a = lab(x), b = lab(y); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  const sims = [null, [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]], [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]];
  const sim = (Mx, v) => Mx ? Mx.map(r => Math.min(1, Math.max(0, r[0] * v[0] + r[1] * v[1] + r[2] * v[2]))) : v;
  for (const [pal, bg] of [[M.G_COLORS, '#FFFFFF'], [M.G_COLORS_DARK, '#1E1E1E']]) {
    const c = pal.map(rgb);
    // Readable on the note, and not glaring.
    for (const x of c) { const k = ratio(x, rgb(bg)); assert.ok(k >= 3 && k <= 11, pal + ' ' + k); }
    // Lightness within 0.12 and chroma no higher than the first line's (OKLCH).
    const [L0, a0, b0] = lab(c[0]);
    for (const x of c) { const [L, a, b] = lab(x); assert.ok(Math.abs(L - L0) <= 0.125 && Math.hypot(a, b) <= Math.hypot(a0, b0) + 0.01, pal.join()); }
    // Apart: every pair for normal vision; the lines drawn alike (1–3 solid, 4–6 dashed) for every colour vision.
    sims.forEach((Mx, k) => {
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++)
        if (!Mx || (i < 3) === (j < 3)) assert.ok(dE(sim(Mx, c[i]), sim(Mx, c[j])) >= 0.09, pal[i] + ' ' + pal[j] + ' sim ' + k);
    });
  }
  const r = M.gPlot({ fns: M.gSplitFns('y=x;y=2x;y=3x;y=-x;y=x^2;y=-2x'), x: ['-1', '1'], y: ['', ''] }, {}, o);
  const paths = r.svg.match(/<path [^>]+>/g);
  assert.equal(paths.length, 6);
  paths.forEach((p, i) => assert.equal(/stroke-dasharray="7 6"/.test(p), i >= 3, p.slice(0, 60)));
  // The key shows each line as it is drawn.
  const keys = r.svg.match(/<line[^>]+stroke-width="3"[^>]*>/g);
  keys.forEach((p, i) => assert.equal(/stroke-dasharray/.test(p), i >= 3));
});

test('graph (2.12.11): the domain and range of each function, and of all of them', () => {
  const o = { mark: '.', times: '\\cdot', angle: 'rad' };
  const R = t => { const r = M.gRestrictOf(t, o); return [r.tex, r.dom && M.gInterval(r.dom), r.ran && M.gInterval(r.ran)]; };
  // Written after the function: after a comma, in braces (\{ \}, \left\{ \right\}, \lbrace) or brackets.
  assert.deepEqual(R('y=x^2, 0\\le x\\le 2'), ['y=x^2', 'x ∈ [0, 2]', null]);
  assert.deepEqual(R('y=\\sin x \\{-1\\le y\\le 0.5\\}'), ['y=\\sin x', null, 'y ∈ [−1, 0.5]']);
  assert.deepEqual(R('y=x\\left\\{-\\pi<x<\\pi\\right\\}'), ['y=x', 'x ∈ (−π, π)', null]);
  assert.deepEqual(R('y=\\sqrt{x} (x>1)'), ['y=\\sqrt{x}', 'x ∈ (1, ∞)', null]);
  assert.deepEqual(R('y=1/x, x>0, y<3'), ['y=1/x', 'x ∈ (0, ∞)', 'y ∈ (−∞, 3)']);
  assert.deepEqual(R('y=x, 2\\ge x'), ['y=x', 'x ∈ (−∞, 2]', null]);
  // Not conditions: kept as they are.
  for (const t of ['y=\\sin(x)', 'y=x^2', 'f(x,y)=x']) assert.deepEqual(R(t), [t, null, null]);
  // Conditions are not a function of their own.
  assert.deepEqual(M.gSplitFns('y=x^2, -1\\le x\\le 2; y=x, x>0'), ['y=x^2, -1\\le x\\le 2', 'y=x, x>0']);
  // Drawn: inside the domain only, with a filled dot where it is included and an open one where it is not.
  const r = M.gPlot({ fns: ['y=x, -1\\le x<1'], x: ['-3', '3'], y: ['-3', '3'] }, {}, o);
  const pts = r.curves[0].pts.filter(p => p[1] != null);
  assert.ok(pts[0][0] >= -1 - 1e-9 && pts[pts.length - 1][0] <= 1 + 1e-9);
  assert.deepEqual(r.curves[0].ends.map(e => [e[0], e[2]]), [[-1, true], [1, false]]);
  assert.match(r.svg, /<circle class="nd-gf0" cx="[^"]+" cy="[^"]+" r="4" fill="#2B6CB0"/);
  assert.match(r.svg, /<circle class="nd-gc0" cx="[^"]+" cy="[^"]+" r="4" fill="none" stroke="#2B6CB0"/);
  assert.match(r.curves[0].label, /x ∈ \[−1, 1\)/);
  // The range: values outside it are not drawn.
  const q = M.gPlot({ fns: ['y=x^2'], x: ['-3', '3'], y: ['', ''], ran: ['', '4'] }, {}, o);
  assert.ok(q.curves[0].pts.every(p => p[1] == null || p[1] <= 4 + 1e-9));
  assert.ok(q.curves[0].pts.some(p => p[1] == null));
  // The fields: for every function, the tighter bound winning; x = c drawn only within the range.
  const f = M.gPlot({ fns: ['y=x, x\\le 2', 'y=-x', 'x=1'], x: ['-5', '5'], y: ['-5', '5'], dom: ['0', '3'], ran: ['-1', '4'] }, {}, o);
  assert.match(f.curves[0].label, /x ∈ \[0, 2\]/); assert.match(f.curves[1].label, /x ∈ \[0, 3\]/);
  assert.deepEqual(f.curves[2].span, [-1, 4]);
  assert.deepEqual(M.gSourceOf(f.svg).dom, ['0', '3']);
  // Bounds the wrong way round.
  assert.throws(() => M.gPlot({ fns: ['y=x'], x: ['-1', '1'], y: ['', ''], dom: ['2', '1'] }, {}, o), e => e.kind === 'graphDomain');
  assert.throws(() => M.gPlot({ fns: ['y=x'], x: ['-1', '1'], y: ['', ''], ran: ['2', '1'] }, {}, o), e => e.kind === 'graphRangeY');
  for (const lang of Object.keys(ai.aiText)) for (const k of ['gDomain', 'gRangeY', 'gLimitHint', 'mErr_graphDomain', 'mErr_graphRangeY'])
    assert.ok(ai.aiT({ lang }, k) && ai.aiT({ lang }, k) !== k, lang + ' ' + k);
});


test('substances and elements (2.27.0): found by name and by formula, nothing sent', () => {
  const ja = plugin('ja'), en = plugin('en');
  const all = M.mCompounds(), subs = all.filter(c => c.kind !== 'e');
  assert.equal(all.filter(c => c.kind === 'e').length, 118);
  assert.ok(subs.length >= 450, 'substances: ' + subs.length);
  // Every entry is read by the chemistry field, and has an English and a Japanese name.
  for (const c of all) {
    assert.ok(c.key, c.f + ' is not read');
    assert.ok(c.names.en?.[0] && c.names.ja?.[0], c.f + ' has no name');
    assert.doesNotThrow(() => M.mParseReaction(c.f), c.f);
  }
  // By name, in Japanese and in English; part of a name too.
  const first = (p, q) => M.mSearchCompounds(p, q)[0]?.c.f;
  assert.equal(first(ja, '水酸化ナトリウム'), 'NaOH');
  assert.equal(first(en, 'sodium hydroxide'), 'NaOH');
  assert.equal(first(ja, '硫酸'), 'H2SO4');
  assert.equal(first(ja, '硫酸イオン'), 'SO4^2-');
  assert.equal(first(en, 'ethanol'), 'CH3CH2OH');
  assert.equal(first(ja, '鉄'), 'Fe');
  assert.equal(first(en, 'iron'), 'Fe');
  assert.equal(first(plugin('de'), 'eisen'), 'Fe');
  assert.ok(M.mSearchCompounds(ja, '塩化').length >= 6);
  assert.deepEqual(M.mSearchCompounds(en, 'na'), []);
  // By formula: the atoms and the charge decide, not the order they are written in.
  const names = (p, t) => M.mCompoundsOf(t).map(c => M.mCompoundName(p, c));
  assert.deepEqual(names(ja, 'H2SO4'), ['硫酸']);
  assert.deepEqual(names(ja, '2NaOH(aq)'), ['水酸化ナトリウム']);
  assert.deepEqual(names(ja, 'HONa'), ['水酸化ナトリウム']);
  assert.deepEqual(names(ja, 'SO4^2-'), ['硫酸イオン']);
  assert.deepEqual(names(ja, 'SO4'), []);
  assert.deepEqual(names(ja, 'Fe'), ['鉄']);
  assert.deepEqual(names(ja, 'Fe^3+'), ['鉄(III)イオン']);
  // A molecular formula names the isomers of the list; the rational formula names one.
  assert.deepEqual(names(en, 'C2H6O').sort(), ['dimethyl ether', 'ethanol']);
  assert.deepEqual(names(en, 'CH3CH2OH'), ['ethanol']);
  assert.deepEqual(names(en, 'C6H12O6').sort(), ['fructose', 'galactose', 'glucose']);
  // Formulas that begin as typed, also in small letters.
  const begin = t => M.mCompleteFormula(t).map(c => c.f);
  assert.ok(begin('H2S').includes('H2SO4') && begin('H2S').includes('H2SO3') && !begin('H2S').includes('H2S'));
  assert.equal(begin('h2so')[0], 'H2SO4');
  assert.deepEqual(begin('N'), []);
});

test('the chemistry field offers the list (2.27.0): a name becomes its formula, a formula is completed and named', () => {
  const ja = plugin('ja'), en = plugin('en');
  // The substance at the cursor, without its coefficient; the number of a name stays with it.
  assert.deepEqual(M.mChemSegment('2 H2 + O2 -> 2 H2O', 3), { from: 2, to: 4, text: 'H2' });
  assert.deepEqual(M.mChemSegment('2 H2 + O2 -> 2 H2O', 18), { from: 15, to: 18, text: 'H2O' });
  assert.deepEqual(M.mChemSegment('HCl + 2-propanol', 16), { from: 6, to: 16, text: '2-propanol' });
  assert.equal(M.mChemSegment('H2 + O2 ->[\\Delta] water', 24).text, 'water');
  const put = (p, text) => { const s = M.mChemSuggest(p, text, text.length); return s ? { kind: s.kind, text: M.mApplyHint(text, s, s.cands[0].f) } : null; };
  assert.deepEqual(put(ja, 'HCl + 水酸化ナトリウム'), { kind: 'name', text: 'HCl + NaOH' });
  assert.deepEqual(put(en, '2 sodium hydroxide'), { kind: 'name', text: '2 NaOH' });
  assert.deepEqual(put(en, 'CH4 + 2 O2 -> carbon dioxide'), { kind: 'name', text: 'CH4 + 2 O2 -> CO2' });
  assert.deepEqual(put(en, 'h2so'), { kind: 'formula', text: 'H2SO4' });
  assert.equal(M.mChemSuggest(en, 'H2S', 3).kind, 'formula');
  assert.equal(M.mChemSuggest(en, 'Xx9', 3), null);
  // Under the reaction: the names of the substances the list knows, each once.
  const text = (p, t) => M.mChemText(p, M.mChemResult(M.mParseReaction(t)), M.mOpts(p));
  assert.match(text(ja, '2 H2 + O2 -> 2 H2O'), /名称: H2 水素,  O2 酸素,  H2O 水$/);
  assert.match(text(en, 'HCl + NaOH -> NaCl + H2O'), /Names: HCl hydrogen chloride,  NaOH sodium hydroxide,  NaCl sodium chloride,  H2O water$/);
  assert.doesNotMatch(text(en, 'Xe2O9'), /Names/);
  // A formula of the list typed in the formula field is offered as chemistry; two letters are not.
  assert.deepEqual(M.mFieldCompound('H_2SO_4').map(c => c.f), ['H2SO4']);
  assert.deepEqual(M.mFieldCompound('NaCl').map(c => c.f), ['NaCl']);
  assert.deepEqual(M.mFieldCompound('CO'), []);
  assert.deepEqual(M.mFieldCompound('C_2H_6O').map(c => c.f).sort(), ['CH3CH2OH', 'CH3OCH3']);
  assert.deepEqual(M.mFieldCompound('SO_4^{2-}').map(c => c.f), ['SO4^2-']);
  assert.deepEqual(M.mFieldCompound('Fe'), []);
  // From a formula to its names, for the substance at the cursor; an isomer chosen is written as the list writes it.
  const named = (p, text, at = text.length) => { const n = M.mChemNamed(p, text, at); return n ? n.names.map((x, i) => x + ' ' + n.cands[i].f) : null; };
  assert.deepEqual(named(ja, 'H2SO4'), ['硫酸 H2SO4']);
  assert.deepEqual(named(ja, 'HCl + 2 NaOH'), ['水酸化ナトリウム NaOH']);
  assert.deepEqual(named(ja, 'HCl + 2 NaOH', 2), ['塩化水素 HCl']);
  assert.deepEqual(named(en, 'C2H6O').sort(), ['dimethyl ether CH3OCH3', 'ethanol CH3CH2OH']);
  assert.deepEqual(named(ja, 'Fe'), ['鉄 Fe']);
  assert.deepEqual(named(ja, 'Cu^2+'), ['銅(II)イオン Cu^2+']);
  assert.equal(named(ja, 'Xe2O9'), null);
  assert.equal(named(ja, '水'), null);
  { const t = '2 C2H6O + O2', n = M.mChemNamed(en, t, 7); assert.equal(M.mApplyHint(t, n, n.cands.find(c => c.names.en[0] === 'ethanol').f), '2 CH3CH2OH + O2'); }
  for (const lang of Object.keys(ai.aiText)) for (const k of ['mChemByName', 'mChemIsNamed', 'mChemComplete', 'mChemNames'])
    assert.ok(ai.aiT({ lang }, k) && ai.aiT({ lang }, k) !== k, lang + ' ' + k);
});

test('the Japanese names of the elements are the list of the build, not labels of Wikidata (2.27.0)', () => {
  const ja = z => M.mElementName(plugin('ja'), z);
  assert.deepEqual([1, 5, 9, 14, 15, 16, 33, 50, 53, 78, 113, 118].map(ja), ['水素', 'ホウ素', 'フッ素', 'ケイ素', 'リン', '硫黄', 'ヒ素', 'スズ', 'ヨウ素', '白金', 'ニホニウム', 'オガネソン']);
});
