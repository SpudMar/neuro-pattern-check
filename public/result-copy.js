export function comparisonText(current) {
  const difference = Math.abs(current.attention - current.sensorySocial);
  if (current.overlap) return 'Both groups of experiences were reported often. Some people recognise patterns in both; this page cannot tell why.';
  if (difference < 10) return 'The two groups of experiences were reported at a similar level.';
  return current.attention > current.sensorySocial
    ? 'Attention and executive-function experiences were reported more often than sensory, social and routine experiences.'
    : 'Sensory, social and routine experiences were reported more often than attention and executive-function experiences.';
}
