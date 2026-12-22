// Tests for 2.75.0: Collect related documents (papers, reports and white papers of any date, their PDFs saved).
// The pages, PDFs and Crossref are fakes passed to aiPapersCollect; the one network test uses a local server.
// Run: node --test test/v2750.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const http = require('http');

class Stub { constructor() {} }
const obsidian = new Proxy({ normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {} }, { get: (t, k) => k in t ? t[k] : Stub });
const load = Module._load;
Module._load = function (request, ...rest) { return request === 'obsidian' ? obsidian : load.call(this, request, ...rest); };
const ai = require('../main.js').aiInternals;
const LANGS = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'ru', 'vi', 'zh-CN', 'zh-TW'];

const page = (head, title = 'Site page') => `<!doctype html><html><head><title>${title}</title>${head}</head><body>x</body></html>`;
const PDF = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n');

test('2.75.0: the action, its place in the menu after Collect the latest, its emoji and its window', () => {
  const a = ai.aiAction('ai-papers');
  assert.ok(a && a.papersPicker && a.noteInput && a.tools === 'websearch' && a.model === 'opus');
  assert.ok(ai.aiTuneInWindow(a));
  const d = ai.AI_MENU_DEFAULT;
  assert.equal(d[d.indexOf('ai-latest') + 1], 'ai-papers');
  assert.equal(ai.AI_MENU_EMOJI['ai-papers'], '📜');
  // A minute or so for each document on top of the search.
  assert.ok(a.timeoutSec({ s: { ai: { timeout: 120 } } }, { option: { count: 10 } }) >= 400);
  for (const lang of LANGS) {
    const t = ai.aiT({ lang }, 'papers');
    assert.ok(t && t !== 'papers' && !t.endsWith('…'), lang);
    if (lang !== 'en') assert.notEqual(t, ai.aiT({ lang: 'en' }, 'papers'), lang);
    for (const k of ['ppDone', 'ppSkipped', 'ppBig', 'ppNoteName', 'ph_docs', 'ppCalls']) assert.ok(ai.aiText[lang][k], lang + '.' + k);
  }
  assert.equal(ai.aiT({ lang: 'ja' }, 'papers'), '関連資料を集める');
});

test('2.75.0: DOIs from links and tags; titles of the same document', () => {
  assert.equal(ai.aiDoiOf('https://doi.org/10.1038/s41586-020-2649-2'), '10.1038/s41586-020-2649-2');
  assert.equal(ai.aiDoiOf('https://onlinelibrary.wiley.com/doi/10.1002/anie.202012345/full'), '10.1002/anie.202012345');
  assert.equal(ai.aiDoiOf('https://www.jstage.jst.go.jp/article/x/1/1/1_1/_pdf?doi=10.1234%2Fabc.5'), '10.1234/abc.5');
  assert.equal(ai.aiDoiOf('doi:10.5555/12345678.'), '10.5555/12345678');
  assert.equal(ai.aiDoiOf('https://arxiv.org/abs/1706.03762'), '');
  assert.ok(ai.aiTitleNear('[1706.03762] Attention Is All You Need', 'Attention Is All You Need'));
  assert.ok(ai.aiTitleNear('Attention is all you need | Proceedings of NeurIPS', 'Attention Is All You Need'));
  assert.ok(ai.aiTitleNear('令和6年版 情報通信白書', '令和6年版情報通信白書（総務省）'));
  assert.ok(!ai.aiTitleNear('Deep Residual Learning for Image Recognition', 'Attention Is All You Need'));
  assert.ok(!ai.aiTitleNear('Home', 'Attention Is All You Need'));
});

test('2.75.0: what a page says of its document: citation tags, a relative PDF link, the year', () => {
  const m = ai.aiPpMeta(page('<meta name="citation_title" content="Attention Is All You Need"><meta name="citation_author" content="Ashish Vaswani"><meta name="citation_author" content="Noam Shazeer"><meta name="citation_publication_date" content="2017/06/12"><meta name="citation_pdf_url" content="/pdf/1706.03762"><meta name="citation_journal_title" content="NeurIPS"><meta name="citation_doi" content="10.48550/arXiv.1706.03762">'), 'https://arxiv.org/abs/1706.03762');
  assert.equal(m.title, 'Attention Is All You Need');
  assert.ok(m.cite);
  assert.deepEqual(m.authors, ['Ashish Vaswani', 'Noam Shazeer']);
  assert.equal(m.pdf, 'https://arxiv.org/pdf/1706.03762');
  assert.equal(m.year, '2017');
  assert.equal(m.source, 'NeurIPS');
  assert.equal(m.doi, '10.48550/arXiv.1706.03762');
  const plain = ai.aiPpMeta(page('<meta property="og:site_name" content="Agency">'), 'https://example.org/report');
  assert.equal(plain.title, 'Site page');
  assert.ok(!plain.cite);
  assert.equal(plain.pdf, '');
});

