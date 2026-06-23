const ELEMENT_KEYS = Object.freeze(["H", "F", "S", "C", "B"]);

function clamp01(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(1, number));
}

function clampScore(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(-10, Math.min(10, number));
}

function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round3(value) {
  return Math.round(Number(value) * 1000) / 1000;
}

function normalizeElementKey(elementKey) {
  const key = String(elementKey || "").trim().toUpperCase();
  return ELEMENT_KEYS.includes(key) ? key : "H";
}

function recentPatternStats(recentPlayerElements = []) {
  const recent = Array.isArray(recentPlayerElements)
    ? recentPlayerElements.map(normalizeElementKey)
    : [];

  const depth = recent.length;
  const last = recent.at(-1);

  let runLength = 0;
  for (let index = depth - 1; index >= 0; index -= 1) {
    if (recent[index] !== last) break;
    runLength += 1;
  }

  const dominantCount = Math.max(
    0,
    ...ELEMENT_KEYS.map((key) => recent.filter((item) => item === key).length)
  );

  const hasPredictiveHistory = depth >= 3;

  return {
    recent,
    last,
    rhythmPressure: hasPredictiveHistory ? clamp01(runLength / Math.min(depth, 4)) : 0,
    repetitionPressure: hasPredictiveHistory ? clamp01((dominantCount - 1) / Math.max(1, depth - 1)) : 0,
    historyDepth: hasPredictiveHistory ? clamp01((depth - 2) / 5) : 0
  };
}


const ELEMENT_MEDIATION_CENTER = Object.freeze({
  "H|S": "F",
  "F|C": "S",
  "S|B": "C",
  "H|C": "B",
  "F|B": "H"
});

function elementPairKey(leftElementKey, rightElementKey) {
  const left = normalizeElementKey(leftElementKey);
  const right = normalizeElementKey(rightElementKey);
  if (left === right) return "";
  const ordered = [left, right].sort((a, b) => ELEMENT_KEYS.indexOf(a) - ELEMENT_KEYS.indexOf(b));
  return ordered[0] + "|" + ordered[1];
}

export function getCgtElementMediationCenter(leftElementKey, rightElementKey) {
  return ELEMENT_MEDIATION_CENTER[elementPairKey(leftElementKey, rightElementKey)] || null;
}

export function calculateElementMediationValue({
  elementKey,
  recentPlayerElements = []
} = {}) {
  const element = normalizeElementKey(elementKey);
  const recent = Array.isArray(recentPlayerElements)
    ? recentPlayerElements.map(normalizeElementKey).filter(Boolean)
    : [];

  const distinctRecent = [];
  for (let index = recent.length - 1; index >= 0; index -= 1) {
    const key = recent[index];
    if (!distinctRecent.includes(key)) distinctRecent.push(key);
    if (distinctRecent.length >= 2) break;
  }

  if (distinctRecent.length < 2) {
    return Object.freeze({
      value: 0,
      pair: Object.freeze([]),
      centerElement: null,
      matched: false
    });
  }

  const pair = Object.freeze([distinctRecent[1], distinctRecent[0]]);
  const centerElement = getCgtElementMediationCenter(pair[0], pair[1]);
  const matched = centerElement === element;
  const historyLift = clamp01(Math.min(recent.length, 6) / 6) * 0.10;
  const value = matched ? clamp01(0.30 + historyLift) : 0;

  return Object.freeze({
    value: round3(value),
    pair,
    centerElement,
    matched
  });
}

