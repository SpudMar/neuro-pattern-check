import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const page = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');

test('keeps welcome privacy copy in the approved opening sentence', () => {
  assert.match(page, /<p class="product-name">Pattern Check<\/p>/);
  assert.match(
    page,
    /Twenty private questions about attention, routines, sensory load and everyday impact\. Nothing is saved\.<\/p>/,
  );
  assert.doesNotMatch(page, /<footer class="page-footer">/);
});
