export const CYCLUS_POSITION_AWARENESS_PHASE_ID =
  "CB-06-POS-01R-2-hard-last-move-fallback";

function normalizeShapeId(shapeValue = 3) {
  const shape = Number.parseInt(String(shapeValue), 10);
  if (!Number.isInteger(shape) || shape < 3) return 3;
  return Math.min(10, shape);
}

function normalizeSlotIndex(slotValue, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const slot = Number.parseInt(String(slotValue), 10);
  if (!Number.isInteger(slot) || slot < 1 || slot > shape) return null;
  return slot;
}

function normalizeElementKey(elementValue) {
  const key = String(elementValue ?? "").trim().toUpperCase();
  return ["H", "F", "S", "C", "B"].includes(key) ? key : null;
}

function uniqueNormalizedSlots(values = [], shapeValue = 3) {
  const slots = [];
  const seen = new Set();
  for (const value of Array.isArray(values) ? values : []) {
    const slot = normalizeSlotIndex(value, shapeValue);
    if (slot === null || seen.has(slot)) continue;
    seen.add(slot);
    slots.push(slot);
  }
  return slots.sort((left, right) => left - right);
}

function ringDistance(leftSlot, rightSlot, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const left = normalizeSlotIndex(leftSlot, shape);
  const right = normalizeSlotIndex(rightSlot, shape);
  if (left === null || right === null) return null;
  const raw = Math.abs(left - right);
  return Math.min(raw, shape - raw);
}

function ringNeighbors(slotValue, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const slot = normalizeSlotIndex(slotValue, shape);
  if (slot === null) return [];
  const previous = slot === 1 ? shape : slot - 1;
  const next = slot === shape ? 1 : slot + 1;
  return previous === next ? [previous] : [previous, next];
}

function oppositeSlots(slotValue, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const slot = normalizeSlotIndex(slotValue, shape);
  if (slot === null || shape < 4) return [];
  if (shape % 2 === 0) {
    return [((slot - 1 + shape / 2) % shape) + 1];
  }
  return [
    ((slot - 1 + Math.floor(shape / 2)) % shape) + 1,
    ((slot - 1 + Math.ceil(shape / 2)) % shape) + 1,
  ].filter((value, index, array) => array.indexOf(value) === index);
}

function isOwnerAlias(ownerValue, ownerName) {
  const owner = String(ownerValue ?? "").toLowerCase().replace("â€™", "'");
  return ownerName === "player"
    ? ["player", "guest", "human"].includes(owner)
    : ["nyar", "n'yar", "system", "ai"].includes(owner);
}

function getLastOwnedActivation(activations = [], ownerName, shapeValue = 3) {
  if (!Array.isArray(activations)) return null;
  for (let index = activations.length - 1; index >= 0; index -= 1) {
    const activation = activations[index] || {};
    if (!isOwnerAlias(activation.owner, ownerName)) continue;
    const slot = normalizeSlotIndex(activation.slotIndex ?? activation.slot ?? activation.index, shapeValue);
    if (slot === null) continue;
    return Object.freeze({
      slotIndex: slot,
      elementKey: normalizeElementKey(activation.elementKey ?? activation.element ?? activation.key),
      source: "github_law_activations",
    });
  }
  return null;
}

function getLastOwnedSlot(activations = [], ownerName, shapeValue = 3) {
  return getLastOwnedActivation(activations, ownerName, shapeValue)?.slotIndex ?? null;
}

function activationSlotsByOwner(activations = [], ownerName, shapeValue = 3) {
  if (!Array.isArray(activations)) return [];
  const slots = [];
  for (const activation of activations) {
    if (!isOwnerAlias(activation?.owner, ownerName)) continue;
    slots.push(activation?.slotIndex ?? activation?.slot ?? activation?.index);
  }
  return uniqueNormalizedSlots(slots, shapeValue);
}

