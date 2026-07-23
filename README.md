# Neuro Pattern Check

A small, private, browser-first reflection flow. Answers and deterministic
scoring stay local to the browser in the current session and are cleared when
the page is restarted or reloaded.

The optional server-side Bedrock explanation is explicitly opt-in: it is
disabled in the normal release and runs only after a person chooses it on an
AI-enabled deployment. That request sends only the calculated three aggregate
scores and selected theme labels—not individual answers—to the server.

## Release checks

- [ ] Complete all 20 prompts at 390px wide without horizontal scrolling.
- [ ] Back changes an earlier answer and recalculates results.
- [ ] Restart clears all answers.
- [ ] The page has no outbound request before the optional explanation button.
- [ ] Every answer is keyboard reachable and visibly focused.

## Deployment

The normal release is a public Cloud Run service with the optional AI explanation
turned off. It uses a Linux/amd64 `node:22-alpine` image, one maximum instance,
one request of concurrency, 256 MiB memory, and a 60-second request timeout.
The deterministic questionnaire and scorecard remain fully available without AI.

For a locally architecture-compatible production image, build with:

```bash
docker build --platform=linux/amd64 -t neuro-pattern-check:local .
```

### First deployment: AI disabled

Deploy the safe default with the project and service names:

```bash
./scripts/deploy.sh gen-lang-client-0462213794 neuro-pattern-check
```

The script deploys in `australia-southeast1` using
`neuro-pattern-check-run@<project>.iam.gserviceaccount.com`, sets
`AI_EXPLANATION_ENABLED=false` and `MAX_AI_EXPLANATIONS=100`, and clears any
secret bindings. It does not provide AWS credentials, so `/api/explain` remains
intentionally unavailable while the rest of the site works normally.

### Optional AI activation

Only after a dedicated, least-privilege AWS IAM credential, limited to
`au.anthropic.claude-sonnet-4-6` invocation in `ap-southeast-2`, has been stored
in GCP Secret Manager and made available to the runtime service account, update
the existing service. Grant that service account access only to those two Secret
Manager entries; associating the service account alone does not grant secret
access.

```bash
./scripts/enable-ai.sh gen-lang-client-0462213794 neuro-pattern-check
```

That script sets `MAX_AI_EXPLANATIONS=100` and binds only the two dedicated
Secret Manager references required by the runtime. The cap is a non-durable,
in-memory attempt cap per Cloud Run instance; it resets when a container
restarts or a revision is replaced, so it is not a global or durable
release-wide budget. The script contains no credential values. Never substitute
an administrator or LAIT credential, and do not enable Bedrock
model-invocation logging. The deployment scripts deliberately do not make a
live Bedrock call; any such invocation requires separate owner approval.
