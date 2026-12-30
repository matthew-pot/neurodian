'use strict';
// 2.84.1: a settings row with several fields has them below its text; beside it, they left the text no width at all.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('2.84.1: every settings row with two or more fields puts them below its text', () => {
  const src = read('main.js'), rows = [];
  for (const m of src.matchAll(/new Setting\(/g)) {
    let d = 0, j = m.index;
    for (; j < m.index + 4000; j++) {
      if ('({['.includes(src[j])) d++;
      else if (')}]'.includes(src[j]) && --d < 0) break;
      else if (src[j] === ';' && !d) break;
    }
    const row = src.slice(m.index, j);
    if ((row.match(/\.add(?:Text|TextArea|Dropdown|Search)\(/g) || []).length > 1) rows.push(row);
  }
  assert.ok(rows.length >= 2);
  for (const row of rows) assert.match(row, /\.setClass\('nd-set-add'\)/, row.slice(0, 80));
  assert.match(read('styles.css'), /\.setting-item\.nd-set-add \{[^}]*flex-direction: column/);
});
