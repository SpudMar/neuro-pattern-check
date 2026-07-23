# Neuro Pattern Check Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a private-by-default personal reflection page with clear local pattern scores and an optional AWS Bedrock Sonnet explanation.

**Architecture:** The browser holds the twenty answer values in memory and calculates all scores itself. A tiny Node 22/Express Cloud Run server serves the static page and accepts a strict aggregate profile only after someone presses the optional explanation button; it calls the AU Bedrock Sonnet 4.6 inference profile.

**Tech Stack:** Node 22, vanilla HTML/CSS/ES modules, Express, Zod, AWS SDK Bedrock Runtime, Node built-in test runner, Docker, Cloud Run.

## Global Constraints

- Repository: `SpudMar/neuro-pattern-check`; do not edit the LAIT repository.
- Cloud Run is `australia-southeast1`; Bedrock is `ap-southeast-2`; model ID is `au.anthropic.claude-sonnet-4-6`.
- Do not retain names, email, raw answers, free text, prompts, or AI answers.
- Results describe reported patterns, never diagnosis, severity, treatment, or clinical probability.
- AI is optional, sends aggregate scores/themes only, uses `maxTokens: 300`, and must not be called by tests.
- AWS credentials are never committed; a dedicated least-privilege AWS key is bound from GCP Secret Manager.

---

### Task 1: Add deterministic scoring and tests

**Files:**
- Create: `package.json`
- Create: `public/scoring.js`
- Create: `tests/scoring.test.mjs`

**Interfaces:**
- `QUESTIONS`: 20 original question objects with `id`, `domain`, `prompt`, and `theme`.
- `scoreAnswers(answers)`: returns `{ attention, sensorySocial, impact, overlap, counts, themes }`.
- `scoreBand(score)`: returns a descriptive result band.
- `buildProfile(result)`: returns only aggregate fields for the optional API.

- [ ] **Step 1: Write failing score tests**

```js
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
```

- [ ] **Step 2: Run the test and confirm failure**

Run: `npm test`

Expected: failure because package metadata and scoring module do not exist.

- [ ] **Step 3: Add package metadata**

```json
{
  "name": "neuro-pattern-check",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "node --watch server.mjs",
    "start": "node server.mjs",
    "test": "node --test"
  },
  "dependencies": {
    "@aws-sdk/client-bedrock-runtime": "^3.996.0",
    "express": "^5.1.0",
    "zod": "^4.1.12"
  }
}
```

- [ ] **Step 4: Add the scoring implementation**

