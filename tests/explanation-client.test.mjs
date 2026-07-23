import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');

test('sends only the aggregate profile after an explicit Explain click and renders returned text safely', () => {
  assert.match(app, /event\.target\.closest\('#explain-button'\)/);
  assert.match(app, /body:\s*JSON\.stringify\(buildProfile\(result\)\)/);
  assert.match(app, /explanationOutput\.textContent\s*=\s*payload\.explanation/);
  assert.doesNotMatch(app, /\/api\/config/);
});
