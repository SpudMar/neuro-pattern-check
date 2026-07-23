import assert from 'node:assert/strict';
import test from 'node:test';
import { QUESTIONS, buildProfile, scoreAnswers } from '../public/scoring.js';

test('normalises a fully endorsed attention domain to 100', () => {
  const answers = Object.fromEntries(QUESTIONS.map((question) => [question.id, 0]));
  for (const question of QUESTIONS.filter((question) => question.domain === 'attention')) answers[question.id] = 3;
  const result = scoreAnswers(answers);
  assert.equal(result.attention, 100);
  assert.equal(result.sensorySocial, 0);
  assert.equal(result.impact, 0);
});

test('shows overlap only where both trait groups reach 50', () => {
  const answers = Object.fromEntries(QUESTIONS.map((question) => [question.id, 0]));
  for (const question of QUESTIONS.filter((question) => question.domain !== 'impact')) answers[question.id] = 2;
  assert.equal(scoreAnswers(answers).overlap, true);
});

test('profile excludes raw answers and free text', () => {
  const answers = Object.fromEntries(QUESTIONS.map((question) => [question.id, 1]));
  assert.deepEqual(Object.keys(buildProfile(scoreAnswers(answers))).sort(), [
    'attention', 'attentionThemes', 'impact', 'impactThemes', 'sensorySocial', 'sensoryThemes', 'version',
  ]);
});
