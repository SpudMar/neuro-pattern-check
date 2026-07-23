# Neuro Pattern Check — Design

## Purpose

Create a small, personal, anonymous adult self-reflection tool for friends. It should make it easy to compare self-reported ADHD-like and autism-like trait patterns, explain the strongest themes plainly, and offer an optional short AI explanation without collecting identifying details.

## Intended experience

The site opens as a calm, direct one-page check-in rather than a clinical portal. A person answers twenty short multiple-choice prompts, sees an immediate scorecard, then may ask for a concise Sonnet explanation of the scorecard. The page must make clear that its numbers describe reported trait patterns rather than provide a diagnosis or a probability of having a condition.

## Scope

- One responsive web page, designed first for a phone.
- Twenty original prompts with four frequency answers: Never, Rarely, Often, Almost always.
- Seven attention/executive-function prompts, seven social/sensory/routine prompts, and six real-world-impact prompts.
- Transparent local scoring: 0–100 ADHD-like pattern, 0–100 autism-like pattern, 0–100 impact, plus a visually clear overlap comparison.
- Result copy identifies the highest-scoring themes and acknowledges common overlap without making a diagnosis.
- Optional "Explain this profile" action sends only the calculated score profile and strongest themes to a server route; it never sends names, email addresses, free-text answers, or raw response history.
- The server invokes AWS Bedrock in `ap-southeast-2` with the AU-only Claude Sonnet 4.6 profile (`au.anthropic.claude-sonnet-4-6`), limits output to 300 tokens, and returns a tightly constrained explanation.
- Source lives in public GitHub repository `SpudMar/neuro-pattern-check`; runtime is a public Cloud Run service in `australia-southeast1`.

## Non-goals

- No login, account, analytics, cookie banner, database, or durable answer storage.
- No diagnosis, treatment advice, referral decision, medical probability, or claim of clinical validation.
- No copied or adapted validated screening questionnaire content.
- No chat, follow-up questioning, raw free-text health history, document upload, or recurring model conversation.
- No changes to the LAIT monorepo or its deployed applications.

## Information architecture

1. **Welcome** — brief purpose, privacy promise, and start button.
2. **Question flow** — one prompt at a time with a progress indicator, Back button, and persistent answer selection.
3. **Results** — three score rings/bars, a side-by-side comparison, plain-language reasons the scores rose, and a compact “can also overlap with” note.
4. **Optional Sonnet explanation** — explicit action button, loading state, concise response, and retry-safe error message.
5. **Footer** — local-data statement, sources/inspiration link list, and immediate-support link.

## Accepted visual direction

The visual reference is captured in `docs/superpowers/concepts/questionnaire-concept.png` and `docs/superpowers/concepts/results-concept.png`.

- **Subject and job:** an anonymous, adult self-reflection check-in for friends; the page's job is to make one question and then one clear comparison easy to read.
- **Palette:** mist `#F4F8FC`, cloud `#FFFFFF`, ink `#102A4C`, slate `#5A6E88`, line `#B9CBE0`, coral `#F06B4E`.
- **Typography:** a humanist sans-serif system stack for controls and body; a restrained, high-contrast serif only for the completed-results title.
- **Layout:** a centred reading column, open rather than card-heavy; the quiz uses a thin progress line, one prompt, and four equal answer controls. Results use three equal comparison columns on desktop and a single stack on mobile.
- **Signature:** quiet branching-line paths at page edges, matching the theme of patterns connecting and diverging. They are decorative only and disappear when reduced motion is preferred.
- **Allowed first-view copy:** `Pattern Check`, `A quick look at your patterns`, `Twenty private questions about attention, routines, sensory load and everyday impact. Nothing is saved.`, and `Start the check-in`.
- **Intentional plan adjustment:** the implementation uses the pale, open visual system above rather than a dark gradient or an eyebrow label. This keeps the page closer to the generated reference and the requested simple personal-site feel.

## Scoring and results

Each answer maps to 0–3. Each domain score is the average of its assigned answer values, normalised to 0–100 and rounded to a whole number. The score bands are deliberately descriptive:

- 0–24: few of these experiences reported
- 25–49: some of these experiences reported
- 50–74: a noticeable reported pattern
- 75–100: a strong reported pattern

The results page must show the raw context: “You selected often/almost always for X of Y [domain] prompts.” It must never call a band a diagnosis, severity level, or likelihood percentage. `Overlap` is presented only when both trait scores are at least 50; it explains that some people recognise patterns in both groups and that a score cannot determine why. The three score themes are labelled `Attention & executive function`, `Sensory, social & routine`, and `Day-to-day impact`.

## AI boundaries

The deterministic result remains the primary output. Sonnet adds only a short, warm rephrasing based on the precomputed score profile and trait labels; it cannot change scores, identify a condition, advise on medication, or use external tools. The request includes a fixed system instruction and a compact JSON profile; the service disables application body logging and does not enable prompt caching or request/response logging.

The initial release is bounded to 100 optional live explanations with `max_tokens: 300`. The model is not invoked in development, automated tests, or deployment verification.

## Security and privacy

- Raw answers stay in browser memory and are cleared when the page reloads or the person starts over.
- The public endpoint accepts only a Zod-validated profile object; it rejects extra fields, free text, and invalid scores.
- Cloud Run holds a dedicated AWS credential in Secret Manager. Its AWS policy permits only Bedrock invocation of the AU Sonnet inference profile in `ap-southeast-2`.
- No response bodies or profile fields are logged. Platform request metadata is retained only according to provider defaults.
- The client displays a plain-language notice before invoking the optional AI explanation.

## Failure handling

- Missing answer: keep the person on the question and state which choice is needed.
- No Bedrock configuration: hide the optional AI action while keeping complete local results.
- Bedrock/network failure: retain local scorecard and show “Your scores are still here; the optional explanation could not load. Try again later.”
- Invalid API input: return a generic 400 response without echoing data.

## Verification

- Unit-test score normalisation, bands, overlap logic, top-theme selection, and profile validation without calling Bedrock.
- Run a local browser flow on a narrow mobile viewport and desktop viewport, including keyboard navigation, reduced motion, restart, and the unavailable-AI state.
- Deploy with `AI_EXPLANATION_ENABLED=false` first, verify the public page and local scoring, then enable the optional route only after AWS credentials and least-privilege policy are confirmed.
