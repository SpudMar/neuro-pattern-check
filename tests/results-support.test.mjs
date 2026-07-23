import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');

test('renders concise next steps, source links, and immediate Australian support after results', () => {
  assert.match(app, /<section class="next-steps" aria-labelledby="next-steps-title">/);
  assert.match(app, /<h3 id="next-steps-title">Next steps &amp; support<\/h3>/);
  assert.match(app, /If these patterns affect your life, save a few real examples to discuss with a GP or qualified clinician\./);
  assert.match(app, /https:\/\/adhdguideline\.aadpa\.com\.au\//);
  assert.match(app, /https:\/\/www\.autismcrc\.com\.au\/best-practice\/sites\/default\/files\/resources\/ADAG_Information-for-adults-seeking-an-assessment\.pdf/);
  assert.match(app, /In Australia, if you are in immediate danger, call 000\. You can also call Lifeline on 13 11 14\./);
  assert.match(app, /https:\/\/www\.healthdirect\.gov\.au\/mental-health-helplines/);
});