```js
export const ANSWERS = ['Never', 'Rarely', 'Often', 'Almost always'];
export const QUESTIONS = [
  ['a1', 'attention', 'I can know a multi-step task matters yet struggle to choose a starting point.', 'Getting started'],
  ['a2', 'attention', 'I move to a more interesting or urgent activity before finishing the one I intended to do.', 'Staying with tasks'],
  ['a3', 'attention', 'I underestimate setup, travel, or task time and end up rushing.', 'Time awareness'],
  ['a4', 'attention', 'I lose track of commitments, objects, or details even when I mean to remember them.', 'Remembering details'],
  ['a5', 'attention', 'Routine admin or sustained-detail work feels disproportionately hard to begin or continue.', 'Routine admin'],
  ['a6', 'attention', 'Small interruptions or background activity derail my focus for longer than I expect.', 'Regaining focus'],
  ['a7', 'attention', 'I postpone tasks until pressure makes it feel possible to act.', 'Pressure-driven action'],
  ['s1', 'sensorySocial', 'Everyday sounds, light, textures, smells, or busy environments can become intense enough that I need to adjust or leave.', 'Sensory load'],
  ['s2', 'sensorySocial', 'After social interaction, I need substantial recovery time even when it went well.', 'Social recovery'],
  ['s3', 'sensorySocial', 'I prepare for or replay conversations to work out what was expected or meant.', 'Conversation processing'],
  ['s4', 'sensorySocial', 'Hints, indirect requests, or changing group dynamics can leave me unsure of the intended message.', 'Reading indirect cues'],
  ['s5', 'sensorySocial', 'An unexpected change to a plan, route, or process unsettles me until I have time to reset.', 'Unexpected change'],
  ['s6', 'sensorySocial', 'Familiar routines, methods, or environments help me feel regulated; deviations can be disproportionately taxing.', 'Need for routine'],
  ['s7', 'sensorySocial', 'I can remain deeply focused on a small number of interests or topics and find switching away difficult.', 'Deep focus'],
  ['i1', 'impact', 'These patterns make it harder to meet responsibilities at work, study, home, or in caring roles.', 'Responsibilities'],
  ['i2', 'impact', 'They have contributed to missed appointments, avoidable costs, rework, or rushed decisions.', 'Practical consequences'],
  ['i3', 'impact', 'They contribute to misunderstandings, withdrawal, or conflict in relationships.', 'Relationships'],
  ['i4', 'impact', 'I spend significant effort planning, masking, recovering, or creating workarounds to keep up.', 'Workarounds'],
  ['i5', 'impact', 'They leave me depleted, stressed, ashamed, or burned out more often than I want.', 'Depletion'],
  ['i6', 'impact', 'They occur in two or more parts of my life, rather than only in one temporary situation.', 'Across settings'],
].map(([id, domain, prompt, theme]) => ({ id, domain, prompt, theme }));

function domainResult(answers, domain) {
  const questions = QUESTIONS.filter((question) => question.domain === domain);
  const values = questions.map((question) => answers[question.id] ?? 0);
  const score = Math.round((values.reduce((total, value) => total + value, 0) / (questions.length * 3)) * 100);
  return { score, highCount: values.filter((value) => value >= 2).length, themes: questions.filter((question) => (answers[question.id] ?? 0) >= 2).map((question) => question.theme).slice(0, 3) };
}

export function scoreBand(score) {
  if (score < 25) return 'Few of these experiences reported';
  if (score < 50) return 'Some of these experiences reported';
  if (score < 75) return 'A noticeable reported pattern';
  return 'A strong reported pattern';
}

export function scoreAnswers(answers) {
  const attention = domainResult(answers, 'attention');
  const sensorySocial = domainResult(answers, 'sensorySocial');
  const impact = domainResult(answers, 'impact');
  return {
    attention: attention.score,
    sensorySocial: sensorySocial.score,
    impact: impact.score,
    overlap: attention.score >= 50 && sensorySocial.score >= 50,
    counts: { attention: attention.highCount, sensorySocial: sensorySocial.highCount, impact: impact.highCount },
    themes: { attention: attention.themes, sensorySocial: sensorySocial.themes, impact: impact.themes },
  };
}

export function buildProfile(result) {
  return {
    version: 1,
    attention: result.attention,
    sensorySocial: result.sensorySocial,
    impact: result.impact,
    attentionThemes: result.themes.attention,
    sensoryThemes: result.themes.sensorySocial,
    impactThemes: result.themes.impact,
  };
}
```

- [ ] **Step 5: Run test and commit**

Run: `npm install && npm test`

Expected: three tests pass without an AWS call.

```bash
git add package.json package-lock.json public/scoring.js tests/scoring.test.mjs
git commit -m "feat: add local pattern scoring"
```

### Task 2: Build the single-page reflection flow

**Files:**
- Create: `public/index.html`
- Create: `public/styles.css`
- Create: `public/app.js`
- Create: `README.md`

**Interfaces:**
- Browser imports `ANSWERS`, `QUESTIONS`, `buildProfile`, `scoreAnswers`, and `scoreBand` from `/scoring.js`.
- Browser sends no request until a completed result user activates `#explain-button`.

- [ ] **Step 1: Create the semantic page shell**

Use this exact opening content in `public/index.html`:

```html
<main class="shell">
  <header class="masthead">
    <p class="eyebrow">Personal reflection</p>
    <h1>A quick look at your patterns</h1>
    <p>Twenty private questions about attention, routines, sensory load and everyday impact. Nothing is saved.</p>
    <button id="start-button" type="button">Start the check-in</button>
  </header>
  <section id="check-in" hidden aria-labelledby="question-title"></section>
  <section id="results" hidden aria-labelledby="results-title"></section>
  <p id="status" class="sr-only" aria-live="polite"></p>
</main>
<script type="module" src="/app.js"></script>
```

- [ ] **Step 2: Implement one-question-at-a-time browser behaviour**

Keep state only in these module variables:

