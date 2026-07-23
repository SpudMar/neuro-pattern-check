import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonText } from '../public/result-copy.js';

test('describes the relationship between the two reported trait groups', () => {
  assert.equal(
    comparisonText({ attention: 52, sensorySocial: 50, overlap: true }),
    'Both groups of experiences were reported often. Some people recognise patterns in both; this page cannot tell why.',
  );
  assert.equal(
    comparisonText({ attention: 48, sensorySocial: 42, overlap: false }),
    'The two groups of experiences were reported at a similar level.',
  );
  assert.equal(
    comparisonText({ attention: 72, sensorySocial: 42, overlap: false }),
    'Attention and executive-function experiences were reported more often than sensory, social and routine experiences.',
  );
  assert.equal(
    comparisonText({ attention: 36, sensorySocial: 70, overlap: false }),
    'Sensory, social and routine experiences were reported more often than attention and executive-function experiences.',
  );
});