export function calculateCgtNyarFateVector({
  elementKey,
  preview = {},
  playerOwnedCount = 0,
  systemOwnedCount = 0,
  availableSlotsAfterMove = 0,
  recentPlayerElements = []
} = {}) {
  const element = normalizeElementKey(elementKey);

  const deltaSystem = safeNumber(preview.deltaSystem, 0);
  const deltaMargin = safeNumber(preview.deltaMargin, 0);
  const affinity = clamp01(preview.affinity);
  const bridge = clamp01(preview.after?.bridge);
  const coherence = clamp01(preview.after?.coherence ?? preview.coherence ?? 0.5);

  const playerLeadPressure = clamp01(Math.max(0, playerOwnedCount - systemOwnedCount) / 4);
  const systemDeficit = clamp01(Math.max(0, playerOwnedCount - systemOwnedCount) / 4);
  const mobility = clamp01(availableSlotsAfterMove / 10);
  const { rhythmPressure, repetitionPressure, historyDepth } = recentPatternStats(recentPlayerElements);

  const stabilityBase = clamp01(coherence * 0.52 + affinity * 0.32 + bridge * 0.16);
  const hybridityBase = clamp01(affinity * (1 - affinity) * 4);
  const distortionBase = clamp01((1 - coherence) * 0.38 + Math.max(0, -deltaMargin) * 0.055);
  const extinctionBase = clamp01((1 - affinity) * 0.32 + (1 - mobility) * 0.18 + systemDeficit * 0.10);
  const collapseBase = clamp01((1 - coherence) * 0.30 + playerLeadPressure * 0.16 + Math.max(0, -deltaMargin) * 0.055);
  const flourishingBase = clamp01(coherence * 0.34 + bridge * 0.24 + Math.max(0, deltaSystem) * 0.07);

  const fate = {
    stability: stabilityBase,
    hybridity: hybridityBase,
    distortion: distortionBase,
    extinction: extinctionBase,
    collapse: collapseBase,
    flourishing: flourishingBase
  };

  if (element === "H") {
    fate.stability = clamp01(fate.stability + 0.20);
    fate.collapse = clamp01(fate.collapse - 0.10);
    fate.distortion = clamp01(fate.distortion - 0.04);
    fate.flourishing = clamp01(fate.flourishing + 0.07);
  }

  if (element === "F") {
    const patternLift = clamp01((rhythmPressure * 0.16) + (repetitionPressure * 0.10) + (historyDepth * 0.04));
    fate.hybridity = clamp01(fate.hybridity + patternLift);
    fate.distortion = clamp01(fate.distortion + rhythmPressure * 0.05);
    fate.stability = clamp01(fate.stability + 0.04);
    fate.flourishing = clamp01(fate.flourishing + historyDepth * 0.04);
  }

  if (element === "S") {
    fate.stability = clamp01(fate.stability + 0.13);
    fate.extinction = clamp01(fate.extinction - 0.10);
    fate.collapse = clamp01(fate.collapse - 0.07);
    fate.distortion = clamp01(fate.distortion - 0.03);
  }

  if (element === "C") {
    const threatLift = clamp01(playerLeadPressure * 0.16 + Math.max(0, -deltaMargin) * 0.025);
    fate.distortion = clamp01(fate.distortion + 0.10 + threatLift);
    fate.collapse = clamp01(fate.collapse + 0.09 + threatLift);
    fate.stability = clamp01(fate.stability - 0.12);
    fate.flourishing = clamp01(fate.flourishing - 0.03);
  }

  if (element === "B") {
    fate.flourishing = clamp01(fate.flourishing + bridge * 0.15);
    fate.stability = clamp01(fate.stability + bridge * 0.08);
    fate.extinction = clamp01(fate.extinction - bridge * 0.12);
    fate.hybridity = clamp01(fate.hybridity + bridge * 0.04);
  }

  return Object.freeze(Object.fromEntries(
    Object.entries(fate).map(([key, value]) => [key, round3(value)])
  ));
}

