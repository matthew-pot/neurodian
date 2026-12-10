// Tests for 2.31.1: main.js packed for a release (tools/pack-release.js).
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { pack, unpack } = require('../tools/pack-release.js');

const SRC = '/* a plugin */\n"use strict";\nconst zlib=require("zlib");\nclass P{name(){return "日本語 ✂️ \\\\ \' ` ${x}";}}\nmodule.exports=P;\nmodule.exports.has=typeof zlib.brotliDecompressSync;\n';

test('The packed file unpacks to the same bytes, and says how', () => {
  const out = pack(SRC, '9.9.9');
  assert.equal(unpack(out), SRC);
  assert.match(out, /^\/\* Neurodian/);
  assert.ok(out.includes('main.js 9.9.9 of https://github.com/matthew-pot/neurodian'));
  assert.ok(out.includes(crypto.createHash('sha256').update(SRC).digest('hex')));
  // The command of its first lines gives the source back.
  const cmd = /node -e "(.*)" \*\//.exec(out)[1];
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'nd-pack-'));
  try {
    fs.writeFileSync(path.join(dir, 'main.js'), out);
    const got = require('child_process').execFileSync(process.execPath, ['-e', cmd], { cwd: dir });
    assert.equal(got.toString('utf8'), SRC);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('Loaded as Obsidian loads a plugin, it exports what main.js exports', () => {
  const out = pack(SRC, '9.9.9');
  const module = { exports: {} };
  vm.runInNewContext('(function(require,module,exports){' + out + '\n})', { Buffer, Function })(require, module, module.exports);
  assert.equal(typeof module.exports, 'function');
  assert.equal(new module.exports().name(), "日本語 ✂️ \\ ' ` ${x}");
  assert.equal(module.exports.has, 'function');
});

test('The tool has only Node, never replaces main.js, and the release workflow packs with it', () => {
  const tool = fs.readFileSync(path.join(__dirname, '..', 'tools', 'pack-release.js'), 'utf8');
  assert.deepEqual([...tool.matchAll(/require\('([^']+)'\)/g)].map(m => m[1]).filter(x => !['fs', 'path', 'zlib', 'crypto'].includes(x)), []);
  assert.match(tool, /cannot replace main\.js/);
  const wf = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'release.yml'), 'utf8');
  assert.ok(wf.indexOf('node tools/pack-release.js dist/main.js') < wf.indexOf('Attest the release files'));
  assert.ok(wf.indexOf('node tools/pack-release.js dist/main.js') > wf.indexOf('Check that the tag matches manifest.json'));
});
