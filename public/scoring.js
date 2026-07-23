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
  const responses = questions.map((question, index) => ({
    value: answers[question.id] ?? 0,
    theme: question.theme,
    index,
  }));
  const values = responses.map((response) => response.value);
  const score = Math.round((values.reduce((total, value) => total + value, 0) / (questions.length * 3)) * 100);
  const themes = responses
    .filter((response) => response.value >= 2)
    .sort((left, right) => right.value - left.value || left.index - right.index)
    .slice(0, 3)
    .map((response) => response.theme);

  return { score, highCount: values.filter((value) => value >= 2).length, themes };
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