function countAdjacentOwned(candidateSlot, ownedSlots = [], shapeValue = 3) {
  const neighbors = new Set(ringNeighbors(candidateSlot, shapeValue));
  return uniqueNormalizedSlots(ownedSlots, shapeValue).filter((slot) => neighbors.has(slot)).length;
}

function roundScore(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 1000) / 1000;
}

function clampPositionScore(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return roundScore(Math.max(0, Math.min(0.18, numeric)));
}

function computeCandidatePositionAudit({
  shapeId = 3,
  candidate,
  playerOwnedSlots = [],
  nyarOwnedSlots = [],
  emptySlots = [],
  lastPlayerSlot = null,
  lastPlayerElement = null,
  lastNyarSlot = null,
  lastNyarElement = null,
  lastPlayerSlotSource = null,
  lastNyarSlotSource = null,
} = {}) {
  const shape = normalizeShapeId(shapeId);
  const slotIndex = normalizeSlotIndex(candidate?.slotIndex ?? candidate?.slot, shape);
  const normalizedPlayerSlots = uniqueNormalizedSlots(playerOwnedSlots, shape);
  const normalizedNyarSlots = uniqueNormalizedSlots(nyarOwnedSlots, shape);
  const normalizedEmptySlots = uniqueNormalizedSlots(emptySlots, shape);
  const normalizedLastPlayerElement = normalizeElementKey(lastPlayerElement);
  const normalizedLastNyarElement = normalizeElementKey(lastNyarElement);
  const reasons = [];
  const warnings = [];

  if (slotIndex === null) {
    return Object.freeze({
      enabled: true,
      slotIndex: null,
      positionScore: 0,
      positionReasons: ["invalid_slot"],
      positionWarnings: ["candidate_slot_could_not_be_normalized"],
      auditOnly: true,
      positionAdjusted: false,
    });
  }

  const neighboringSlots = ringNeighbors(slotIndex, shape);
  const opposite = oppositeSlots(slotIndex, shape);
  const playerAdjacentCount = countAdjacentOwned(slotIndex, normalizedPlayerSlots, shape);
  const nyarAdjacentCount = countAdjacentOwned(slotIndex, normalizedNyarSlots, shape);
  const distanceToLastPlayerSlot = lastPlayerSlot === null
    ? null
    : ringDistance(slotIndex, lastPlayerSlot, shape);
  const distanceToLastNyarSlot = lastNyarSlot === null
    ? null
    : ringDistance(slotIndex, lastNyarSlot, shape);
  const adjacentToLastPlayerSlot = distanceToLastPlayerSlot === 1;
  const adjacentToPlayer = playerAdjacentCount > 0;
  const adjacentToNyar = nyarAdjacentCount > 0;
  const blocksPlayerExpansion = adjacentToLastPlayerSlot || playerAdjacentCount >= 2;
  const extendsNyarStructure = adjacentToNyar;
  const contestsHotZone = adjacentToPlayer && adjacentToNyar;
  const isolatedFarSlot = !adjacentToPlayer && !adjacentToNyar && (distanceToLastPlayerSlot === null || distanceToLastPlayerSlot > 1);
  const legalEmpty = normalizedEmptySlots.includes(slotIndex);

  let score = 0;

  if (adjacentToLastPlayerSlot) {
    score += 0.04;
    reasons.push("adjacent_to_last_player_slot");
  }
  if (blocksPlayerExpansion) {
    score += 0.06;
    reasons.push("blocks_player_expansion");
  }
  if (extendsNyarStructure) {
    score += 0.05;
    reasons.push("extends_nyar_structure");
  }
  if (contestsHotZone) {
    score += 0.03;
    reasons.push("contests_hot_zone");
  }
  if (isolatedFarSlot) {
    score -= 0.03;
    reasons.push("isolated_far_slot");
  }
  if (!legalEmpty) {
    warnings.push("candidate_slot_not_listed_empty");
  }

  const positionScore = clampPositionScore(score);

  return Object.freeze({
    enabled: true,
    auditOnly: true,
    positionAdjusted: false,
    slotIndex,
    shapeId: shape,
    positionScore,
    positionReasons: reasons,
    positionWarnings: warnings,
    distanceToLastPlayerSlot,
    distanceToLastNyarSlot,
    lastPlayerSlot,
    lastPlayerElement: normalizedLastPlayerElement,
    lastPlayerSlotSource,
    lastNyarSlot,
    lastNyarElement: normalizedLastNyarElement,
    lastNyarSlotSource,
    adjacentToLastPlayerSlot,
    adjacentToPlayer,
    adjacentToNyar,
    blocksPlayerExpansion,
    extendsNyarStructure,
    contestsHotZone,
    isolatedFarSlot,
    legalEmpty,
    playerAdjacentCount,
    nyarAdjacentCount,
    neighboringSlots,
    oppositeSlots: opposite,
  });
}