// A fake web: pages by URL, PDFs by URL, Crossref by DOI.
function fakeWeb() {
  const pages = {
    'https://arxiv.org/abs/1706.03762': page('<meta name="citation_title" content="Attention Is All You Need"><meta name="citation_author" content="A. Vaswani"><meta name="citation_author" content="N. Shazeer"><meta name="citation_author" content="N. Parmar"><meta name="citation_author" content="J. Uszkoreit"><meta name="citation_date" content="2017"><meta name="citation_pdf_url" content="https://arxiv.org/pdf/1706.03762">'),
    'https://example.org/wrong': page('<meta name="citation_title" content="A Study of Something Else Entirely">'),
    'https://www.soumu.go.jp/johotsusintokei/whitepaper/r06.html': page('', '令和6年版 情報通信白書｜総務省'),
  };
  const pdfs = { 'https://arxiv.org/pdf/1706.03762': PDF, 'https://www.soumu.go.jp/whitepaper/r06/pdf/all.pdf': PDF };
  const calls = [];
  const get = async (url, signal, max) => {
    calls.push(url);
    if (url === 'https://example.org/huge.pdf') return { url, status: 200, pdf: true, data: null };
    if (url === 'https://www.sciencedirect.com/science/article/pii/S0001') return { url, status: 403 };
    if (pdfs[url]) return { url, status: 200, pdf: true, data: pdfs[url] };
    if (pages[url]) return { url, status: 200, meta: ai.aiPpMeta(pages[url], url) };
    return null;
  };
  const crossref = async doi => doi === '10.1016/j.x.2020.01.001' ? { title: 'Deep Learning in Medicine: A Review', authors: ['B. Author'], year: '2020', source: 'Journal X', url: 'https://doi.org/' + doi, pdf: '' } : null;
  return { fetchers: { get, crossref }, calls };
}
const item = (o) => ({ kind: 'paper', title: '', url: '', pdf: '', authors: '', source: '', year: '', summary: 'About it.', ...o });
const SUGGESTED = [
  item({ title: 'Attention Is All You Need', url: 'https://arxiv.org/abs/1706.03762', year: '2017' }),
  item({ title: 'A paper that does not exist', url: 'https://example.org/made-up' }),
  item({ title: 'Attention Is All You Need', url: 'https://example.org/wrong' }),
  item({ title: 'Attention Is All You Need', url: 'https://arxiv.org/pdf/1706.03762' }),
  item({ kind: 'report', title: '令和6年版 情報通信白書', url: 'https://www.soumu.go.jp/johotsusintokei/whitepaper/r06.html', pdf: 'https://www.soumu.go.jp/whitepaper/r06/pdf/all.pdf', authors: '総務省' }),
  item({ title: 'Deep Learning in Medicine: A Review', url: 'https://www.sciencedirect.com/science/article/pii/S0001', pdf: 'https://doi.org/10.1016/j.x.2020.01.001' }),
  item({ kind: 'report', title: 'A huge report', url: 'https://example.org/huge.pdf' }),
];
const collect = (o, items = SUGGESTED) => {
  const web = fakeWeb(), systems = [];
  const callCli = async req => { systems.push(req); return { items }; };
  return ai.aiPapersCollect({}, { topic: 'transformers', kinds: 'all', count: 10, pdf: true, ...o }, { signal: new AbortController().signal, callCli, fetchers: web.fetchers }).then(r => ({ ...r, web, systems }));
};

test('2.75.0: only documents whose page or PDF responds and whose title matches; the same document once; PDFs whole', async () => {
  const r = await collect({});
  assert.equal(r.systems[0].tools, 'websearch');
  assert.match(r.systems[0].system, /of any date/);
  assert.match(r.systems[0].stdin, /<topic>\ntransformers\n<\/topic>/);
  assert.deepEqual(r.items.map(x => x.title), ['Attention Is All You Need', '令和6年版 情報通信白書', 'Deep Learning in Medicine: A Review', 'A huge report']);
  const [att, wp, cr, huge] = r.items;
  // The PDF the page names, fetched and kept.
  assert.equal(att.pdfUrl, 'https://arxiv.org/pdf/1706.03762');
  assert.ok(att.data.equals(PDF));
  assert.equal(att.authors.length, 4);
  assert.equal(att.year, '2017');
  // A report without citation tags: its page title is near the one suggested; the PDF suggested is fetched.
  assert.ok(wp.data && wp.kind === 'report');
  assert.deepEqual(wp.authors, ['総務省']);
  // A page that refuses robots, checked by its DOI at Crossref.
  assert.equal(cr.url, 'https://doi.org/10.1016/j.x.2020.01.001');
  assert.equal(cr.source, 'Journal X');
  assert.equal(cr.data, null);
  // A PDF over the limit: listed, not saved.
  assert.ok(huge.big && !huge.data);
  assert.deepEqual(r.stats, { missing: 1, mismatch: 1, same: 1, big: 1 });
});