export function calculateCgtNyarPredictiveScore({
  elementKey,
  aiScore = 0,
  preview = {},
  playerOwnedCount = 0,
  systemOwnedCount = 0,
  availableSlotsAfterMove = 0,
  recentPlayerElements = []
} = {}) {
  const element = normalizeElementKey(elementKey);
  const fate = calculateCgtNyarFateVector({
    elementKey: element,
    preview,
    playerOwnedCount,
    systemOwnedCount,
    availableSlotsAfterMove,
    recentPlayerElements
  });

  const immediate = clampScore(aiScore);
  const bridge = clamp01(preview.after?.bridge);
  const coherence = clamp01(preview.after?.coherence ?? preview.coherence ?? 0.5);
  const affinity = clamp01(preview.affinity);
  const deltaMargin = safeNumber(preview.deltaMargin, 0);
  const deltaSystem = safeNumber(preview.deltaSystem, 0);

  const totalOwned = Math.max(1, playerOwnedCount + systemOwnedCount);
  const playerShare = clamp01(playerOwnedCount / totalOwned);
  const playerLeadPressure = clamp01(Math.max(0, playerOwnedCount - systemOwnedCount) / 4);
  const systemDeficit = playerLeadPressure;
  const mobility = clamp01(availableSlotsAfterMove / 10);
  const calmOpening = clamp01(1 - ((playerOwnedCount + systemOwnedCount) / 8));

  const {
    rhythmPressure,
    repetitionPressure,
    historyDepth
  } = recentPatternStats(recentPlayerElements);

  const mediation = calculateElementMediationValue({
    elementKey: element,
    recentPlayerElements
  });
  const mediationScore = mediation.value;

  const playerThreat =
    clamp01(
      playerLeadPressure * 0.38 +
      playerShare * 0.18 +
      Math.max(0, -deltaMargin) * 0.05 +
      coherence * 0.12
    );

  const constructiveFate =
    fate.stability * 0.28 +
    fate.flourishing * 0.24 +
    fate.hybridity * 0.10 -
    fate.extinction * 0.16 -
    fate.collapse * 0.08 -
    fate.distortion * 0.06;

  const destructiveFate =
    fate.collapse * 0.28 +
    fate.distortion * 0.22 -
    fate.extinction * 0.10;

  const trueCollapsePressure = clamp01(
    Math.max(0, fate.collapse - 0.56) * 2.4 +
    Math.max(0, fate.distortion - 0.50) * 1.6 +
    playerThreat * 0.22 +
    Math.max(0, -deltaMargin) * 0.025 -
    fate.stability * 0.10
  );

const patternPressure = clamp01(
  rhythmPressure * 0.46 +
  repetitionPressure * 0.34 +
  historyDepth * 0.20
);

const collapseRolePressure = clamp01(
  trueCollapsePressure * 0.56 +
  Math.max(0, fate.collapse - 0.34) * 0.72 +
  Math.max(0, fate.distortion - 0.34) * 0.46 +
  playerThreat * 0.16 -
  fate.stability * 0.06 -
  calmOpening * 0.10
);

const recoveryTransitionPressure = clamp01(
  bridge * 0.46 +
  systemDeficit * 0.34 +
  fate.flourishing * 0.20 -
  trueCollapsePressure * 0.22 -
  fate.collapse * 0.08
);
const mediationRoleGate = clamp01(
  1 -
  Math.max(0, collapseRolePressure - 0.24) * 2.80 -
  Math.max(0, recoveryTransitionPressure - 0.32) * 2.60 -
  Math.max(0, trueCollapsePressure - 0.36) * 1.40
);
const collapseMediationGuard = element === "F"
  ? clamp01(1 - Math.max(0, fate.collapse - 0.30) * 7.00 - Math.max(0, fate.distortion - 0.28) * 5.00)
  : 1;
const recoveryMediationGuard = element === "S"
  ? clamp01(1 - Math.max(0, fate.flourishing - 0.36) * 10.00)
  : 1;
const roleSpecificMediationGate = clamp01(mediationRoleGate * collapseMediationGuard * recoveryMediationGuard);
const effectiveMediationScore = mediationScore * roleSpecificMediationGate;

  const recentRoleElements = Array.isArray(recentPlayerElements)
    ? recentPlayerElements.map(normalizeElementKey).filter(Boolean).slice(-5)
    : [];

  const lastRecentRoleElement = recentRoleElements.at(-1) || "";

  const recentRoleShare = (role) => {
    if (!recentRoleElements.length) return 0;
    return clamp01(recentRoleElements.filter((item) => item === role).length / recentRoleElements.length);
  };

  const repeatedRolePressure = (role) => {
    if (recentRoleElements.length < 2 || lastRecentRoleElement !== role) return 0;
    return clamp01(
      recentRoleShare(role) * 0.72 +
      0.18 +
      repetitionPressure * 0.10
    );
  };

const chaosMemoryPressure = repeatedRolePressure("C");
const bridgeMemoryPressure = repeatedRolePressure("B");
const counterRoleMemoryPressure = clamp01(
  chaosMemoryPressure +
  bridgeMemoryPressure
);

  const roleFit = {
    H:
      fate.stability * 0.54 +
      constructiveFate * 0.30 +
      calmOpening * 0.24 +
    (1 - playerThreat) * 0.14 -
    patternPressure * 0.06 -
    counterRoleMemoryPressure * 0.04,
    F:
      fate.hybridity * 0.22 +
      rhythmPressure * 0.28 +
      repetitionPressure * 0.18 +
      historyDepth * 0.08 +
      constructiveFate * 0.08 +
      patternPressure * 0.08,

    S:
      fate.stability * 0.32 +
      (1 - fate.extinction) * 0.22 +
      (1 - fate.collapse) * 0.18 +
      affinity * 0.16 +
      (1 - mobility) * 0.08 -
      collapseRolePressure * 0.05 -
      patternPressure * 0.035 -
      chaosMemoryPressure * 0.08 -
      bridgeMemoryPressure * 0.06,

    C:
      destructiveFate * (0.34 + playerThreat * 0.86) +
      playerThreat * 0.34 +
      Math.max(0, -deltaMargin) * 0.045 +
      trueCollapsePressure * 0.22 +
      collapseRolePressure * 0.22 +
      chaosMemoryPressure * 0.34 -
      fate.stability * 0.07 -
      calmOpening * 0.14,

    B:
      fate.flourishing * 0.34 +
      bridge * 0.42 +
      recoveryTransitionPressure * 0.16 +
      bridgeMemoryPressure * 0.28 +
      fate.stability * 0.10 +
      (1 - fate.extinction) * 0.10 +
      systemDeficit * 0.22 -
      trueCollapsePressure * 0.08 -
      collapseRolePressure * 0.10
  }[element];


  const fateAdvantage = {
    H:
      constructiveFate +
      fate.stability * 0.16 -
      fate.collapse * 0.10 -
      patternPressure * 0.04 -
      counterRoleMemoryPressure * 0.025,

    F:
      fate.hybridity * 0.18 +
      rhythmPressure * 0.24 +
      repetitionPressure * 0.16 +
      constructiveFate * 0.12 +
      patternPressure * 0.06,

    S:
      fate.stability * 0.24 +
      (1 - fate.extinction) * 0.18 +
      (1 - fate.collapse) * 0.16 +
      affinity * 0.12 -
      collapseRolePressure * 0.035 -
      patternPressure * 0.025 -
      chaosMemoryPressure * 0.05 -
      bridgeMemoryPressure * 0.04,

    C:
      destructiveFate * (0.30 + playerThreat * 0.90) +
      playerThreat * 0.30 +
      Math.max(0, -deltaMargin) * 0.035 +
      trueCollapsePressure * 0.08 +
      collapseRolePressure * 0.12 +
      chaosMemoryPressure * 0.22,
    B:
      fate.flourishing * 0.30 +
      bridge * 0.38 +
      recoveryTransitionPressure * 0.14 +
      bridgeMemoryPressure * 0.16 +
      fate.stability * 0.08 +
      systemDeficit * 0.24 -
      trueCollapsePressure * 0.06 -
      collapseRolePressure * 0.08
  }[element];

  const predictiveScore =
    immediate * 0.42 +
    fateAdvantage * 0.72 +
    roleFit * 0.92 +
    effectiveMediationScore * 2.05 +
    Math.max(0, deltaSystem) * 0.035;

  return Object.freeze({
    elementKey: element,
    immediateScore: round3(immediate),
    predictiveScore: round3(predictiveScore),
    fate,
    roleFit: round3(roleFit),
    fateAdvantage: round3(fateAdvantage),
    mediation,
    mediationScore: round3(mediationScore),
    mediationGate: round3(mediationRoleGate),
    collapseMediationGuard: round3(collapseMediationGuard),
    recoveryMediationGuard: round3(recoveryMediationGuard),
    roleSpecificMediationGate: round3(roleSpecificMediationGate),
    effectiveMediationScore: round3(effectiveMediationScore)
  });
}

export function rankCgtNyarCandidates(candidates = [], context = {}) {
  const ranked = (Array.isArray(candidates) ? candidates : [])
    .map((candidate) => {
      const evaluation = calculateCgtNyarPredictiveScore({
        elementKey: candidate.elementKey,
        aiScore: candidate.aiScore,
        preview: candidate.preview || candidate,
        playerOwnedCount: context.playerOwnedCount,
        systemOwnedCount: context.systemOwnedCount,
        availableSlotsAfterMove: context.availableSlotsAfterMove,
        recentPlayerElements: context.recentPlayerElements
      });

      return Object.freeze({
        ...candidate,
        cgtNyar: evaluation,
        predictiveScore: evaluation.predictiveScore
      });
    })
    .sort((left, right) => right.predictiveScore - left.predictiveScore);

  return Object.freeze(ranked);
}





