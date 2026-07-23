import assert from 'node:assert/strict';
import test from 'node:test';
import { parseProfile } from '../server/profile-schema.mjs';

const profile = {
  version: 1,
  attention: 68,
  sensorySocial: 52,
  impact: 41,
  attentionThemes: ['Getting started'],
  sensoryThemes: ['Sensory load'],
  impactThemes: ['Responsibilities'],
};

test('accepts a bounded aggregate profile', () => {
  assert.deepEqual(parseProfile(profile), profile);
});

test('rejects extra fields including raw answers and free text', () => {
  assert.throws(() => parseProfile({ ...profile, answers: { a1: 3 } }));
  assert.throws(() => parseProfile({ ...profile, note: 'private history' }));
});

test('rejects arbitrary theme strings', () => {
  assert.throws(() => parseProfile({ ...profile, attentionThemes: ['A private narrative'] }));
  assert.throws(() => parseProfile({ ...profile, attentionThemes: ['Sensory load'] }));
});
