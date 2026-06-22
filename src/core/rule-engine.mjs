import { getElement } from './element-model.mjs';
import { getShapeFamily, normalizeShape } from './shape-model.mjs';
import { validateCard } from './card-model.mjs';
import { createOutcome } from './outcome-model.mjs';

const AFFINITY = Object.freeze({
  Harmony: new Set([3, 6, 8]),
  Frequency: new Set([4, 8, 9]),
  Structure: new Set([5, 6, 10]),
  Chaos: new Set([7, 9]),
  Bridge: new Set([3, 5, 10]),
});

const PRESSURE_WEIGHT = Object.freeze({ none: 0, low: -1, medium: -2, high: -3, critical: -4, recovery: 1 });

export function evaluateInteraction({ card, selectedShape, pressureClass = 'none', recentPattern = 'balanced_player' } = {}) {
  if (!validateCard(card)) throw new Error('Cannot evaluate invalid card.');
  const element = getElement(card.element);
  const shape = normalizeShape(selectedShape ?? card.shape);
  const sameShape = shape === card.shape ? 2 : 0;
  const familyMatch = getShapeFamily(shape) === card.shapeFamily ? 1 : -1;
  const affinity = AFFINITY[element.name]?.has(shape) ? 2 : 0;
  const pressure = PRESSURE_WEIGHT[pressureClass] ?? 0;
  const pattern = recentPattern.includes('recover') || recentPattern.includes('stabil') ? 1 : 0;
  const chaosRisk = element.name === 'Chaos' && ['high', 'critical'].includes(pressureClass) ? -2 : 0;
  const bridgeRecovery = element.name === 'Bridge' && ['high', 'critical', 'recovery'].includes(pressureClass) ? 2 : 0;
  const score = element.scoreBias + sameShape + familyMatch + affinity + pressure + pattern + chaosRisk + bridgeRecovery;

  if (score >= 5) {
    return createOutcome({
      outcomeType: 'victory',
      label: 'Aligned execution',
      scoreDelta: 2,
      pressureDelta: -2,
      visualCue: 'relief_bloom',
      audioCue: 'lion_roar',
      nyarHint: 'n’yar reads a stable path: the card and shape are aligned.',
    });
  }
  if (score >= 3) {
    return createOutcome({
      outcomeType: 'recovery',
      label: 'Recovering alignment',
      scoreDelta: 1,
      pressureDelta: -1,
      visualCue: 'soft_relief',
      audioCue: 'soft_relief',
      nyarHint: 'n’yar notices recovery: the field is becoming readable again.',
    });
  }
  if (score >= 1) {
    return createOutcome({
      outcomeType: 'warning',
      label: 'Partial contact',
      scoreDelta: 0,
      pressureDelta: 1,
      visualCue: 'amber_warning',
      audioCue: 'low_pressure_rumble',
      nyarHint: 'n’yar warns: the pattern is not lost, but it needs cleaner contact.',
    });
  }
  if (element.name === 'Chaos') {
    return createOutcome({
      outcomeType: 'chaos',
      label: 'Controlled chaos',
      scoreDelta: -1,
      pressureDelta: 2,
      visualCue: 'controlled_chaos',
      audioCue: 'low_pressure_rumble',
      nyarHint: 'n’yar sees turbulence. Chaos must be held, not chased.',
    });
  }
  return createOutcome({
    outcomeType: 'defeat',
    label: 'Broken contact',
    scoreDelta: -1,
    pressureDelta: 2,
    visualCue: 'rock_crack',
    audioCue: 'rock_crack',
    nyarHint: 'n’yar marks a fracture: reset the contact and try a calmer route.',
  });
}
