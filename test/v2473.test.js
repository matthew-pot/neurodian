// Tests for 2.47.3: styles.css without !important (Obsidian's guidelines).
// Run: node --test test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
const RULES = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

test('2.47.3: no declaration is !important', () => {
  assert.doesNotMatch(RULES, /!\s*important/i);
});

test('2.47.3: a row hidden by the settings search outranks .setting-item and its heading by its selector', () => {
  assert.match(RULES, /\.vertical-tab-content-container > \.vertical-tab-content > \.nd-search-hidden \{ display: none; \}/);
});

test('2.47.3: notes decorated before get the new colours through the theme’s variable, text over background', () => {
  const bg = RULES.indexOf('{--color-red:var(--nd-deco-red-bg)}'), fg = RULES.indexOf('{--color-red:var(--nd-deco-red)}');
  assert.ok(bg > 0 && fg > bg, 'the text colour comes later, so it wins on an element with both');
  assert.match(RULES, /span\[style\^="color: var\(--color-orange\)"\][^{]*\{--color-orange:var\(--nd-deco-red\)\}/);
  assert.match(RULES, /mark\[style\*="background-color: var\(--color-cyan\)"\][^{]*\{--color-cyan:var\(--nd-deco-blue-bg\)\}/);
});
