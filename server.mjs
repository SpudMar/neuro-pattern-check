import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseProfile } from './server/profile-schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultMaxExplanationAttempts = 100;
const unavailableError = 'Optional explanation is unavailable.';
const explanationError = 'The optional explanation could not load. Your local result is unchanged.';
const systemInstruction = 'Explain an anonymous self-reflection scorecard. Do not diagnose, estimate likelihood, give treatment advice, request personal data, or claim clinical validation. Use only scores and supplied labels. Write 100 to 160 plain-English words.';

export function resolveMaxExplanationAttempts(value) {
  const parsed = typeof value === 'string' && /^[1-9]\d*$/.test(value)
    ? Number(value)
    : value;
  return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= defaultMaxExplanationAttempts
    ? parsed
    : defaultMaxExplanationAttempts;
}

function readExplanation(result) {
  const content = result.output?.message?.content ?? [];
  return content.find((part) => typeof part?.text === 'string')?.text?.trim();
}

export function createApp({
  aiEnabled = process.env.AI_EXPLANATION_ENABLED === 'true',
  client = aiEnabled ? new BedrockRuntimeClient({ region: 'ap-southeast-2' }) : null,
  maxExplanationAttempts = resolveMaxExplanationAttempts(process.env.MAX_AI_EXPLANATIONS),
} = {}) {
  const app = express();
  const resolvedMaxExplanationAttempts = resolveMaxExplanationAttempts(maxExplanationAttempts);
  let explanationAttempts = 0;

  app.use(express.json({ limit: '4kb', strict: true }));

  app.get('/api/config', (_request, response) => {
    response.json({ aiEnabled });
  });

  app.post('/api/explain', async (request, response) => {
    if (!aiEnabled || !client) return response.status(503).json({ error: unavailableError });

    let profile;
    try {
      profile = parseProfile(request.body);
    } catch {
      return response.status(400).json({ error: explanationError });
    }

    if (explanationAttempts >= resolvedMaxExplanationAttempts) {
      return response.status(429).json({ error: unavailableError });
    }

    explanationAttempts += 1;

    try {
      const result = await client.send(new ConverseCommand({
        modelId: 'au.anthropic.claude-sonnet-4-6',
        system: [{ text: systemInstruction }],
        messages: [{ role: 'user', content: [{ text: JSON.stringify(profile) }] }],
        inferenceConfig: { maxTokens: 300, temperature: 0.2 },
      }));
      const explanation = readExplanation(result);

      if (!explanation) throw new Error('empty model response');
      return response.json({ explanation });
    } catch {
      return response.status(400).json({ error: explanationError });
    }
  });

  app.use(express.static(path.join(here, 'public'), { index: 'index.html' }));

  app.use((_error, _request, response, _next) => {
    response.status(400).json({ error: explanationError });
  });

  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = createApp();
  app.listen(process.env.PORT ?? 8080, () => {
    console.log(`listening on http://localhost:${process.env.PORT ?? 8080}`);
  });
}