export function createPositionAwarenessAudit({
  shapeId = 3,
  activations = [],
  playerOwnedSlots = null,
  nyarOwnedSlots = null,
  emptySlots = [],
  candidates = [],
  topSlot = null,
  lastPlayerSlot = null,
  lastPlayerElement = null,
  lastPlayerSlotSource = null,
  lastNyarSlot = null,
  lastNyarElement = null,
  lastNyarSlotSource = null,
} = {}) {
  const shape = normalizeShapeId(shapeId);
  const normalizedPlayerOwnedSlots = Array.isArray(playerOwnedSlots)
    ? uniqueNormalizedSlots(playerOwnedSlots, shape)
    : activationSlotsByOwner(activations, "player", shape);
  const normalizedNyarOwnedSlots = Array.isArray(nyarOwnedSlots)
    ? uniqueNormalizedSlots(nyarOwnedSlots, shape)
    : activationSlotsByOwner(activations, "nyar", shape);
  const normalizedEmptySlots = uniqueNormalizedSlots(emptySlots, shape);
  const activationLastPlayer = getLastOwnedActivation(activations, "player", shape);
  const activationLastNyar = getLastOwnedActivation(activations, "nyar", shape);
  const explicitLastPlayerSlot = normalizeSlotIndex(lastPlayerSlot, shape);
  const explicitLastNyarSlot = normalizeSlotIndex(lastNyarSlot, shape);
  const resolvedLastPlayerSlot = explicitLastPlayerSlot
    ?? activationLastPlayer?.slotIndex
    ?? (normalizedPlayerOwnedSlots.length ? normalizedPlayerOwnedSlots[normalizedPlayerOwnedSlots.length - 1] : null);
  const resolvedLastNyarSlot = explicitLastNyarSlot
    ?? activationLastNyar?.slotIndex
    ?? (normalizedNyarOwnedSlots.length ? normalizedNyarOwnedSlots[normalizedNyarOwnedSlots.length - 1] : null);
  const resolvedLastPlayerElement = normalizeElementKey(lastPlayerElement) ?? activationLastPlayer?.elementKey ?? null;
  const resolvedLastNyarElement = normalizeElementKey(lastNyarElement) ?? activationLastNyar?.elementKey ?? null;
  const resolvedLastPlayerSlotSource = explicitLastPlayerSlot !== null
    ? (lastPlayerSlotSource || "explicit_runtime_state")
    : activationLastPlayer?.source
      ? activationLastPlayer.source
      : normalizedPlayerOwnedSlots.length
        ? "player_or_nyar_owned_slots_runtime_fallback"
        : null;
  const resolvedLastNyarSlotSource = explicitLastNyarSlot !== null
    ? (lastNyarSlotSource || "explicit_runtime_state")
    : activationLastNyar?.source
      ? activationLastNyar.source
      : normalizedNyarOwnedSlots.length
        ? "player_or_nyar_owned_slots_runtime_fallback"
        : null;
  const topSlotIndex = normalizeSlotIndex(topSlot, shape);

  const candidateAudits = (Array.isArray(candidates) ? candidates : []).map((candidate, rankIndex) => {
    const audit = computeCandidatePositionAudit({
      shapeId: shape,
      candidate,
      playerOwnedSlots: normalizedPlayerOwnedSlots,
      nyarOwnedSlots: normalizedNyarOwnedSlots,
      emptySlots: normalizedEmptySlots,
      lastPlayerSlot: resolvedLastPlayerSlot,
      lastPlayerElement: resolvedLastPlayerElement,
      lastPlayerSlotSource: resolvedLastPlayerSlotSource,
      lastNyarSlot: resolvedLastNyarSlot,
      lastNyarElement: resolvedLastNyarElement,
      lastNyarSlotSource: resolvedLastNyarSlotSource,
    });

    return Object.freeze({
      rank: rankIndex + 1,
      elementKey: candidate?.elementKey ?? null,
      slotIndex: audit.slotIndex,
      ...audit,
    });
  });

  const topAudit = candidateAudits.find((audit) => audit.slotIndex === topSlotIndex) ?? candidateAudits[0] ?? null;

  return Object.freeze({
    phaseId: CYCLUS_POSITION_AWARENESS_PHASE_ID,
    enabled: true,
    auditOnly: true,
    positionAdjusted: false,
    shapeId: shape,
    playerOwnedSlots: normalizedPlayerOwnedSlots,
    nyarOwnedSlots: normalizedNyarOwnedSlots,
    emptySlots: normalizedEmptySlots,
    lastPlayerSlot: resolvedLastPlayerSlot,
    lastPlayerElement: resolvedLastPlayerElement,
    lastPlayerSlotSource: resolvedLastPlayerSlotSource,
    lastNyarSlot: resolvedLastNyarSlot,
    lastNyarElement: resolvedLastNyarElement,
    lastNyarSlotSource: resolvedLastNyarSlotSource,
    topSlot: topSlotIndex,
    topPositionScore: topAudit?.positionScore ?? null,
    topPositionReasons: topAudit?.positionReasons ?? [],
    candidateCount: candidateAudits.length,
    candidateAudits,
  });
}


