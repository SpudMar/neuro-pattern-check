import { ANSWERS, QUESTIONS, buildProfile, scoreAnswers, scoreBand } from '/scoring.js';
import { comparisonText } from '/result-copy.js';

const answers = {};
let index = 0;
let result = null;

function announce(message) {
  document.querySelector('#status').textContent = message;
}

function domainDetails(domain) {
  if (domain === 'attention') {
    return { label: 'Attention & executive function', countLabel: 'attention & executive function', total: 7 };
  }
  if (domain === 'sensorySocial') {
    return { label: 'Sensory, social & routine', countLabel: 'sensory, social & routine', total: 7 };
  }
  return { label: 'Day-to-day impact', countLabel: 'day-to-day impact', total: 6 };
}

function renderWelcome() {
  document.querySelector('.masthead').hidden = false;
  document.querySelector('#check-in').hidden = true;
  document.querySelector('#results').hidden = true;
}

function focusTitle(id) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

function renderQuestion() {
  const masthead = document.querySelector('.masthead');
  const checkIn = document.querySelector('#check-in');
  const results = document.querySelector('#results');
  const question = QUESTIONS[index];

  if (!question) {
    result = scoreAnswers(answers);
    renderResults();
    return;
  }

  masthead.hidden = true;
  results.hidden = true;
  checkIn.hidden = false;

  const details = domainDetails(question.domain);
  const selectedValue = answers[question.id];
  const progress = Math.round(((index + 1) / QUESTIONS.length) * 100);
  checkIn.innerHTML = `
    <div class="question-flow">
      <div class="question-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${QUESTIONS.length}" aria-valuenow="${index + 1}" aria-label="Question ${index + 1} of ${QUESTIONS.length}">
        <p id="question-progress">Question ${index + 1} of ${QUESTIONS.length}</p>
        <span class="progress-track" aria-hidden="true"><span style="--progress: ${progress}%"></span></span>
      </div>
      <p class="question-domain">${details.label}</p>
      <h2 id="question-title" tabindex="-1">${question.prompt}</h2>
      <p id="question-privacy" class="question-privacy">Choose the answer that is closest for you. You can go back and change an answer.</p>
      <div class="answer-grid" role="group" aria-labelledby="question-title" aria-describedby="question-privacy">
        ${ANSWERS.map((answer, value) => `
          <button class="answer-button" type="button" data-answer-value="${value}" aria-pressed="${selectedValue === value}">
            ${answer}
          </button>
        `).join('')}
      </div>
      <div class="question-actions">
        <button id="back-button" class="text-button" type="button" ${index === 0 ? 'hidden' : ''}>Back</button>
        <p>Private to this browser session.</p>
      </div>
    </div>
  `;

  announce(`Question ${index + 1} of ${QUESTIONS.length}: ${details.label}.`);
  focusTitle('question-title');
}

function themeText(themes) {
  if (themes.length === 0) return 'No prompts in this group were selected often or almost always.';
  return `Frequently selected themes: ${themes.join(', ')}.`;
}

function scoreCard(domain, currentResult) {
  const details = domainDetails(domain);
  const score = currentResult[domain];
  const count = currentResult.counts[domain];
  const themes = currentResult.themes[domain];
  const promptLabel = count === 1 ? 'prompt' : 'prompts';

  return `
    <article class="score-card">
      <h3>${details.label}</h3>
      <p class="score-number"><span>${score}</span><span aria-hidden="true">/100</span><span class="sr-only"> out of 100</span></p>
      <div class="score-track" role="img" aria-label="${details.label}: ${score} out of 100"><span style="--score: ${score}%"></span></div>
      <p class="score-band">${scoreBand(score)}</p>
      <p class="count-context">You selected often/almost always for <strong>${count}</strong> of <strong>${details.total}</strong> ${details.countLabel} ${promptLabel}.</p>
      <p class="theme-copy">${themeText(themes)}</p>
    </article>
  `;
}

function renderResults() {
  const masthead = document.querySelector('.masthead');
  const checkIn = document.querySelector('#check-in');
  const results = document.querySelector('#results');

  masthead.hidden = true;
  checkIn.hidden = true;
  results.hidden = false;

  // The profile stays local until the optional explanation flow is added.
  buildProfile(result);

  results.innerHTML = `
    <div class="results-intro">
      <p class="completion-note">20 questions completed</p>
      <h2 id="results-title" tabindex="-1">Here’s your pattern check</h2>
      <p>Your responses highlight the areas below. Use them as a starting point for self-understanding, not a diagnosis.</p>
    </div>
    <div class="score-grid">
      ${scoreCard('attention', result)}
      ${scoreCard('sensorySocial', result)}
      ${scoreCard('impact', result)}
    </div>
    <section class="comparison" aria-labelledby="comparison-title">
      <h3 id="comparison-title">A comparison of the two pattern groups</h3>
      <p>${comparisonText(result)}</p>
      <p class="result-boundary">These scores describe how often experiences were reported. They cannot identify a cause or diagnose a condition.</p>
    </section>
    <div class="result-actions" aria-label="Result actions">
      <button id="review-button" class="secondary-button" type="button">Review answers</button>
      <button id="restart-button" type="button">Start again</button>
    </div>
    <div class="optional-explanation" aria-label="Optional explanation">
      <button id="explain-button" class="outline-button" type="button" disabled aria-describedby="explain-note">Explain this profile</button>
      <p id="explain-note">Optional explanation is unavailable in this local-only preview.</p>
    </div>
  `;

  announce('Your pattern check is ready.');
  focusTitle('results-title');
}

function restart() {
  for (const id of Object.keys(answers)) delete answers[id];
  index = 0;
  result = null;
  renderWelcome();
  document.querySelector('#start-button').focus();
  announce('The check-in has been restarted and all answers were cleared.');
}

document.querySelector('#start-button').addEventListener('click', () => {
  index = 0;
  result = null;
  renderQuestion();
});

document.querySelector('#check-in').addEventListener('click', (event) => {
  const answerButton = event.target.closest('[data-answer-value]');
  if (answerButton) {
    const value = Number(answerButton.dataset.answerValue);
    if (!Number.isInteger(value) || value < 0 || value >= ANSWERS.length) return;
    answers[QUESTIONS[index].id] = value;
    index += 1;
    renderQuestion();
    return;
  }

  if (event.target.closest('#back-button') && index > 0) {
    index -= 1;
    renderQuestion();
  }
});

document.querySelector('#results').addEventListener('click', (event) => {
  if (event.target.closest('#restart-button')) {
    restart();
    return;
  }

  if (event.target.closest('#review-button')) {
    index = QUESTIONS.length - 1;
    renderQuestion();
  }
});

renderWelcome();