test('2.75.0: kinds, the count, and links only when PDFs are not saved', async () => {
  const papers = await collect({ kinds: 'papers' });
  assert.ok(papers.items.every(x => x.kind !== 'report'));
  assert.match(papers.systems[0].system, /academic papers/);
  assert.doesNotMatch(papers.systems[0].system, /white papers/);
  const reports = await collect({ kinds: 'reports' });
  assert.deepEqual(reports.items.map(x => x.kind), ['report', 'report']);
  const one = await collect({ count: 1 });
  assert.equal(one.items.length, 1);
  const links = await collect({ pdf: false });
  assert.ok(links.items.every(x => !x.data && !x.big));
  assert.equal(links.items[0].pdfUrl, 'https://arxiv.org/pdf/1706.03762');
  assert.ok(!links.web.calls.includes('https://www.soumu.go.jp/whitepaper/r06/pdf/all.pdf'), 'no PDF downloaded when not saved');
  assert.doesNotMatch(links.systems[0].system, /open access/);
});

test('2.75.0: the note: a heading linked to each document, authors, the PDF saved, the summary marked as AI-written', async () => {
  const files = {}, created = [];
  const app = {
    vault: {
      getAbstractFileByPath: p => files[p] || null,
      createFolder: async p => { files[p] = { path: p, children: [] }; },
      create: async (p, data) => { const f = { path: p, basename: p.split('/').pop().replace(/\.md$/, ''), data }; files[p] = f; created.push(f); return f; },
      createBinary: async (p, data) => { const f = { path: p, basename: p.split('/').pop().replace(/\.pdf$/, ''), data }; files[p] = f; created.push(f); return f; },
      getConfig: () => false,
    },
    fileManager: { generateMarkdownLink: (f, from) => '[[' + f.path + ']]' },
  };
  const P = { app, lang: 'en', s: { ai: { feedFolder: 'Collected' } } };
  const r = await collect({});
  const out = await ai.aiPapersWrite(P, { topic: 'transformers', kinds: 'all' }, r.items, { folder: '', from: null, fetched: new Date(2026, 11, 22, 9, 30) });
  assert.equal(out[0].path, 'Collected/transformers/transformers – documents 2026-12-22.md');
  assert.deepEqual(out.slice(1).map(f => f.path), ['Collected/transformers/Attention Is All You Need.pdf', 'Collected/transformers/令和6年版 情報通信白書.pdf']);
  assert.ok(Buffer.from(out[1].data).equals(PDF));
  const md = out[0].data;
  assert.match(md, /^---\nsource: neurodian-documents\ntopic: "transformers"\nfetched: 2026-12-22T09:30\n---\n/);
  assert.match(md, /## \[Attention Is All You Need\]\(https:\/\/arxiv\.org\/abs\/1706\.03762\)\nA\. Vaswani, N\. Shazeer, N\. Parmar et al\. · 2017 · Paper\n\nPDF: \[\[Collected\/transformers\/Attention Is All You Need\.pdf\]\]\n\nAbout it\. \*\(/);
  assert.match(md, /## \[Deep Learning in Medicine: A Review\]\(https:\/\/doi\.org\/10\.1016\/j\.x\.2020\.01\.001\)\nB\. Author · Journal X · 2020 · Paper\n\nAbout it\./);
  assert.match(md, /## \[A huge report\]\(https:\/\/example\.org\/huge\.pdf\)\nReport\n\nThe PDF is too large to save/);
  const notes = ai.aiPapersNotices(P, r, { count: 10 });
  assert.deepEqual(notes, ['Left out: 1 not found, 1 whose title did not match.', '1 documents found twice were left out.', '1 PDFs larger than 30 MB were not saved; their links are in the note.', 'Only 4 of 10 items could be checked.']);
});

test('2.75.0: a fetch can stop at once for a file over the limit, and says when it was cut', async () => {
  const server = http.createServer((req, res) => {
    if (req.url === '/big.pdf') { res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': 5000 }); res.end(Buffer.alloc(5000, 65)); return; }
    if (req.url === '/page') { res.writeHead(200, { 'content-type': 'text/html', 'content-length': 5000 }); res.end(Buffer.alloc(5000, 65)); return; }
    res.writeHead(200, { 'content-type': 'application/pdf' }); res.end(PDF);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const big = await ai.aiFetch(base + '/big.pdf', { blockPrivate: false, max: 1000, whole: true });
    assert.ok(big.cut);
    assert.equal(big.body.length, 0);
    // A page over the limit is still read up to it (its head is enough).
    const pg = await ai.aiFetch(base + '/page', { blockPrivate: false, max: 1000, whole: true });
    assert.ok(pg.cut && pg.body.length >= 1000);
    const small = await ai.aiFetch(base + '/small.pdf', { blockPrivate: false, max: 1000 });
    assert.ok(!small.cut && small.body.equals(PDF));
    // Pages of the local network are refused as before.
    await assert.rejects(ai.aiFetch(base + '/small.pdf', { blockPrivate: true }), e => e.kind === 'blockedUrl');
  } finally { server.close(); }
});
