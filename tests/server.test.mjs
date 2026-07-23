import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { createApp, resolveMaxExplanationAttempts } from '../server.mjs';

const profile = {
  version: 1,
  attention: 68,
  sensorySocial: 52,
  impact: 41,
  attentionThemes: ['Getting started'],
  sensoryThemes: ['Sensory load'],
  impactThemes: ['Responsibilities'],
};

async function withServer(app, run) {
  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });

  try {
    const { port } = server.address();
    return await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

async function requestExplanation(baseUrl, body = profile) {
  return fetch(`${baseUrl}/api/explain`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('reports disabled optional explanations and leaves the route unavailable', async () => {
  await withServer(createApp({ aiEnabled: false, client: null }), async (baseUrl) => {
    const config = await fetch(`${baseUrl}/api/config`);
    assert.deepEqual(await config.json(), { aiEnabled: false });

    const explanation = await requestExplanation(baseUrl);
    assert.equal(explanation.status, 503);
    assert.deepEqual(await explanation.json(), { error: 'Optional explanation is unavailable.' });
  });
});

test('uses the injected client once and returns a generic 429 after the configured cap', async () => {
  const calls = [];
  const client = {
    async send(command) {
      calls.push(command);
      return { output: { message: { content: [{ text: 'A bounded explanation.' }] } } };
    },
  };

  await withServer(createApp({ aiEnabled: true, client, maxExplanationAttempts: 1 }), async (baseUrl) => {
    const first = await requestExplanation(baseUrl);
    assert.equal(first.status, 200);
    assert.deepEqual(await first.json(), { explanation: 'A bounded explanation.' });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].input.modelId, 'au.anthropic.claude-sonnet-4-6');
    assert.equal(calls[0].input.inferenceConfig.maxTokens, 300);

    const second = await requestExplanation(baseUrl);
    assert.equal(second.status, 429);
    assert.deepEqual(await second.json(), { error: 'Optional explanation is unavailable.' });
    assert.equal(calls.length, 1);
  });
});

test('caps an injected 101-attempt limit at 100 before returning 429', async () => {
  const calls = [];
  const client = {
    async send(command) {
      calls.push(command);
      return { output: { message: { content: [{ text: 'A bounded explanation.' }] } } };
    },
  };

  await withServer(createApp({ aiEnabled: true, client, maxExplanationAttempts: 101 }), async (baseUrl) => {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const response = await requestExplanation(baseUrl);
      assert.equal(response.status, 200);
    }

    const overCap = await requestExplanation(baseUrl);
    assert.equal(overCap.status, 429);
    assert.deepEqual(await overCap.json(), { error: 'Optional explanation is unavailable.' });
    assert.equal(calls.length, 100);
  });
});

test('rejects invalid profiles before invoking the client', async () => {
  const client = { send: () => assert.fail('The client must not receive invalid profiles.') };

  await withServer(createApp({ aiEnabled: true, client }), async (baseUrl) => {
    const response = await requestExplanation(baseUrl, { ...profile, note: 'private history' });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: 'The optional explanation could not load. Your local result is unchanged.',
    });
  });
});

test('uses the bounded default unless MAX_AI_EXPLANATIONS is an integer from 1 through 100', () => {
  assert.equal(resolveMaxExplanationAttempts(undefined), 100);
  assert.equal(resolveMaxExplanationAttempts('4'), 4);
  assert.equal(resolveMaxExplanationAttempts('0'), 100);
  assert.equal(resolveMaxExplanationAttempts('101'), 100);
  assert.equal(resolveMaxExplanationAttempts('1000000'), 100);
  assert.equal(resolveMaxExplanationAttempts('1.5'), 100);
  assert.equal(resolveMaxExplanationAttempts('4 calls'), 100);
});