```js
const answers = {};
let index = 0;
let result = null;
```

Render the four answer buttons with values 0–3. After the twentieth answer call `scoreAnswers(answers)`; show three 0–100 score cards, their `scoreBand`, and the count of often/almost-always selections. Back must preserve and overwrite prior values; Restart must delete every key in `answers` and return to the welcome panel.

Use this exact comparison logic:

```js
function comparisonText(current) {
  const difference = Math.abs(current.attention - current.sensorySocial);
  if (current.overlap) return 'Both groups of experiences were reported often. Some people recognise patterns in both; this page cannot tell why.';
  if (difference < 10) return 'The two groups of experiences were reported at a similar level.';
  return current.attention > current.sensorySocial
    ? 'Attention and executive-function experiences were reported more often than sensory, social and routine experiences.'
    : 'Sensory, social and routine experiences were reported more often than attention and executive-function experiences.';
}
```

- [ ] **Step 3: Style the experience**

Create a dark midnight-to-indigo background, off-white panels, warm coral score accents, 20px-or-larger answer controls, a visible keyboard focus ring, and a single mobile column that expands to three score cards at 760px. Add:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

Do not load external fonts, images, analytics, or third-party scripts.

- [ ] **Step 4: Add release checklist and test manually**

Add to `README.md`:

```md
## Release checks
- [ ] Complete all 20 prompts at 390px wide without horizontal scrolling.
- [ ] Back changes an earlier answer and recalculates results.
- [ ] Restart clears all answers.
- [ ] The page has no outbound request before the optional explanation button.
- [ ] Every answer is keyboard reachable and visibly focused.
```

Serve the page after Task 3 and confirm these checks at 390px and 1440px.

- [ ] **Step 5: Commit the client**

```bash
git add README.md public/index.html public/styles.css public/app.js
git commit -m "feat: add private reflection flow"
```

### Task 3: Add a bounded, optional Bedrock route

**Files:**
- Create: `server/profile-schema.mjs`
- Create: `server.mjs`
- Create: `tests/profile-schema.test.mjs`
- Modify: `public/app.js`

**Interfaces:**
- `parseProfile(input)` returns the strict aggregate profile or throws.
- `GET /api/config` returns `{ aiEnabled: boolean }`.
- `POST /api/explain` accepts only `buildProfile(result)` and returns `{ explanation: string }`.

- [ ] **Step 1: Write the failing schema test**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseProfile } from '../server/profile-schema.mjs';

const profile = {
  version: 1, attention: 68, sensorySocial: 52, impact: 41,
  attentionThemes: ['Getting started'], sensoryThemes: ['Sensory load'], impactThemes: ['Responsibilities'],
};

test('accepts bounded aggregate data', () => assert.deepEqual(parseProfile(profile), profile));
test('rejects raw answers and free text', () => {
  assert.throws(() => parseProfile({ ...profile, answers: { a1: 3 }, note: 'private history' }));
});
```

- [ ] **Step 2: Run it and confirm failure**

Run: `node --test tests/profile-schema.test.mjs`

Expected: failure because `parseProfile` does not exist.

- [ ] **Step 3: Implement validation**

```js
import { z } from 'zod';

const theme = z.string().min(1).max(40);
const profileSchema = z.object({
  version: z.literal(1),
  attention: z.number().int().min(0).max(100),
  sensorySocial: z.number().int().min(0).max(100),
  impact: z.number().int().min(0).max(100),
  attentionThemes: z.array(theme).max(3),
  sensoryThemes: z.array(theme).max(3),
  impactThemes: z.array(theme).max(3),
}).strict();

export function parseProfile(input) {
  return profileSchema.parse(input);
}
```

- [ ] **Step 4: Implement the server**

```js
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { parseProfile } from './server/profile-schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const aiEnabled = process.env.AI_EXPLANATION_ENABLED === 'true';
const client = aiEnabled ? new BedrockRuntimeClient({ region: 'ap-southeast-2' }) : null;
const app = express();

app.use(express.json({ limit: '4kb', strict: true }));
app.get('/api/config', (_request, response) => response.json({ aiEnabled }));

