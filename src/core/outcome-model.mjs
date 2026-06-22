const VALID_OUTCOME_TYPES = new Set(['victory', 'defeat', 'warning', 'recovery', 'neutral', 'chaos']);

export function createOutcome({ outcomeType = 'neutral', label = 'Neutral result', scoreDelta = 0, pressureDelta = 0, visualCue = 'steady', audioCue = 'none', nyarHint = 'n’yar is watching the pattern.' } = {}) {
  if (!VALID_OUTCOME_TYPES.has(outcomeType)) {
    throw new Error(`Unsupported outcome type: ${outcomeType}`);
  }
  return Object.freeze({ outcomeType, label, scoreDelta, pressureDelta, visualCue, audioCue, nyarHint });
}

export function isPositiveOutcome(outcome) {
  return ['victory', 'recovery'].includes(outcome?.outcomeType);
}
