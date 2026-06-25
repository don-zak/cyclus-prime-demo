export const CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_PHASE_ID = 'CB-06-VIS-R3-live-adaptive-grain-refresh';

const DEFAULT_SCORE = 50;
const NEUTRAL_GAP = 3;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function finiteNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function readFiniteNumber(params, key) {
  const raw = params.get(key);
  if (raw === null || raw === '') return null;
  return finiteNumber(raw);
}

function readScorePair(params, playerKey, nyarKey, source) {
  const player = readFiniteNumber(params, playerKey);
  const nyar = readFiniteNumber(params, nyarKey);
  if (player === null || nyar === null) return null;
  return { playerScore: player, nyarScore: nyar, source, warnings: [] };
}

export function readCb06VisR3FloorDominanceFromScores(playerScore, nyarScore, source = 'liveMatchScore') {
  const player = finiteNumber(playerScore);
  const nyar = finiteNumber(nyarScore);
  const pair = player !== null && nyar !== null
    ? { playerScore: player, nyarScore: nyar, source, warnings: [] }
    : { playerScore: DEFAULT_SCORE, nyarScore: DEFAULT_SCORE, source: 'defaultNeutral', warnings: ['missing_live_score_pair'] };

  const scoreGap = Math.abs(pair.playerScore - pair.nyarScore);
  const side = scoreGap < NEUTRAL_GAP
    ? 'neutral'
    : pair.playerScore > pair.nyarScore ? 'player' : 'nyar';

  return Object.freeze({
    phaseId: CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_PHASE_ID,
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

export function readCb06VisR3FloorDominanceFromParams(inputParams = new URLSearchParams()) {
  const params = inputParams instanceof URLSearchParams
    ? inputParams
    : new URLSearchParams(String(inputParams || ''));

  const matchPair = readScorePair(params, 'playerMatchScore', 'nyarMatchScore', 'matchScore');
  const explicitPair = matchPair || readScorePair(params, 'playerScore', 'nyarScore', 'explicitScore');
  const scoreAlias = readFiniteNumber(params, 'score');
  const nyarAlias = readFiniteNumber(params, 'nyarScore');

  if (explicitPair) {
    return readCb06VisR3FloorDominanceFromScores(
      explicitPair.playerScore,
      explicitPair.nyarScore,
      explicitPair.source
    );
  }

  if (scoreAlias !== null && nyarAlias !== null) {
    const dominance = readCb06VisR3FloorDominanceFromScores(scoreAlias, nyarAlias, 'legacyScorePair');
    return Object.freeze({
      ...dominance,
      warnings: ['legacy_score_alias_used_for_player'],
    });
  }

  const dominance = readCb06VisR3FloorDominanceFromScores(DEFAULT_SCORE, DEFAULT_SCORE, 'legacyScoreFallback');
  return Object.freeze({
    ...dominance,
    warnings: ['score_alone_ignored_for_dominance'],
  });
}

export function computeCb06VisR3AdaptiveGrainMetrics(dominance) {
  const safe = dominance || readCb06VisR3FloorDominanceFromScores(DEFAULT_SCORE, DEFAULT_SCORE, 'defaultNeutral');
  const scoreGap = Number(safe.scoreGap) || 0;
  const playerScore = Number(safe.playerScore) || DEFAULT_SCORE;
  const nyarScore = Number(safe.nyarScore) || DEFAULT_SCORE;
  const leaderScore = Math.max(playerScore, nyarScore);
  const gapLevel = clamp(scoreGap / 100, 0, 1);
  const leaderLevel = clamp((leaderScore - DEFAULT_SCORE) / 50, 0, 1);

  // VIS-R3B calibration: the first VIS-R3 pass was technically live but visually
  // too aggressive. With match scores that sum to 100, leaderLevel mostly repeats
  // gapLevel, so adding both made a 66/34 score look close to a terminal 100/0
  // dominance state. Use an eased gap curve so the spread grows gently at normal
  // match gaps and reserves near-full coverage/lighting for near-terminal gaps.
  const dominanceLevel = safe.side === 'neutral'
    ? 0
    : clamp(Math.pow(gapLevel, 1.55) * 0.82, 0, 0.82);

  const visualLevel = dominanceLevel;

  return Object.freeze({
    phaseId: CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_PHASE_ID,
    side: safe.side,
    scoreGap,
    gapLevel,
    leaderLevel,
    dominanceLevel,
    visualLevel,
    radiusFactor: 0.46 + visualLevel * 1.18,
    coverageFraction: clamp(0.012 + visualLevel * 0.245 + leaderLevel * 0.045, 0.018, 0.315),
    minSpacing: Math.max(7, 26 - visualLevel * 12 - leaderLevel * 2.8),
    playerLift: safe.side === 'player' ? clamp(0.035 + visualLevel * 0.34 + gapLevel * 0.10, 0.035, 0.220) : 0,
    nyarDim: safe.side === 'nyar' ? clamp(0.045 + visualLevel * 0.40 + gapLevel * 0.12, 0.045, 0.240) : 0,
  });
}

export function computeCb06VisR3FloorVisualTokens(dominance) {
  const safe = dominance || readCb06VisR3FloorDominanceFromScores(DEFAULT_SCORE, DEFAULT_SCORE, 'defaultNeutral');
  const metrics = computeCb06VisR3AdaptiveGrainMetrics(safe);

  if (safe.side === 'player') {
    const lift = metrics.playerLift;
    const washOpacity = clamp(0.020 + metrics.visualLevel * 0.160 + metrics.gapLevel * 0.055, 0.020, 0.170);
    return Object.freeze({
      side: 'player',
      canvasLightDirection: 'lift',
      gapStroke: `rgba(${Math.round(214 + lift * 92)}, ${Math.round(236 + lift * 48)}, ${Math.round(214 + lift * 62)}, ${clamp(0.72 + lift * 0.58, 0.72, 0.94).toFixed(3)})`,
      gapWidth: `${(0.76 + lift * 0.92).toFixed(2)}px`,
      gapOpacity: clamp(0.74 + lift * 0.46, 0.74, 0.94).toFixed(2),
      coreLift: clamp(0.052 + lift * 0.58, 0.052, 0.190).toFixed(3),
      fillLift: `rgba(126, 178, 128, ${clamp(0.064 + lift * 0.58, 0.064, 0.215).toFixed(3)})`,
      tintLift: `rgba(76, 175, 80, ${clamp(0.044 + lift * 0.54, 0.044, 0.180).toFixed(3)})`,
      glowA: `rgba(178, 252, 184, ${clamp(0.105 + lift * 0.52, 0.105, 0.230).toFixed(3)})`,
      glowB: `rgba(226, 255, 226, ${clamp(0.054 + lift * 0.34, 0.054, 0.130).toFixed(3)})`,
      referenceLineLift: clamp(0.052 + lift * 0.24, 0.052, 0.118).toFixed(3),
      canvasWash: `rgba(76, 175, 80, ${washOpacity.toFixed(3)})`,
      canvasWashRadius: `${Math.round(42 + metrics.visualLevel * 24)}%`,
      grainFill: 'rgba(76, 175, 80, .92)',
      grainEdge: 'rgba(220, 255, 220, .70)',
      grainCore: 'rgba(134, 226, 142, .36)',
      grainGlow: 'rgba(204, 255, 204, .16)',
      grainBlend: 'screen',
      metrics,
    });
  }

  if (safe.side === 'nyar') {
    // VIS-R3D: keep the neutral grey hex-floor light, but make n'yar visible
    // through stronger local charcoal mosaic grains.  This avoids the failed
    // VIS-R3C invisible-charcoal state without returning to a full-canvas dark
    // mat or global dim wash.
    return Object.freeze({
      side: 'nyar',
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
      canvasWash: 'rgba(196, 204, 204, 0)',
      canvasWashRadius: '44%',
      grainFill: 'rgba(4, 6, 7, .985)',
      grainEdge: 'rgba(188, 196, 196, .40)',
      grainCore: 'rgba(0, 0, 0, .52)',
      grainGlow: 'rgba(34, 38, 40, .22)',
      grainBlend: 'multiply',
      metrics,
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
    canvasWash: 'rgba(196, 204, 204, 0)',
    canvasWashRadius: '44%',
    grainFill: 'transparent',
    grainEdge: 'transparent',
    grainCore: 'transparent',
    grainGlow: 'transparent',
    grainBlend: 'normal',
    metrics,
  });
}

export function createCb06VisR3DominanceSignature(dominance) {
  const safe = dominance || readCb06VisR3FloorDominanceFromScores(DEFAULT_SCORE, DEFAULT_SCORE, 'defaultNeutral');
  return [
    safe.source,
    safe.side,
    String(safe.playerScore),
    String(safe.nyarScore),
    String(safe.scoreGap)
  ].join(':');
}

export const __CB06_VIS_R3_TEST_ONLY__ = Object.freeze({
  NEUTRAL_GAP,
  DEFAULT_SCORE,
});
