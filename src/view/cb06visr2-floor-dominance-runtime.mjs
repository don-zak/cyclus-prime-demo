export const CYCLUS_VIS_R2_FLOOR_DOMINANCE_PHASE_ID = 'CB-06-VIS-R2-correct-floor-dominance-polarity';

const DEFAULT_SCORE = 50;
const NEUTRAL_GAP = 3;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function readFiniteNumber(params, key) {
  const raw = params.get(key);
  if (raw === null || raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function readScorePair(params, playerKey, nyarKey, source) {
  const player = readFiniteNumber(params, playerKey);
  const nyar = readFiniteNumber(params, nyarKey);
  if (player === null || nyar === null) return null;
  return { playerScore: player, nyarScore: nyar, source, warnings: [] };
}

export function readCb06VisR2FloorDominanceFromParams(inputParams = new URLSearchParams()) {
  const params = inputParams instanceof URLSearchParams
    ? inputParams
    : new URLSearchParams(String(inputParams || ''));

  const matchPair = readScorePair(params, 'playerMatchScore', 'nyarMatchScore', 'matchScore');
  const explicitPair = matchPair || readScorePair(params, 'playerScore', 'nyarScore', 'explicitScore');

  const scoreAlias = readFiniteNumber(params, 'score');
  const nyarAlias = readFiniteNumber(params, 'nyarScore');

  const pair = explicitPair || (
    scoreAlias !== null && nyarAlias !== null
      ? { playerScore: scoreAlias, nyarScore: nyarAlias, source: 'legacyScorePair', warnings: ['legacy_score_alias_used_for_player'] }
      : { playerScore: DEFAULT_SCORE, nyarScore: DEFAULT_SCORE, source: 'defaultNeutral', warnings: ['missing_explicit_player_nyar_score_pair'] }
  );

  const scoreGap = Math.abs(pair.playerScore - pair.nyarScore);
  const side = scoreGap < NEUTRAL_GAP
    ? 'neutral'
    : pair.playerScore > pair.nyarScore ? 'player' : 'nyar';

  return Object.freeze({
    phaseId: CYCLUS_VIS_R2_FLOOR_DOMINANCE_PHASE_ID,
    playerScore: pair.playerScore,
    nyarScore: pair.nyarScore,
    scoreGap,
    side,
    source: pair.source,
    greenMeans: 'player',
    blackMeans: 'nyar',
    warnings: pair.warnings || [],
  });
}

export function computeCb06VisR2FloorVisualTokens(dominance) {
  const safe = dominance || readCb06VisR2FloorDominanceFromParams();
  const gapLevel = clamp((Number(safe.scoreGap) || 0) / 100, 0, 1);
  const leaderScore = Math.max(Number(safe.playerScore) || DEFAULT_SCORE, Number(safe.nyarScore) || DEFAULT_SCORE);
  const leaderLevel = clamp((leaderScore - DEFAULT_SCORE) / 50, 0, 1);

  if (safe.side === 'player') {
    const lightLift = clamp(0.070 + gapLevel * 0.58 + leaderLevel * 0.14, 0.070, 0.220);
    return Object.freeze({
      side: 'player',
      canvasLightDirection: 'lift',
      gapStroke: `rgba(${Math.round(210 + lightLift * 90)}, ${Math.round(226 + lightLift * 74)}, ${Math.round(218 + lightLift * 54)}, ${0.78 + lightLift * 0.32})`,
      gapWidth: `${(0.80 + lightLift * 0.52).toFixed(2)}px`,
      gapOpacity: (0.78 + lightLift * 0.24).toFixed(2),
      coreLift: lightLift.toFixed(3),
      fillLift: `rgba(190, 214, 196, ${(0.116 + lightLift * 0.42).toFixed(3)})`,
      tintLift: `rgba(116, 198, 132, ${(0.072 + lightLift * 0.35).toFixed(3)})`,
      glowA: `rgba(172, 244, 190, ${(0.135 + lightLift * 0.28).toFixed(3)})`,
      glowB: `rgba(214, 252, 222, ${(0.070 + lightLift * 0.18).toFixed(3)})`,
      referenceLineLift: (0.060 + lightLift * 0.18).toFixed(3),
      grainFill: 'rgba(76, 175, 80, .84)',
      grainEdge: 'rgba(212, 248, 212, .60)',
      grainCore: 'rgba(144, 230, 152, .24)',
      grainGlow: 'rgba(186, 242, 190, .09)',
      grainBlend: 'screen',
    });
  }

  if (safe.side === 'nyar') {
    const darkGrip = clamp(0.070 + gapLevel * 0.76 + leaderLevel * 0.16, 0.070, 0.260);
    return Object.freeze({
      side: 'nyar',
      canvasLightDirection: 'dim',
      gapStroke: `rgba(${Math.round(118 - darkGrip * 120)}, ${Math.round(124 - darkGrip * 118)}, ${Math.round(124 - darkGrip * 116)}, ${0.70 + darkGrip * 0.22})`,
      gapWidth: `${(0.88 + darkGrip * 0.76).toFixed(2)}px`,
      gapOpacity: (0.68 + darkGrip * 0.18).toFixed(2),
      coreLift: (0.020 + Math.max(0, 0.026 - darkGrip * 0.07)).toFixed(3),
      fillLift: `rgba(24, 28, 30, ${(0.054 + darkGrip * 0.20).toFixed(3)})`,
      tintLift: `rgba(8, 10, 12, ${(0.050 + darkGrip * 0.22).toFixed(3)})`,
      glowA: `rgba(78, 88, 90, ${(0.060 + darkGrip * 0.09).toFixed(3)})`,
      glowB: `rgba(24, 30, 32, ${(0.050 + darkGrip * 0.08).toFixed(3)})`,
      referenceLineLift: (0.030 + Math.max(0, 0.020 - darkGrip * 0.03)).toFixed(3),
      grainFill: 'rgba(5, 7, 8, .94)',
      grainEdge: 'rgba(122, 130, 132, .46)',
      grainCore: 'rgba(28, 34, 36, .26)',
      grainGlow: 'rgba(70, 78, 80, .09)',
      grainBlend: 'multiply',
    });
  }

  return Object.freeze({
    side: 'neutral',
    canvasLightDirection: 'neutral',
    gapStroke: 'rgba(226, 232, 230, .38)',
    gapWidth: '.76px',
    gapOpacity: '.80',
    coreLift: '0.064',
    fillLift: 'rgba(188, 198, 198, .125)',
    tintLift: 'rgba(196, 204, 204, .205)',
    glowA: 'rgba(158, 226, 216, .145)',
    glowB: 'rgba(184, 232, 224, .075)',
    referenceLineLift: '0.055',
    grainFill: 'transparent',
    grainEdge: 'transparent',
    grainCore: 'transparent',
    grainGlow: 'transparent',
    grainBlend: 'normal',
  });
}

export const __CB06_VIS_R2_TEST_ONLY__ = Object.freeze({
  NEUTRAL_GAP,
  DEFAULT_SCORE,
});
