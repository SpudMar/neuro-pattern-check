import assert from 'node:assert/strict';
import test from 'node:test';
import { QUESTIONS, buildProfile, scoreAnswers, scoreBand } from '../public/scoring.js';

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

test('uses the descriptive score bands at every boundary', () => {
  assert.equal(scoreBand(0), 'Few of these experiences reported');
  assert.equal(scoreBand(24), 'Few of these experiences reported');
  assert.equal(scoreBand(25), 'Some of these experiences reported');
  assert.equal(scoreBand(49), 'Some of these experiences reported');
  assert.equal(scoreBand(50), 'A noticeable reported pattern');
  assert.equal(scoreBand(74), 'A noticeable reported pattern');
  assert.equal(scoreBand(75), 'A strong reported pattern');
  assert.equal(scoreBand(100), 'A strong reported pattern');
});

test('shows overlap only once each seven-prompt trait score reaches its actual normalised threshold', () => {
  const answers = Object.fromEntries(QUESTIONS.map((question) => [question.id, 0]));

  Object.assign(answers, { a1: 3, a2: 3, a3: 3, a4: 2, s1: 3, s2: 3, s3: 3, s4: 1 });
  let result = scoreAnswers(answers);
  assert.equal(result.attention, 52);
  assert.equal(result.sensorySocial, 48);
  assert.equal(result.overlap, false);

  answers.s4 = 2;
  result = scoreAnswers(answers);
  assert.equal(result.sensorySocial, 52);
  assert.equal(result.overlap, true);
});

test('ranks eligible themes by answer value before preserving question order for ties', () => {
  const answers = Object.fromEntries(QUESTIONS.map((question) => [question.id, 0]));
  Object.assign(answers, { a1: 2, a2: 2, a3: 2, a7: 3 });

  assert.deepEqual(scoreAnswers(answers).themes.attention, [
    'Pressure-driven action',
    'Getting started',
    'Staying with tasks',
  ]);
});

test('profile excludes raw answers and free text', () => {
  const answers = Object.fromEntries(QUESTIONS.map((question) => [question.id, 1]));
  assert.deepEqual(Object.keys(buildProfile(scoreAnswers(answers))).sort(), [
    'attention', 'attentionThemes', 'impact', 'impactThemes', 'sensorySocial', 'sensoryThemes', 'version',
  ]);
});