export const CYCLUS_POSITION_SHADOW_BLEND_PHASE_ID =
  "CB-06-POS-02A-shadow-position-blend";

const DEFAULT_POSITION_BLEND_CAP = 0.14;
const DEFAULT_POSITION_BLEND_MIN_SCORE = 0.1;
const DEFAULT_POSITION_BLEND_MAX_PREDICTIVE_GAP = 0.14;

function normalizePredictiveScore(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function getCandidateIdentity(candidate = {}) {
  return `${normalizeSlotIndex(candidate.slotIndex ?? candidate.slot, 10) ?? "null"}:${normalizeElementKey(candidate.elementKey ?? candidate.element) ?? "null"}`;
}

function getPositionAuditForCandidate(positionAwareness = {}, candidate = {}) {
  const slotIndex = normalizeSlotIndex(candidate?.slotIndex ?? candidate?.slot, positionAwareness?.shapeId ?? 3);
  const elementKey = normalizeElementKey(candidate?.elementKey ?? candidate?.element);
  return (Array.isArray(positionAwareness?.candidateAudits) ? positionAwareness.candidateAudits : [])
    .find((audit) => audit?.slotIndex === slotIndex && normalizeElementKey(audit?.elementKey) === elementKey) || null;
}

function hasOnlyExtendReason(audit = {}) {
  const reasons = Array.isArray(audit?.positionReasons) ? audit.positionReasons : [];
  return reasons.length === 1 && reasons[0] === "extends_nyar_structure";
}

function isMediationGuardSafe(candidate = {}) {
  const cgt = candidate?.cgtNyar || {};
  const guards = [
    cgt.collapseMediationGuard,
    cgt.recoveryMediationGuard,
    cgt.roleSpecificMediationGate,
  ];
  return guards.every((guard) => !Number.isFinite(Number(guard)) || Number(guard) >= 0.5);
}

function createCandidateShadowBlend({
  candidate,
  audit,
  originalTopPredictiveScore = 0,
  rank = 1,
  cap = DEFAULT_POSITION_BLEND_CAP,
  minScore = DEFAULT_POSITION_BLEND_MIN_SCORE,
  maxPredictiveGap = DEFAULT_POSITION_BLEND_MAX_PREDICTIVE_GAP,
} = {}) {
  const predictiveScore = normalizePredictiveScore(candidate?.predictiveScore);
  const rawPositionScore = clampPositionScore(audit?.positionScore ?? 0);
  const predictiveGapFromOriginalTop = roundScore(originalTopPredictiveScore - predictiveScore);
  const legalEmpty = audit?.legalEmpty !== false;
  const hasDefensivePosition = audit?.adjacentToLastPlayerSlot === true || audit?.blocksPlayerExpansion === true || audit?.contestsHotZone === true;
  const hasEnoughPositionScore = rawPositionScore >= minScore;
  const notOnlyExtend = !hasOnlyExtendReason(audit);
  const predictiveGapWithinLimit = predictiveGapFromOriginalTop <= maxPredictiveGap;
  const mediationGuardSafe = isMediationGuardSafe(candidate);
  const positionBlendEligible = Boolean(
    legalEmpty &&
    hasDefensivePosition &&
    hasEnoughPositionScore &&
    notOnlyExtend &&
    predictiveGapWithinLimit &&
    mediationGuardSafe
  );
  const positionBoost = positionBlendEligible ? roundScore(Math.min(cap, rawPositionScore)) : 0;
  const positionAdjustedScore = roundScore(predictiveScore + positionBoost);
  const positionBlendReasons = [];

  if (positionBlendEligible) positionBlendReasons.push("eligible_bounded_position_shadow_boost");
  if (!legalEmpty) positionBlendReasons.push("blocked_not_legal_empty");
  if (!hasDefensivePosition) positionBlendReasons.push("blocked_no_defensive_or_contested_position_reason");
  if (!hasEnoughPositionScore) positionBlendReasons.push("blocked_position_score_below_minimum");
  if (!notOnlyExtend) positionBlendReasons.push("blocked_extend_only_reason");
  if (!predictiveGapWithinLimit) positionBlendReasons.push("blocked_predictive_gap_too_large");
  if (!mediationGuardSafe) positionBlendReasons.push("blocked_mediation_guard_not_safe");

  return Object.freeze({
    rank,
    elementKey: normalizeElementKey(candidate?.elementKey ?? candidate?.element),
    slotIndex: normalizeSlotIndex(candidate?.slotIndex ?? candidate?.slot, audit?.shapeId ?? 3),
    predictiveScore: roundScore(predictiveScore),
    positionScore: rawPositionScore,
    positionBoost,
    positionAdjustedScore,
    positionBlendEligible,
    positionBlendReasons,
    positionReasons: Array.isArray(audit?.positionReasons) ? audit.positionReasons : [],
    predictiveGapFromOriginalTop,
    cap,
    legalEmpty,
    hasDefensivePosition,
    mediationGuardSafe,
    positionAdjusted: false,
  });
}

export function createShadowPositionBlend({
  candidates = [],
  positionAwareness = null,
  cap = DEFAULT_POSITION_BLEND_CAP,
  minScore = DEFAULT_POSITION_BLEND_MIN_SCORE,
  maxPredictiveGap = DEFAULT_POSITION_BLEND_MAX_PREDICTIVE_GAP,
} = {}) {
  const normalizedCandidates = Array.isArray(candidates) ? candidates : [];
  const originalTop = normalizedCandidates[0] || null;
  const originalTopPredictiveScore = normalizePredictiveScore(originalTop?.predictiveScore);
  const candidateBlends = normalizedCandidates.map((candidate, index) => createCandidateShadowBlend({
    candidate,
    audit: getPositionAuditForCandidate(positionAwareness || {}, candidate),
    originalTopPredictiveScore,
    rank: index + 1,
    cap,
    minScore,
    maxPredictiveGap,
  }));

  const shadowTop = candidateBlends.reduce((best, candidate) => {
    if (!best) return candidate;
    if (candidate.positionAdjustedScore > best.positionAdjustedScore) return candidate;
    if (candidate.positionAdjustedScore === best.positionAdjustedScore && candidate.rank < best.rank) return candidate;
    return best;
  }, null);
  const originalBlendTop = candidateBlends[0] || null;
  const wouldPositionChange = Boolean(
    shadowTop && originalBlendTop && getCandidateIdentity(shadowTop) !== getCandidateIdentity(originalBlendTop)
  );

  return Object.freeze({
    phaseId: CYCLUS_POSITION_SHADOW_BLEND_PHASE_ID,
    enabled: true,
    mode: "shadow",
    auditOnly: true,
    positionAdjusted: false,
    blendAppliedToDecision: false,
    cap,
    minScore,
    maxPredictiveGap,
    candidateCount: candidateBlends.length,
    wouldPositionChange,
    originalTopCandidate: originalBlendTop,
    shadowTopCandidate: shadowTop,
    originalTopScore: originalBlendTop?.predictiveScore ?? null,
    shadowTopScore: shadowTop?.positionAdjustedScore ?? null,
    shadowGainOverOriginal: shadowTop && originalBlendTop
      ? roundScore(shadowTop.positionAdjustedScore - originalBlendTop.positionAdjustedScore)
      : null,
    eligibleCandidateCount: candidateBlends.filter((candidate) => candidate.positionBlendEligible).length,
    candidateBlends,
  });
}

export const CYCLUS_POSITION_LIVE_BLEND_PHASE_ID =
  "CB-06-POS-02B-live-bounded-position-blend";

const DEFAULT_POSITION_LIVE_MIN_SHADOW_GAIN = 0.03;
const DEFAULT_POSITION_LIVE_MIN_SCORE = 0.18;

function isSameCandidateIdentity(left = {}, right = {}) {
  return getCandidateIdentity(left) === getCandidateIdentity(right);
}

function hasStrongLivePosition(candidate = {}) {
  const reasons = Array.isArray(candidate?.positionReasons) ? candidate.positionReasons : [];
  const score = Number(candidate?.positionScore ?? 0);
  return Boolean(
    candidate?.positionBlendEligible === true &&
    score >= DEFAULT_POSITION_LIVE_MIN_SCORE &&
    (
      reasons.includes("contests_hot_zone") ||
      (reasons.includes("blocks_player_expansion") && reasons.includes("extends_nyar_structure"))
    )
  );
}

function originalCandidateIsWeakForLiveBlend(candidate = {}) {
  const reasons = Array.isArray(candidate?.positionReasons) ? candidate.positionReasons : [];
  const score = Number(candidate?.positionScore ?? 0);
  return Boolean(
    score <= 0.05 ||
    reasons.includes("isolated_far_slot") ||
    hasOnlyExtendReason(candidate)
  );
}

export function createLiveBoundedPositionBlend({
  candidates = [],
  positionAwareness = null,
  cap = DEFAULT_POSITION_BLEND_CAP,
  minScore = DEFAULT_POSITION_BLEND_MIN_SCORE,
  maxPredictiveGap = DEFAULT_POSITION_BLEND_MAX_PREDICTIVE_GAP,
  minShadowGain = DEFAULT_POSITION_LIVE_MIN_SHADOW_GAIN,
  minLivePositionScore = DEFAULT_POSITION_LIVE_MIN_SCORE,
  enabled = true,
  optOut = false,
} = {}) {
  const shadow = createShadowPositionBlend({
    candidates,
    positionAwareness,
    cap,
    minScore,
    maxPredictiveGap,
  });
  const originalTopCandidate = shadow.originalTopCandidate || null;
  const shadowTopCandidate = shadow.shadowTopCandidate || null;
  const shadowGain = Number(shadow.shadowGainOverOriginal ?? 0);
  const shadowTopScore = Number(shadowTopCandidate?.positionScore ?? 0);
  const candidateChanged = Boolean(
    shadow.wouldPositionChange &&
    originalTopCandidate &&
    shadowTopCandidate &&
    !isSameCandidateIdentity(originalTopCandidate, shadowTopCandidate)
  );
  const optOutActive = optOut === true || enabled === false;
  const originalWeakEnough = originalCandidateIsWeakForLiveBlend(originalTopCandidate || {});
  const shadowStrongEnough = hasStrongLivePosition(shadowTopCandidate || {}) && shadowTopScore >= minLivePositionScore;
  const gainEnough = shadowGain >= minShadowGain;
  const liveEligible = Boolean(
    !optOutActive &&
    candidateChanged &&
    shadowTopCandidate?.positionBlendEligible === true &&
    shadowStrongEnough &&
    gainEnough &&
    originalWeakEnough
  );
  const selectedCandidate = liveEligible ? shadowTopCandidate : originalTopCandidate;
  const decisionReasons = [];

  if (liveEligible) decisionReasons.push("live_bounded_position_blend_applied");
  if (optOutActive) decisionReasons.push("blocked_position_blend_opt_out");
  if (!candidateChanged) decisionReasons.push("kept_original_no_shadow_candidate_change");
  if (candidateChanged && !shadowTopCandidate?.positionBlendEligible) decisionReasons.push("blocked_shadow_top_not_blend_eligible");
  if (candidateChanged && !shadowStrongEnough) decisionReasons.push("blocked_shadow_position_not_strong_enough");
  if (candidateChanged && !gainEnough) decisionReasons.push("blocked_shadow_gain_below_minimum");
  if (candidateChanged && !originalWeakEnough) decisionReasons.push("blocked_original_position_not_weak_enough");

  const candidateBlends = shadow.candidateBlends.map((candidate) => Object.freeze({
    ...candidate,
    positionAdjusted: Boolean(liveEligible && selectedCandidate && isSameCandidateIdentity(candidate, selectedCandidate)),
    selectedByPositionBlend: Boolean(liveEligible && selectedCandidate && isSameCandidateIdentity(candidate, selectedCandidate)),
  }));

  return Object.freeze({
    phaseId: CYCLUS_POSITION_LIVE_BLEND_PHASE_ID,
    enabled: true,
    mode: optOutActive ? "shadow_opt_out" : "live_bounded",
    auditOnly: optOutActive,
    positionAdjusted: liveEligible,
    blendAppliedToDecision: liveEligible,
    cap,
    minScore,
    maxPredictiveGap,
    minShadowGain,
    minLivePositionScore,
    candidateCount: shadow.candidateCount,
    wouldPositionChange: shadow.wouldPositionChange,
    originalTopCandidate,
    shadowTopCandidate,
    selectedCandidate,
    originalTopScore: shadow.originalTopScore,
    shadowTopScore: shadow.shadowTopScore,
    selectedScore: selectedCandidate?.positionAdjustedScore ?? selectedCandidate?.predictiveScore ?? null,
    shadowGainOverOriginal: shadow.shadowGainOverOriginal,
    eligibleCandidateCount: shadow.eligibleCandidateCount,
    decisionReasons,
    liveEligibility: Object.freeze({
      optOutActive,
      candidateChanged,
      originalWeakEnough,
      shadowStrongEnough,
      gainEnough,
      shadowTopEligible: shadowTopCandidate?.positionBlendEligible === true,
    }),
    candidateBlends,
    shadowAudit: shadow,
  });
}