app.post('/api/explain', async (request, response) => {
  if (!aiEnabled || !client) return response.status(503).json({ error: 'Optional explanation is unavailable.' });
  try {
    const profile = parseProfile(request.body);
    const result = await client.send(new ConverseCommand({
      modelId: 'au.anthropic.claude-sonnet-4-6',
      system: [{ text: 'Explain an anonymous self-reflection scorecard. Do not diagnose, estimate likelihood, give treatment advice, request personal data, or claim clinical validation. Use only scores and supplied labels. Write 100 to 160 plain-English words.' }],
      messages: [{ role: 'user', content: [{ text: JSON.stringify(profile) }] }],
      inferenceConfig: { maxTokens: 300, temperature: 0.2 },
    }));
    const explanation = result.output?.message?.content?.find((part) => 'text' in part)?.text;
    if (!explanation) throw new Error('empty model response');
    return response.json({ explanation });
  } catch {
    return response.status(400).json({ error: 'The optional explanation could not load. Your local result is unchanged.' });
  }
});

app.use(express.static(path.join(here, 'public'), { index: 'index.html' }));
app.listen(process.env.PORT ?? 8080, () => console.log('listening on http://localhost:8080'));
```

- [ ] **Step 5: Wire explicit client opt-in**

After results render, fetch `/api/config`. Hide the AI button when `aiEnabled` is false. On click, disable the button, send `JSON.stringify(buildProfile(result))`, and insert returned output using `textContent`, never `innerHTML`.

- [ ] **Step 6: Run deterministic tests and commit**

Run: `npm test`

Expected: all tests pass; no Bedrock request occurs.

```bash
git add server.mjs server/profile-schema.mjs tests/profile-schema.test.mjs public/app.js
git commit -m "feat: add optional bedrock explanation"
```

### Task 4: Containerise, deploy, and verify

**Files:**
- Create: `Dockerfile`
- Create: `.dockerignore`
- Create: `scripts/deploy.sh`
- Modify: `README.md`

**Interfaces:**
- Container listens on `$PORT` (default 8080).
- `scripts/deploy.sh PROJECT_ID SERVICE_NAME` deploys with optional AI disabled.
- AI activation is a separate GCP Secret Manager update after a dedicated AWS Bedrock-only credential exists.

- [ ] **Step 1: Add a production container**

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY public ./public
COPY server ./server
COPY server.mjs ./server.mjs
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
```

```gitignore
node_modules
.git
.env
npm-debug.log
docs
tests
```

- [ ] **Step 2: Add safe first deployment script**

```bash
#!/usr/bin/env bash
set -euo pipefail

project_id="${1:?usage: scripts/deploy.sh PROJECT_ID SERVICE_NAME}"
service_name="${2:?usage: scripts/deploy.sh PROJECT_ID SERVICE_NAME}"

gcloud run deploy "$service_name" \
  --project="$project_id" \
  --region=australia-southeast1 \
  --source=. \
  --allow-unauthenticated \
  --min-instances=0 \
  --max-instances=1 \
  --memory=256Mi \
  --set-env-vars=AI_EXPLANATION_ENABLED=false \
  --quiet
```

- [ ] **Step 3: Document AI activation**

Add this to `README.md`:

```md
### Optional Bedrock explanation
The first deployment deliberately has `AI_EXPLANATION_ENABLED=false`. Enable it only with a dedicated AWS IAM credential that can invoke `au.anthropic.claude-sonnet-4-6` in `ap-southeast-2`, stored in GCP Secret Manager and bound to Cloud Run. Never use an existing administrator or LAIT credential, and never enable Bedrock model invocation logging.
```

- [ ] **Step 4: Build and verify locally without AI**

Run: `docker build -t neuro-pattern-check:local . && docker run --rm -p 8080:8080 -e AI_EXPLANATION_ENABLED=false neuro-pattern-check:local`

Expected: page loads; `GET /api/config` returns `{"aiEnabled":false}`; `POST /api/explain` is 503 and makes no AWS call.

- [ ] **Step 5: Publish and deploy**

Run:

```bash
npm test
git diff --check
git push -u origin main
scripts/deploy.sh gen-lang-client-0462213794 neuro-pattern-check
```

Expected: public Cloud Run URL returns the complete deterministic flow. Only then bind the dedicated AWS Bedrock credential, set `AI_EXPLANATION_ENABLED=true`, and perform one owner-approved live explanation smoke test.

