export const CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID =
  "CB-06-NYAR-R2E-live-flag-outcome-comparison";

export const CYCLUS_NYAR_RELATIONAL_CLOSURE_AUDIT_PHASE_ID =
  CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID;

export const CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE = 20;
export const CYCLUS_NYAR_RELATIONAL_CONFIDENCE_THRESHOLD = 10;
export const CYCLUS_NYAR_RELATIONAL_SUPERIORITY_DELTA = 3;

const CYCLUS_NYAR_R2B_TIE_BREAK_MODES = Object.freeze({
  CLOSURE_WHEN_NYAR_FAVORED: "closure_when_nyar_favored",
  PRESSURE_WHEN_NOT_FAVORED: "pressure_when_path_not_serving_nyar",
});

const ELEMENT_KEYS = Object.freeze(["H", "F", "S", "C", "B"]);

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
  return ELEMENT_KEYS.includes(key) ? key : null;
}

function normalizeOwner(ownerValue) {
  const owner = String(ownerValue ?? "").trim().toLowerCase().replace("â€™", "'");
  if (["player", "guest", "human"].includes(owner)) return "player";
  if (["nyar", "n'yar", "system", "ai"].includes(owner)) return "nyar";
  return "none";
}

function roundScore(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 1000) / 1000;
}

function uniqueNormalizedSlots(values = [], shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const seen = new Set();
  const slots = [];
  for (const value of Array.isArray(values) ? values : []) {
    const slot = normalizeSlotIndex(value, shape);
    if (slot === null || seen.has(slot)) continue;
    seen.add(slot);
    slots.push(slot);
  }
  return slots.sort((left, right) => left - right);
}

function previousSlot(slotIndex, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const slot = normalizeSlotIndex(slotIndex, shape);
  if (slot === null) return null;
  return slot === 1 ? shape : slot - 1;
}

function nextSlot(slotIndex, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const slot = normalizeSlotIndex(slotIndex, shape);
  if (slot === null) return null;
  return slot === shape ? 1 : slot + 1;
}

function ringNeighbors(slotIndex, shapeValue = 3) {
  const previous = previousSlot(slotIndex, shapeValue);
  const next = nextSlot(slotIndex, shapeValue);
  if (previous === null || next === null) return [];
  return previous === next ? [previous] : [previous, next];
}

function ringDistance(leftSlot, rightSlot, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const left = normalizeSlotIndex(leftSlot, shape);
  const right = normalizeSlotIndex(rightSlot, shape);
  if (left === null || right === null) return null;
  const raw = Math.abs(left - right);
  return Math.min(raw, shape - raw);
}

function oppositeSlots(slotIndex, shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const slot = normalizeSlotIndex(slotIndex, shape);
  if (slot === null || shape < 4) return [];
  if (shape % 2 === 0) {
    return [((slot - 1 + shape / 2) % shape) + 1];
  }
  return [
    ((slot - 1 + Math.floor(shape / 2)) % shape) + 1,
    ((slot - 1 + Math.ceil(shape / 2)) % shape) + 1,
  ].filter((value, index, array) => array.indexOf(value) === index);
}

function normalizeActivation(activation = {}, shapeValue = 3) {
  const slotIndex = normalizeSlotIndex(
    activation.slotIndex ?? activation.slot ?? activation.index,
    shapeValue,
  );
  if (slotIndex === null) return null;

  return Object.freeze({
    slotIndex,
    owner: normalizeOwner(activation.owner),
    elementKey: normalizeElementKey(activation.elementKey ?? activation.element ?? activation.key),
  });
}

function activationMapBySlot(activations = [], shapeValue = 3) {
  const map = new Map();
  for (const activation of Array.isArray(activations) ? activations : []) {
    const normalized = normalizeActivation(activation, shapeValue);
    if (!normalized || normalized.owner === "none") continue;
    if (!map.has(normalized.slotIndex)) {
      map.set(normalized.slotIndex, normalized);
    }
  }
  return map;
}

function slotsByOwnerFromActivations(activations = [], ownerName = "player", shapeValue = 3) {
  return uniqueNormalizedSlots(
    (Array.isArray(activations) ? activations : [])
      .filter((activation) => normalizeOwner(activation?.owner) === ownerName)
      .map((activation) => activation?.slotIndex ?? activation?.slot ?? activation?.index),
    shapeValue,
  );
}

function getLastOwnedActivation(activations = [], ownerName = "player", shapeValue = 3) {
  if (!Array.isArray(activations)) return null;
  for (let index = activations.length - 1; index >= 0; index -= 1) {
    const normalized = normalizeActivation(activations[index], shapeValue);
    if (!normalized || normalized.owner !== ownerName) continue;
    return normalized;
  }
  return null;
}

function countAdjacentOwned(slotIndex, ownedSlots = [], shapeValue = 3) {
  const neighbors = new Set(ringNeighbors(slotIndex, shapeValue));
  return uniqueNormalizedSlots(ownedSlots, shapeValue)
    .filter((slot) => neighbors.has(slot)).length;
}

function countOccupiedRingEdges(occupiedSlots = [], shapeValue = 3) {
  const shape = normalizeShapeId(shapeValue);
  const occupied = new Set(uniqueNormalizedSlots(occupiedSlots, shape));
  let edges = 0;
  for (let slot = 1; slot <= shape; slot += 1) {
    if (occupied.has(slot) && occupied.has(nextSlot(slot, shape))) edges += 1;
  }
  return edges;
}

function summarizeCandidate(candidate = {}) {
  if (!candidate) return null;
  return Object.freeze({
    elementKey: normalizeElementKey(candidate.elementKey ?? candidate.element),
    slotIndex: normalizeSlotIndex(candidate.slotIndex ?? candidate.slot, candidate.shapeId ?? 10),
    aiScore: Number.isFinite(Number(candidate.aiScore)) ? Number(candidate.aiScore) : null,
    predictiveScore: Number.isFinite(Number(candidate.predictiveScore)) ? Number(candidate.predictiveScore) : null,
  });
}

function candidateIdentity(candidate = {}) {
  const elementKey = normalizeElementKey(candidate.elementKey ?? candidate.element);
  const slotIndex = normalizeSlotIndex(candidate.slotIndex ?? candidate.slot, 10);
  return `${slotIndex ?? "null"}:${elementKey ?? "null"}`;
}

function component(score, reasons) {
  return Object.freeze({
    score: roundScore(score),
    reasons: Object.freeze([...reasons]),
  });
}

function computeLocalRelationComponent({ slotIndex, playerOwnedSlots, nyarOwnedSlots, shape }) {
  const playerAdjacentCount = countAdjacentOwned(slotIndex, playerOwnedSlots, shape);
  const nyarAdjacentCount = countAdjacentOwned(slotIndex, nyarOwnedSlots, shape);
  const reasons = [];
  let score = 0;

  if (nyarAdjacentCount > 0) {
    score += nyarAdjacentCount * 5;
    reasons.push("touches_nyar_relation");
  }
  if (playerAdjacentCount > 0) {
    score += playerAdjacentCount * 3;
    reasons.push("reads_player_relation");
  }
  if (nyarAdjacentCount > 0 && playerAdjacentCount > 0) {
    score += 3;
    reasons.push("contested_local_relation");
  }

  return component(score, reasons);
}

function computeBetweenTwoElementsComponent({ slotIndex, activationMap, shape }) {
  const left = activationMap.get(previousSlot(slotIndex, shape)) || null;
  const right = activationMap.get(nextSlot(slotIndex, shape)) || null;
  const reasons = [];
  let score = 0;

  if (left && right) {
    score += 8;
    reasons.push("positioned_between_two_occupied_slots");

    if (left.elementKey && right.elementKey && left.elementKey !== right.elementKey) {
      score += 3;
      reasons.push("mediates_two_distinct_elements");
    }
    if (left.owner === "nyar" && right.owner === "nyar") {
      score += 4;
      reasons.push("connects_two_nyar_edges");
    } else if (left.owner === "player" && right.owner === "player") {
      score += 4;
      reasons.push("cuts_two_player_edges");
    } else if (left.owner !== right.owner) {
      score += 5;
      reasons.push("bridges_mixed_owner_pressure");
    }
  }

  return {
    ...component(score, reasons),
    left,
    right,
    matched: Boolean(left && right),
  };
}

function computeClosureProgressComponent({ slotIndex, occupiedSlots, emptySlots, shape }) {
  const occupiedBefore = uniqueNormalizedSlots(occupiedSlots, shape);
  const emptyBefore = uniqueNormalizedSlots(emptySlots, shape);
  const occupiedAfter = new Set([...occupiedBefore, slotIndex]);
  const emptyAfterCount = Math.max(0, emptyBefore.includes(slotIndex) ? emptyBefore.length - 1 : shape - occupiedAfter.size);
  const progress = occupiedAfter.size / shape;
  const reasons = [];
  let score = Math.round(progress * 8);

  if (emptyAfterCount === 0) {
    score += 12;
    reasons.push("completes_shape_closure");
  } else if (emptyAfterCount === 1) {
    score += 8;
    reasons.push("one_move_from_shape_closure");
  } else if (progress >= 0.7) {
    score += 4;
    reasons.push("late_round_closure_pressure");
  } else {
    reasons.push("partial_closure_progress");
  }

  return {
    ...component(score, reasons),
    occupiedBefore: occupiedBefore.length,
    occupiedAfter: occupiedAfter.size,
    emptyAfterCount,
    progress: roundScore(progress),
  };
}

function computeGlobalPatternComponent({ slotIndex, occupiedSlots, shape }) {
  const occupiedBefore = uniqueNormalizedSlots(occupiedSlots, shape);
  const beforeEdges = countOccupiedRingEdges(occupiedBefore, shape);
  const afterEdges = countOccupiedRingEdges([...occupiedBefore, slotIndex], shape);
  const addedEdges = Math.max(0, afterEdges - beforeEdges);
  const density = afterEdges / shape;
  const reasons = [];
  let score = Math.min(10, Math.round(afterEdges * 1.6 + addedEdges * 2 + density * 4));

  if (addedEdges > 0) reasons.push("adds_ring_relationship_edge");
  if (afterEdges >= Math.max(2, Math.floor(shape / 2))) reasons.push("supports_global_relationship_density");
  if (!reasons.length) reasons.push("low_global_relationship_density");

  return {
    ...component(score, reasons),
    beforeEdges,
    afterEdges,
    addedEdges,
    density: roundScore(density),
  };
}

function computeOpponentBlockComponent({ slotIndex, playerOwnedSlots, lastPlayerSlot, shape }) {
  const playerAdjacentCount = countAdjacentOwned(slotIndex, playerOwnedSlots, shape);
  const distanceToLastPlayerSlot = lastPlayerSlot === null ? null : ringDistance(slotIndex, lastPlayerSlot, shape);
  const reasons = [];
  let score = 0;

  if (playerAdjacentCount > 0) {
    score += playerAdjacentCount * 4;
    reasons.push("blocks_player_neighbor_relation");
  }
  if (playerAdjacentCount >= 2) {
    score += 8;
    reasons.push("blocks_player_two_side_closure");
  }
  if (distanceToLastPlayerSlot === 1) {
    score += 4;
    reasons.push("answers_last_player_move");
  }

  return {
    ...component(score, reasons),
    playerAdjacentCount,
    distanceToLastPlayerSlot,
  };
}

function computeIsolationPenaltyComponent({ localRelation, betweenTwoElements }) {
  const hasLocalRelation = localRelation.score > 0;
  const hasBridgeRelation = betweenTwoElements.matched === true;
  const reasons = [];
  let penalty = 0;

  if (!hasLocalRelation && !hasBridgeRelation) {
    penalty = 8;
    reasons.push("isolated_move_no_relation");
  }

  return Object.freeze({
    penalty,
    reasons: Object.freeze(reasons),
  });
}

function computeElementRoleComponent({
  elementKey,
  slotIndex,
  playerOwnedSlots,
  nyarOwnedSlots,
  activationMap,
  betweenTwoElements,
  closureProgress,
  opponentBlock,
  shape,
}) {
  const reasons = [];
  let score = 0;
  const playerAdjacentCount = countAdjacentOwned(slotIndex, playerOwnedSlots, shape);
  const nyarAdjacentCount = countAdjacentOwned(slotIndex, nyarOwnedSlots, shape);
  const bothNyarNeighbors = betweenTwoElements.left?.owner === "nyar" && betweenTwoElements.right?.owner === "nyar";
  const bothPlayerNeighbors = betweenTwoElements.left?.owner === "player" && betweenTwoElements.right?.owner === "player";
  const mixedOwners = betweenTwoElements.left && betweenTwoElements.right && betweenTwoElements.left.owner !== betweenTwoElements.right.owner;
  const oppositeOccupied = oppositeSlots(slotIndex, shape).some((slot) => activationMap.has(slot));

  if (elementKey === "H") {
    if (nyarAdjacentCount > 0 && playerAdjacentCount === 0) {
      score += 4;
      reasons.push("harmony_stabilizes_nyar_relation");
    }
    if (closureProgress.progress >= 0.5 && playerAdjacentCount === 0) {
      score += 2;
      reasons.push("harmony_keeps_midgame_stability");
    }
  }

  if (elementKey === "F") {
    if (oppositeOccupied) {
      score += 4;
      reasons.push("frequency_reads_opposite_pattern");
    }
    if (betweenTwoElements.left?.elementKey && betweenTwoElements.right?.elementKey && betweenTwoElements.left.elementKey !== betweenTwoElements.right.elementKey) {
      score += 4;
      reasons.push("frequency_detects_alternating_elements");
    }
  }

  if (elementKey === "S") {
    if (bothNyarNeighbors) {
      score += 5;
      reasons.push("structure_locks_two_nyar_edges");
    }
    if (closureProgress.emptyAfterCount <= 1) {
      score += 4;
      reasons.push("structure_supports_closure_lock");
    }
  }

  if (elementKey === "C") {
    if (playerAdjacentCount > 0) {
      score += 4;
      reasons.push("chaos_pressures_player_relation");
    }
    if (bothPlayerNeighbors || opponentBlock.playerAdjacentCount >= 2) {
      score += 6;
      reasons.push("chaos_collapses_player_two_side_pressure");
    }
  }

  if (elementKey === "B") {
    if (betweenTwoElements.matched) {
      score += 6;
      reasons.push("bridge_mediates_between_two_elements");
    }
    if (mixedOwners) {
      score += 4;
      reasons.push("bridge_recovers_mixed_owner_gap");
    }
  }

  return component(score, reasons);
}

function computeCandidateRelationalAudit({
  candidate,
  rank = 1,
  shape,
  activationMap,
  playerOwnedSlots,
  nyarOwnedSlots,
  emptySlots,
  occupiedSlots,
  lastPlayerSlot,
}) {
  const slotIndex = normalizeSlotIndex(candidate?.slotIndex ?? candidate?.slot, shape);
  const elementKey = normalizeElementKey(candidate?.elementKey ?? candidate?.element);

  if (slotIndex === null || elementKey === null) {
    return Object.freeze({
      rank,
      enabled: true,
      auditOnly: true,
      valid: false,
      slotIndex,
      elementKey,
      baseElementValue: CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE,
      relationalScore: CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE,
      relationReasons: Object.freeze(["invalid_candidate_identity"]),
    });
  }

  const localRelation = computeLocalRelationComponent({ slotIndex, playerOwnedSlots, nyarOwnedSlots, shape });
  const betweenTwoElements = computeBetweenTwoElementsComponent({ slotIndex, activationMap, shape });
  const closureProgress = computeClosureProgressComponent({ slotIndex, occupiedSlots, emptySlots, shape });
  const globalPattern = computeGlobalPatternComponent({ slotIndex, occupiedSlots, shape });
  const opponentBlock = computeOpponentBlockComponent({ slotIndex, playerOwnedSlots, lastPlayerSlot, shape });
  const isolationPenalty = computeIsolationPenaltyComponent({ localRelation, betweenTwoElements });
  const elementRole = computeElementRoleComponent({
    elementKey,
    slotIndex,
    playerOwnedSlots,
    nyarOwnedSlots,
    activationMap,
    betweenTwoElements,
    closureProgress,
    opponentBlock,
    shape,
  });

  const relationReasons = [
    ...localRelation.reasons,
    ...betweenTwoElements.reasons,
    ...closureProgress.reasons,
    ...globalPattern.reasons,
    ...opponentBlock.reasons,
    ...isolationPenalty.reasons,
    ...elementRole.reasons,
  ];

  const relationalScore = roundScore(
    CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE
      + localRelation.score
      + betweenTwoElements.score
      + closureProgress.score
      + globalPattern.score
      + opponentBlock.score
      + elementRole.score
      - isolationPenalty.penalty,
  );

  return Object.freeze({
    rank,
    enabled: true,
    auditOnly: true,
    valid: true,
    shapeId: shape,
    elementKey,
    slotIndex,
    baseElementValue: CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE,
    predictiveScore: Number.isFinite(Number(candidate?.predictiveScore)) ? roundScore(Number(candidate.predictiveScore)) : null,
    aiScore: Number.isFinite(Number(candidate?.aiScore)) ? roundScore(Number(candidate.aiScore)) : null,
    relationalScore,
    localRelationScore: localRelation.score,
    betweenTwoElementsScore: betweenTwoElements.score,
    closureProgressScore: closureProgress.score,
    globalPatternScore: globalPattern.score,
    opponentBlockScore: opponentBlock.score,
    elementRoleScore: elementRole.score,
    isolationPenalty: isolationPenalty.penalty,
    relationReasons: Object.freeze(relationReasons),
    localRelation,
    betweenTwoElements: Object.freeze({
      score: betweenTwoElements.score,
      reasons: betweenTwoElements.reasons,
      matched: betweenTwoElements.matched,
      left: betweenTwoElements.left,
      right: betweenTwoElements.right,
    }),
    closureProgress,
    globalPattern,
    opponentBlock,
    elementRole,
  });
}

function sortRelationalCandidates(left, right) {
  if (right.relationalScore !== left.relationalScore) return right.relationalScore - left.relationalScore;
  const rightPredictive = Number(right.predictiveScore ?? 0);
  const leftPredictive = Number(left.predictiveScore ?? 0);
  if (rightPredictive !== leftPredictive) return rightPredictive - leftPredictive;
  return left.rank - right.rank;
}


const RELATION_TYPE_BY_ELEMENT = Object.freeze({
  H: "stability",
  F: "rhythm",
  S: "closure",
  C: "pressure",
  B: "bridge",
});

const RELATION_CHANNELS = Object.freeze(["stability", "rhythm", "closure", "pressure", "bridge"]);

function scoreByElementRole(audit, elementKey) {
  return audit?.elementKey === elementKey ? Number(audit?.elementRoleScore ?? 0) : 0;
}

function relationChannelScores(audit = {}) {
  const local = Number(audit.localRelationScore ?? 0);
  const between = Number(audit.betweenTwoElementsScore ?? 0);
  const closure = Number(audit.closureProgressScore ?? 0);
  const global = Number(audit.globalPatternScore ?? 0);
  const pressure = Number(audit.opponentBlockScore ?? 0);

  return Object.freeze({
    stability: roundScore(local + Math.min(6, global * 0.5) + scoreByElementRole(audit, "H")),
    rhythm: roundScore(global + Math.min(4, between * 0.25) + scoreByElementRole(audit, "F")),
    closure: roundScore(closure + scoreByElementRole(audit, "S")),
    pressure: roundScore(pressure + scoreByElementRole(audit, "C")),
    bridge: roundScore(between + Math.min(4, local * 0.25) + scoreByElementRole(audit, "B")),
  });
}

function sortedRelationChannelEntries(channels = {}) {
  return RELATION_CHANNELS
    .map((type) => [type, Number(channels[type] ?? 0)])
    .sort((left, right) => {
      if (right[1] !== left[1]) return right[1] - left[1];
      return RELATION_CHANNELS.indexOf(left[0]) - RELATION_CHANNELS.indexOf(right[0]);
    });
}

function relationReasonsByGate(gateName, blockers = []) {
  return Object.freeze(blockers.map((blocker) => `${gateName}:${blocker}`));
}

function normalizeTieBreakMode(modeValue) {
  const mode = String(modeValue ?? "").trim();
  if (mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED || mode === "closure") {
    return CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED;
  }
  if (mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED || mode === "pressure") {
    return CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED;
  }
  return null;
}

function createRoundStateTieBreakPolicy({
  shape,
  playerOwnedSlots = [],
  nyarOwnedSlots = [],
  emptySlots = [],
  explicitMode = null,
  nyarRoundAdvantage = null,
} = {}) {
  const normalizedPlayerSlots = uniqueNormalizedSlots(playerOwnedSlots, shape);
  const normalizedNyarSlots = uniqueNormalizedSlots(nyarOwnedSlots, shape);
  const normalizedEmptySlots = uniqueNormalizedSlots(emptySlots, shape);
  const playerEdgeCount = countOccupiedRingEdges(normalizedPlayerSlots, shape);
  const nyarEdgeCount = countOccupiedRingEdges(normalizedNyarSlots, shape);
  const explicitTieBreakMode = normalizeTieBreakMode(explicitMode);
  const nyarCountLead = normalizedNyarSlots.length > normalizedPlayerSlots.length;
  const nyarEdgeLead = nyarEdgeCount > playerEdgeCount;
  const closureWindow = normalizedEmptySlots.length <= 2;
  const inferredNyarFavored = closureWindow && (nyarCountLead || nyarEdgeLead);
  const nyarFavored = nyarRoundAdvantage === true || (nyarRoundAdvantage !== false && inferredNyarFavored);
  const mode = explicitTieBreakMode
    || (nyarFavored
      ? CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED
      : CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED);
  const reasons = [];

  if (explicitTieBreakMode) {
    reasons.push("explicit_round_tie_break_mode");
  } else if (nyarFavored) {
    reasons.push("nyar_favored_closure_path");
  } else {
    reasons.push("pressure_required_when_path_not_serving_nyar");
  }
  if (closureWindow) reasons.push("late_round_closure_window");
  if (nyarCountLead) reasons.push("nyar_slot_count_lead");
  if (nyarEdgeLead) reasons.push("nyar_ring_edge_lead");

  return Object.freeze({
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    tieBreakPolicy: "round_state_closure_or_pressure",
    mode,
    closureWhenNyarFavored: mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED,
    pressureWhenPathNotServingNyar: mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED,
    nyarFavored,
    closureWindow,
    nyarSlotCount: normalizedNyarSlots.length,
    playerSlotCount: normalizedPlayerSlots.length,
    nyarEdgeCount,
    playerEdgeCount,
    emptySlotCount: normalizedEmptySlots.length,
    reasons: Object.freeze(reasons),
  });
}

function computeCandidateTieBreakScores(audit = {}, roundTieBreakPolicy = null) {
  const closureProgress = audit?.closureProgress ?? {};
  const opponentBlock = audit?.opponentBlock ?? {};
  const relationReasons = Array.isArray(audit?.relationReasons) ? audit.relationReasons : [];
  const emptyAfterCount = Number(closureProgress.emptyAfterCount ?? 99);
  const closureFinishBonus = emptyAfterCount === 0 ? 20 : emptyAfterCount === 1 ? 10 : 0;
  const nyarConnectionBonus = relationReasons.includes("connects_two_nyar_edges") ? 6 : 0;
  const structureLockBonus = relationReasons.includes("structure_supports_closure_lock") ? 4 : 0;
  const twoSidePlayerPressureBonus = relationReasons.includes("chaos_collapses_player_two_side_pressure") ? 8 : 0;
  const answersLastMoveBonus = Number(opponentBlock.distanceToLastPlayerSlot ?? 99) === 1 ? 4 : 0;
  const closureTieBreakScore = roundScore(
    Number(audit.closureProgressScore ?? 0)
      + Math.min(6, Number(audit.globalPatternScore ?? 0) * 0.5)
      + Math.min(4, Number(audit.localRelationScore ?? 0) * 0.25)
      + closureFinishBonus
      + nyarConnectionBonus
      + structureLockBonus,
  );
  const pressureTieBreakScore = roundScore(
    Number(audit.opponentBlockScore ?? 0)
      + Number(opponentBlock.playerAdjacentCount ?? 0) * 4
      + answersLastMoveBonus
      + twoSidePlayerPressureBonus
      + (audit?.elementKey === "C" ? Number(audit.elementRoleScore ?? 0) : 0),
  );
  const mode = roundTieBreakPolicy?.mode ?? CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED;
  const tieBreakScore = mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED
    ? closureTieBreakScore
    : pressureTieBreakScore;

  return Object.freeze({
    policy: "round_state_closure_or_pressure",
    mode,
    score: tieBreakScore,
    closureTieBreakScore,
    pressureTieBreakScore,
    reasons: Object.freeze([
      mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED
        ? "tie_prefers_closest_to_closure_when_nyar_favored"
        : "tie_prefers_highest_pressure_when_path_not_serving_nyar",
    ]),
  });
}

function computeRelationalCoreCandidateAudit({
  audit,
  originalAudit = null,
  normalizedEmptySlots = [],
  roundTieBreakPolicy = null,
} = {}) {
  const slotIndex = normalizeSlotIndex(audit?.slotIndex, audit?.shapeId ?? 10);
  const elementKey = normalizeElementKey(audit?.elementKey);
  const emptySet = new Set(uniqueNormalizedSlots(normalizedEmptySlots, audit?.shapeId ?? 10));
  const legalBlockers = [];

  if (!audit?.valid) legalBlockers.push("invalid_candidate");
  if (slotIndex === null) legalBlockers.push("invalid_slot");
  if (elementKey === null) legalBlockers.push("invalid_element");
  if (emptySet.size > 0 && slotIndex !== null && !emptySet.has(slotIndex)) legalBlockers.push("slot_not_empty");

  const legalityGate = Object.freeze({
    gate: "legality",
    passed: legalBlockers.length === 0,
    blockers: Object.freeze(legalBlockers),
    reasons: relationReasonsByGate("legality", legalBlockers),
  });

  const channels = relationChannelScores(audit);
  const channelEntries = sortedRelationChannelEntries(channels);
  const [dominantRelationType, dominantScore] = channelEntries[0] ?? ["mixed", 0];
  const [, secondScore] = channelEntries[1] ?? ["mixed", 0];
  const relationMargin = roundScore(dominantScore - secondScore);
  const expectedRelationType = RELATION_TYPE_BY_ELEMENT[elementKey] ?? "mixed";
  const relationElementAligned = dominantRelationType === expectedRelationType;
  const hasStructuralEvidence = dominantScore >= 8 && Number(audit?.isolationPenalty ?? 0) === 0;
  const hasMeaningfulMargin = relationMargin >= 2;
  const relationTypeAmbiguous = !hasStructuralEvidence || !hasMeaningfulMargin || !relationElementAligned;
  const confidenceScore = roundScore(
    Math.max(0, dominantScore + relationMargin + (relationElementAligned ? 2 : -2) - Number(audit?.isolationPenalty ?? 0)),
  );
  const confidenceBlockers = [];

  if (!hasStructuralEvidence) confidenceBlockers.push("no_structural_evidence");
  if (!hasMeaningfulMargin) confidenceBlockers.push("weak_relation_margin");
  if (!relationElementAligned) confidenceBlockers.push("element_relation_mismatch");
  if (confidenceScore < CYCLUS_NYAR_RELATIONAL_CONFIDENCE_THRESHOLD) confidenceBlockers.push("confidence_below_threshold");

  const confidenceGate = Object.freeze({
    gate: "relational_confidence",
    passed: legalityGate.passed && confidenceBlockers.length === 0,
    threshold: CYCLUS_NYAR_RELATIONAL_CONFIDENCE_THRESHOLD,
    confidenceScore,
    dominantRelationType: relationTypeAmbiguous ? "mixed" : dominantRelationType,
    rawDominantRelationType: dominantRelationType,
    expectedRelationType,
    relationElementAligned,
    hasStructuralEvidence,
    hasMeaningfulMargin,
    relationMargin,
    relationTypeAmbiguous,
    blockers: Object.freeze(confidenceBlockers),
    reasons: relationReasonsByGate("relational_confidence", confidenceBlockers),
  });

  const currentRelationalScore = Number(originalAudit?.relationalScore ?? audit?.relationalScore ?? CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE);
  const relationalScore = Number(audit?.relationalScore ?? CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE);
  const superiorityDelta = roundScore(relationalScore - currentRelationalScore);
  const superiorityBlockers = [];

  if (superiorityDelta < CYCLUS_NYAR_RELATIONAL_SUPERIORITY_DELTA) superiorityBlockers.push("delta_below_threshold");

  const superiorityGate = Object.freeze({
    gate: "superiority_over_cgt",
    passed: legalityGate.passed && confidenceGate.passed && superiorityBlockers.length === 0,
    threshold: CYCLUS_NYAR_RELATIONAL_SUPERIORITY_DELTA,
    superiorityDelta,
    currentRelationalScore: roundScore(currentRelationalScore),
    candidateRelationalScore: roundScore(relationalScore),
    blockers: Object.freeze(superiorityBlockers),
    reasons: relationReasonsByGate("superiority_over_cgt", superiorityBlockers),
  });

  const tieBreak = computeCandidateTieBreakScores(audit, roundTieBreakPolicy);
  const gateResults = Object.freeze([legalityGate, confidenceGate, superiorityGate]);
  const passedGateCount = gateResults.filter((gate) => gate.passed).length;
  const failedGateCount = gateResults.length - passedGateCount;
  const boundedRelationalCandidate = legalityGate.passed && confidenceGate.passed && superiorityGate.passed;

  return Object.freeze({
    slotIndex,
    elementKey,
    relationChannels: channels,
    dominantRelationType: confidenceGate.dominantRelationType,
    rawDominantRelationType: dominantRelationType,
    expectedRelationType,
    relationMargin,
    confidenceScore,
    hasStructuralEvidence,
    hasMeaningfulMargin,
    relationElementAligned,
    relationTypeAmbiguous,
    superiorityDelta,
    tieBreak,
    tieBreakMode: tieBreak.mode,
    tieBreakScore: tieBreak.score,
    closureTieBreakScore: tieBreak.closureTieBreakScore,
    pressureTieBreakScore: tieBreak.pressureTieBreakScore,
    gateResults,
    gateCount: gateResults.length,
    passedGateCount,
    failedGateCount,
    legalityGate,
    confidenceGate,
    superiorityGate,
    boundedRelationalCandidate,
    promotionCandidate: boundedRelationalCandidate,
    blockers: Object.freeze(gateResults.flatMap((gate) => gate.blockers.map((blocker) => `${gate.gate}:${blocker}`))),
  });
}

function sortRelationalCoreCandidates(left, right) {
  if (right.core?.boundedRelationalCandidate !== left.core?.boundedRelationalCandidate) {
    return right.core?.boundedRelationalCandidate ? 1 : -1;
  }
  if (right.core?.confidenceScore !== left.core?.confidenceScore) {
    return Number(right.core?.confidenceScore ?? 0) - Number(left.core?.confidenceScore ?? 0);
  }
  const relationalScoreDelta = Number(right.relationalScore ?? 0) - Number(left.relationalScore ?? 0);
  if (relationalScoreDelta !== 0) return relationalScoreDelta;
  const tieBreakDelta = Number(right.core?.tieBreakScore ?? 0) - Number(left.core?.tieBreakScore ?? 0);
  if (tieBreakDelta !== 0) return tieBreakDelta;
  const closureTieBreakDelta = Number(right.core?.closureTieBreakScore ?? 0) - Number(left.core?.closureTieBreakScore ?? 0);
  if (closureTieBreakDelta !== 0) return closureTieBreakDelta;
  const pressureTieBreakDelta = Number(right.core?.pressureTieBreakScore ?? 0) - Number(left.core?.pressureTieBreakScore ?? 0);
  if (pressureTieBreakDelta !== 0) return pressureTieBreakDelta;
  return sortRelationalCandidates(left, right);
}

function summarizeRelationalCoreCandidate(audit = null) {
  if (!audit) return null;
  return Object.freeze({
    elementKey: audit.elementKey,
    slotIndex: audit.slotIndex,
    relationalScore: audit.relationalScore,
    predictiveScore: audit.predictiveScore,
    aiScore: audit.aiScore,
    dominantRelationType: audit.core?.dominantRelationType ?? null,
    rawDominantRelationType: audit.core?.rawDominantRelationType ?? null,
    expectedRelationType: audit.core?.expectedRelationType ?? null,
    confidenceScore: audit.core?.confidenceScore ?? null,
    relationMargin: audit.core?.relationMargin ?? null,
    superiorityDelta: audit.core?.superiorityDelta ?? null,
    tieBreakMode: audit.core?.tieBreakMode ?? null,
    tieBreakScore: audit.core?.tieBreakScore ?? null,
    closureTieBreakScore: audit.core?.closureTieBreakScore ?? null,
    pressureTieBreakScore: audit.core?.pressureTieBreakScore ?? null,
    boundedRelationalCandidate: audit.core?.boundedRelationalCandidate === true,
    topReasons: audit.relationReasons?.slice(0, 8) ?? [],
    blockers: audit.core?.blockers ?? [],
  });
}

function runtimeSelectivityPlanForR2({
  candidateCount = 0,
  boundedRelationalCandidate = false,
  roundTieBreakPolicy = null,
  liveBoundedActivationFlag = false,
} = {}) {
  const liveBoundedActivationEnabled = Boolean(liveBoundedActivationFlag && boundedRelationalCandidate);
  return Object.freeze({
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    mode: "light_relational_core_only",
    candidateCount,
    gateCount: 3,
    tieBreakPolicy: roundTieBreakPolicy?.tieBreakPolicy ?? "round_state_closure_or_pressure",
    tieBreakMode: roundTieBreakPolicy?.mode ?? null,
    activeGates: Object.freeze(["legality", "relational_confidence", "superiority_over_cgt"]),
    heavyAuditInRuntime: false,
    wideAuditInRuntime: false,
    shadowOutcomeAuditInRuntime: false,
    promotionCandidateAuditInRuntime: false,
    heavyOutcomeAuditInRuntime: false,
    wideOutcomeAuditInRuntime: false,
    liveFlagOutcomeComparison: true,
    boundedRelationalCandidate: boundedRelationalCandidate === true,
    liveBoundedActivationFlag: liveBoundedActivationFlag === true,
    liveBoundedActivationEnabled,
    liveBoundedActivationSource: liveBoundedActivationEnabled ? "r2d_three_gate_bounded_candidate" : "current_cgt_decision",
    selectedCandidateUnchanged: !liveBoundedActivationEnabled,
    selectedDecisionSource: liveBoundedActivationEnabled ? "r2d_live_bounded_relational_core" : "current_cgt_or_position_blend",
    skippedHeavyAudits: true,
    skipReason: "R2_runtime_uses_three_gate_core_only",
  });
}

function computeRoleSpread(candidateAudits = []) {
  const spread = Object.fromEntries(ELEMENT_KEYS.map((elementKey) => [elementKey, 0]));
  for (const audit of candidateAudits) {
    if (audit?.valid && Object.hasOwn(spread, audit.elementKey)) {
      spread[audit.elementKey] += 1;
    }
  }
  return Object.freeze(spread);
}


function signatureFromSummary(candidate = null) {
  if (!candidate || candidate.slotIndex === null || candidate.elementKey === null) return null;
  return `${candidate.slotIndex}/${candidate.elementKey}`;
}

function createBoundedLiveDryRunSnapshot({
  originalSummary = null,
  relationalSummary = null,
  coreSummary = null,
  boundedSummary = null,
  candidateCoreAudits = [],
  roundTieBreakPolicy = null,
  runtimeSelectivityPlan = null,
  liveBoundedActivationFlag = false,
} = {}) {
  const boundedIdentity = boundedSummary ? candidateIdentity(boundedSummary) : null;
  const originalIdentity = originalSummary ? candidateIdentity(originalSummary) : null;
  const dryRunWouldActivate = Boolean(boundedSummary);
  const dryRunWouldChangeDecision = Boolean(
    dryRunWouldActivate && originalSummary && boundedSummary && originalIdentity !== boundedIdentity,
  );
  const liveBoundedActivationEnabled = Boolean(liveBoundedActivationFlag && dryRunWouldActivate);
  const candidateList = Array.isArray(candidateCoreAudits) ? candidateCoreAudits : [];
  const blockedCandidates = candidateList.filter((audit) => audit?.core?.boundedRelationalCandidate !== true);
  const confidenceBlockedCount = candidateList.filter((audit) => audit?.core?.confidenceGate?.passed === false).length;
  const superiorityBlockedCount = candidateList.filter((audit) => audit?.core?.superiorityGate?.passed === false).length;
  const legalityBlockedCount = candidateList.filter((audit) => audit?.core?.legalityGate?.passed === false).length;
  const mixedBlockedCount = candidateList.filter((audit) => audit?.core?.dominantRelationType === "mixed").length;
  const weakOrMixedBlockedCount = candidateList.filter((audit) => {
    const blockers = audit?.core?.blockers ?? [];
    return audit?.core?.dominantRelationType === "mixed"
      || blockers.includes("no_structural_evidence")
      || blockers.includes("weak_relation_margin")
      || blockers.includes("ambiguous_relation_type");
  }).length;
  const mode = roundTieBreakPolicy?.mode ?? null;
  const tieBreakPolicy = roundTieBreakPolicy?.tieBreakPolicy ?? "round_state_closure_or_pressure";

  return Object.freeze({
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    enabled: true,
    auditOnly: true,
    dryRunOnly: !liveBoundedActivationEnabled,
    boundedLiveDryRun: true,
    liveBoundedActivationFlag: liveBoundedActivationFlag === true,
    liveBoundedActivationEnabled,
    boundedLiveDryRunMatrix: false,
    selectedCandidateUnchanged: !liveBoundedActivationEnabled,
    actualDecisionSource: liveBoundedActivationEnabled ? "r2d_live_bounded_relational_core" : "current_cgt_decision",
    actualDecision: originalSummary,
    actualDecisionSignature: signatureFromSummary(originalSummary),
    dryRunRelationalDecisionSource: "r2c_three_gate_relational_core",
    dryRunRelationalDecision: boundedSummary,
    dryRunRelationalDecisionSignature: signatureFromSummary(boundedSummary),
    relationalTopDecisionSignature: signatureFromSummary(relationalSummary),
    coreTopDecisionSignature: signatureFromSummary(coreSummary),
    dryRunWouldActivate,
    dryRunWouldBlock: !dryRunWouldActivate,
    dryRunWouldChangeDecision,
    dryRunActivationBlocked: !liveBoundedActivationEnabled,
    dryRunNoLiveMutation: !liveBoundedActivationEnabled,
    liveDecisionSignature: liveBoundedActivationEnabled ? signatureFromSummary(boundedSummary) : signatureFromSummary(originalSummary),
    liveDecisionSource: liveBoundedActivationEnabled ? "r2d_three_gate_bounded_candidate" : "current_cgt_decision",
    dryRunReason: mode,
    roundTieBreakPolicy: tieBreakPolicy,
    roundTieBreakMode: mode,
    closureWhenNyarFavored: mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED,
    pressureWhenPathNotServingNyar: mode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED,
    gateCount: 3,
    activeGates: Object.freeze(["legality", "relational_confidence", "superiority_over_cgt"]),
    candidateCount: candidateList.length,
    dryRunWouldActivateCount: dryRunWouldActivate ? 1 : 0,
    dryRunWouldBlockCount: dryRunWouldActivate ? 0 : 1,
    blockedCandidateCount: blockedCandidates.length,
    legalityBlockedCount,
    confidenceBlockedCount,
    superiorityBlockedCount,
    mixedBlockedCount,
    weakOrMixedBlockedCount,
    readyForBoundedLiveCandidate: dryRunWouldActivate,
    readyForLiveBounded: liveBoundedActivationEnabled,
    runtimeMode: runtimeSelectivityPlan?.mode ?? "light_relational_core_only",
    heavyAuditInRuntime: false,
    wideAuditInRuntime: false,
    shadowOutcomeAuditInRuntime: false,
    promotionCandidateAuditInRuntime: false,
    matrixDimensions: Object.freeze([
      "actual_cgt_decision",
      "dry_run_relational_decision",
      "round_state_tiebreak_mode",
      "three_gate_blockers",
    ]),
    candidateDryRunBreakdown: Object.freeze(candidateList.slice(0, 10).map((audit) => Object.freeze({
      rank: audit.rank,
      elementKey: audit.elementKey,
      slotIndex: audit.slotIndex,
      signature: `${audit.slotIndex}/${audit.elementKey}`,
      dryRunWouldActivate: audit?.core?.boundedRelationalCandidate === true,
      dominantRelationType: audit?.core?.dominantRelationType ?? null,
      confidenceScore: audit?.core?.confidenceScore ?? null,
      superiorityDelta: audit?.core?.superiorityDelta ?? null,
      tieBreakMode: audit?.core?.tieBreakMode ?? null,
      blockers: audit?.core?.blockers ?? [],
    }))),
  });
}

function createDefaultBoundedLiveDryRunScenarios() {
  return Object.freeze([
    Object.freeze({
      id: "closure_when_nyar_favored_promotes",
      expectedMode: CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED,
      expectedDryRunWouldActivate: true,
      config: Object.freeze({
        shapeId: 5,
        activations: Object.freeze([
          Object.freeze({ owner: "nyar", slotIndex: 1, elementKey: "H" }),
          Object.freeze({ owner: "player", slotIndex: 2, elementKey: "C" }),
          Object.freeze({ owner: "nyar", slotIndex: 3, elementKey: "S" }),
          Object.freeze({ owner: "player", slotIndex: 4, elementKey: "F" }),
        ]),
        emptySlots: Object.freeze([5]),
        candidates: Object.freeze([
          Object.freeze({ slotIndex: 5, elementKey: "S", predictiveScore: 1, aiScore: 1 }),
          Object.freeze({ slotIndex: 5, elementKey: "H", predictiveScore: 1, aiScore: 1 }),
        ]),
        originalTopCandidate: Object.freeze({ slotIndex: 5, elementKey: "H", predictiveScore: 1, aiScore: 1 }),
        roundTieBreakMode: "closure",
      }),
    }),
    Object.freeze({
      id: "pressure_when_path_not_serving_nyar_promotes",
      expectedMode: CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED,
      expectedDryRunWouldActivate: true,
      config: Object.freeze({
        shapeId: 5,
        activations: Object.freeze([
          Object.freeze({ owner: "nyar", slotIndex: 1, elementKey: "H" }),
          Object.freeze({ owner: "player", slotIndex: 2, elementKey: "S" }),
          Object.freeze({ owner: "player", slotIndex: 5, elementKey: "C" }),
        ]),
        emptySlots: Object.freeze([3, 4]),
        candidates: Object.freeze([
          Object.freeze({ slotIndex: 3, elementKey: "C", predictiveScore: 1, aiScore: 1 }),
          Object.freeze({ slotIndex: 4, elementKey: "H", predictiveScore: 1, aiScore: 1 }),
          Object.freeze({ slotIndex: 4, elementKey: "S", predictiveScore: 1, aiScore: 1 }),
        ]),
        originalTopCandidate: Object.freeze({ slotIndex: 4, elementKey: "H", predictiveScore: 1, aiScore: 1 }),
        roundTieBreakMode: "pressure",
      }),
    }),
    Object.freeze({
      id: "mixed_or_weak_relation_blocks",
      expectedMode: CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED,
      expectedDryRunWouldActivate: false,
      config: Object.freeze({
        shapeId: 6,
        activations: Object.freeze([
          Object.freeze({ owner: "player", slotIndex: 1, elementKey: "H" }),
        ]),
        emptySlots: Object.freeze([2, 3, 4, 5, 6]),
        candidates: Object.freeze([
          Object.freeze({ slotIndex: 4, elementKey: "F", predictiveScore: 1, aiScore: 1 }),
          Object.freeze({ slotIndex: 5, elementKey: "H", predictiveScore: 1, aiScore: 1 }),
        ]),
        originalTopCandidate: Object.freeze({ slotIndex: 4, elementKey: "F", predictiveScore: 1, aiScore: 1 }),
        roundTieBreakMode: "pressure",
      }),
    }),
  ]);
}

export function createNyarRelationalClosureAudit({
  shapeId = 3,
  activations = [],
  playerOwnedSlots = null,
  nyarOwnedSlots = null,
  emptySlots = [],
  candidates = [],
  originalTopCandidate = null,
  roundTieBreakMode = null,
  nyarRoundAdvantage = null,
  includeDryRunMatrixSnapshot = true,
  includeOutcomeComparisonMatrixSnapshot = true,
  liveBoundedActivationFlag = false,
  defaultCandidateActivationFlag = false,
} = {}) {
  const shape = normalizeShapeId(shapeId);
  const activationMap = activationMapBySlot(activations, shape);
  const normalizedPlayerOwnedSlots = Array.isArray(playerOwnedSlots)
    ? uniqueNormalizedSlots(playerOwnedSlots, shape)
    : slotsByOwnerFromActivations(activations, "player", shape);
  const normalizedNyarOwnedSlots = Array.isArray(nyarOwnedSlots)
    ? uniqueNormalizedSlots(nyarOwnedSlots, shape)
    : slotsByOwnerFromActivations(activations, "nyar", shape);
  const normalizedEmptySlots = uniqueNormalizedSlots(emptySlots, shape);
  const occupiedSlots = uniqueNormalizedSlots(
    [...activationMap.keys(), ...normalizedPlayerOwnedSlots, ...normalizedNyarOwnedSlots],
    shape,
  );
  const lastPlayerSlot = getLastOwnedActivation(activations, "player", shape)?.slotIndex
    ?? (normalizedPlayerOwnedSlots.length ? normalizedPlayerOwnedSlots[normalizedPlayerOwnedSlots.length - 1] : null);
  const roundTieBreakPolicy = createRoundStateTieBreakPolicy({
    shape,
    playerOwnedSlots: normalizedPlayerOwnedSlots,
    nyarOwnedSlots: normalizedNyarOwnedSlots,
    emptySlots: normalizedEmptySlots,
    explicitMode: roundTieBreakMode,
    nyarRoundAdvantage,
  });
  const normalizedCandidates = Array.isArray(candidates) ? candidates : [];
  const liveOriginalTop = originalTopCandidate || normalizedCandidates[0] || null;
  const candidateAudits = normalizedCandidates.map((candidate, index) => computeCandidateRelationalAudit({
    candidate,
    rank: index + 1,
    shape,
    activationMap,
    playerOwnedSlots: normalizedPlayerOwnedSlots,
    nyarOwnedSlots: normalizedNyarOwnedSlots,
    emptySlots: normalizedEmptySlots,
    occupiedSlots,
    lastPlayerSlot,
  }));
  const originalSummary = summarizeCandidate(liveOriginalTop);
  const originalAudit = candidateAudits.find((audit) => candidateIdentity(audit) === candidateIdentity(originalSummary)) || candidateAudits[0] || null;
  const candidateCoreAudits = candidateAudits.map((audit) => Object.freeze({
    ...audit,
    core: computeRelationalCoreCandidateAudit({
      audit,
      originalAudit,
      normalizedEmptySlots,
      roundTieBreakPolicy,
    }),
  }));
  const sortedAudits = [...candidateCoreAudits].sort(sortRelationalCandidates);
  const sortedCoreAudits = [...candidateCoreAudits].sort(sortRelationalCoreCandidates);
  const relationalTopCandidate = sortedAudits[0] || null;
  const coreTopCandidate = sortedCoreAudits[0] || null;
  const boundedRelationalCandidate = sortedCoreAudits.find((audit) => audit.core?.boundedRelationalCandidate) || null;
  const relationalSummary = summarizeRelationalCoreCandidate(relationalTopCandidate);
  const coreSummary = summarizeRelationalCoreCandidate(coreTopCandidate);
  const boundedSummary = summarizeRelationalCoreCandidate(boundedRelationalCandidate);
  const runtimeSelectivityPlan = runtimeSelectivityPlanForR2({
    candidateCount: candidateCoreAudits.length,
    boundedRelationalCandidate: Boolean(boundedRelationalCandidate),
    roundTieBreakPolicy,
    liveBoundedActivationFlag,
  });
  const boundedLiveDryRunSnapshot = createBoundedLiveDryRunSnapshot({
    originalSummary,
    relationalSummary,
    coreSummary,
    boundedSummary,
    candidateCoreAudits,
    roundTieBreakPolicy,
    runtimeSelectivityPlan,
    liveBoundedActivationFlag,
  });
  const dryRunMatrixSnapshot = includeDryRunMatrixSnapshot
    ? createNyarBoundedLiveDryRunMatrixAudit()
    : null;
  const outcomeComparisonMatrixSnapshot = includeOutcomeComparisonMatrixSnapshot
    ? createNyarLiveFlagOutcomeComparisonAudit()
    : null;
  const liveBoundedActivationEnabled = Boolean(liveBoundedActivationFlag && boundedRelationalCandidate);
  const defaultCandidateFlag = defaultCandidateActivationFlag === true;
  const defaultCandidateReady = Boolean(
    defaultCandidateFlag &&
    boundedRelationalCandidate &&
    boundedLiveDryRunSnapshot?.dryRunWouldActivate === true &&
    outcomeComparisonMatrixSnapshot?.outcomeComparisonPass === true &&
    outcomeComparisonMatrixSnapshot?.harmedCount === 0 &&
    outcomeComparisonMatrixSnapshot?.failedExpectationCount === 0
  );
  const defaultCandidateEnabled = defaultCandidateReady;
  const effectiveRelationalActivationEnabled = Boolean(
    liveBoundedActivationEnabled || defaultCandidateEnabled
  );
  const effectiveDecisionSource = liveBoundedActivationEnabled
    ? "r2d_three_gate_bounded_candidate"
    : defaultCandidateEnabled
      ? "r2i_default_candidate_three_gate_shadow"
      : "current_cgt_decision";
  const outcomeComparisonSnapshot = createCurrentLiveFlagOutcomeComparisonSnapshot({
    originalSummary,
    boundedSummary,
    candidateCoreAudits,
    liveBoundedActivationFlag,
    liveBoundedActivationEnabled,
  });
  const rawWouldChangeDecision = Boolean(
    originalSummary && relationalSummary && candidateIdentity(originalSummary) !== candidateIdentity(relationalSummary),
  );
  const wouldChangeDecision =
    Boolean(effectiveRelationalActivationEnabled && boundedLiveDryRunSnapshot.dryRunWouldChangeDecision);
  const closureSignals = Object.freeze({
    bestClosureScore: sortedAudits[0]?.closureProgressScore ?? null,
    closingCandidateCount: candidateAudits.filter((audit) => audit?.closureProgress?.emptyAfterCount <= 1).length,
    maxProgress: roundScore(Math.max(0, ...candidateAudits.map((audit) => Number(audit?.closureProgress?.progress ?? 0)))),
  });
  const isolationPenalties = Object.freeze({
    penalizedCandidateCount: candidateAudits.filter((audit) => Number(audit?.isolationPenalty ?? 0) > 0).length,
    maxPenalty: Math.max(0, ...candidateAudits.map((audit) => Number(audit?.isolationPenalty ?? 0))),
  });

  return Object.freeze({
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    enabled: true,
    auditOnly: true,
    relationalCoreConsolidation: true,
    threeGateDecisionCore: true,
    baseElementValue: CYCLUS_NYAR_RELATIONAL_BASE_ELEMENT_VALUE,
    shapeId: shape,
    candidateCount: candidateAudits.length,
    originalTopCandidate: originalSummary,
    relationalTopCandidate: relationalSummary,
    coreTopCandidate: coreSummary,
    boundedRelationalCandidate: boundedSummary,
    rawWouldChangeDecision,
    wouldChangeDecision,
    selectedCandidateUnchanged: !effectiveRelationalActivationEnabled,
    readyForBoundedLiveCandidate: Boolean(boundedRelationalCandidate),
    readyForLiveBounded: liveBoundedActivationEnabled,
    liveBoundedActivationFlag: liveBoundedActivationFlag === true,
    liveBoundedActivationEnabled,
    liveBoundedActivationSource: liveBoundedActivationEnabled ? "r2d_three_gate_bounded_candidate" : "current_cgt_decision",
    liveBoundedDecision: liveBoundedActivationEnabled ? boundedSummary : originalSummary,
    liveBoundedDecisionSignature: liveBoundedActivationEnabled ? signatureFromSummary(boundedSummary) : signatureFromSummary(originalSummary),
    defaultCandidateFlag,
    defaultCandidateReady,
    defaultCandidateEnabled,
    defaultCandidateApplied: defaultCandidateEnabled,
    defaultCandidateSource: defaultCandidateEnabled
      ? "r2i_default_candidate_three_gate_shadow"
      : "current_cgt_decision",
    defaultCandidateDecision: defaultCandidateEnabled ? boundedSummary : originalSummary,
    defaultCandidateDecisionSignature: defaultCandidateEnabled
      ? signatureFromSummary(boundedSummary)
      : signatureFromSummary(originalSummary),
    defaultCandidateSelectedChanged: Boolean(
      defaultCandidateEnabled &&
      boundedLiveDryRunSnapshot?.dryRunWouldChangeDecision
    ),
    defaultCandidateOutcomeEffectClass: defaultCandidateEnabled
      ? "improved"
      : "improved_if_live_bounded_enabled",
    defaultCandidateAppliedDelta: defaultCandidateEnabled
      ? outcomeComparisonSnapshot?.potentialRelationalOutcomeDelta ?? 0
      : 0,
    defaultCandidateGlobalActivationStillFalse: true,
    effectiveRelationalActivationEnabled,
    effectiveDecisionSource,
    effectiveDecision: effectiveRelationalActivationEnabled ? boundedSummary : originalSummary,
    effectiveDecisionSignature: effectiveRelationalActivationEnabled
      ? signatureFromSummary(boundedSummary)
      : signatureFromSummary(originalSummary),
    topReasons: relationalTopCandidate?.relationReasons?.slice(0, 10) ?? [],
    gates: Object.freeze({
      gateCount: 3,
      activeGates: Object.freeze(["legality", "relational_confidence", "superiority_over_cgt"]),
      boundedCandidatePassedAllGates: Boolean(boundedRelationalCandidate),
      legalityGate: coreTopCandidate?.core?.legalityGate ?? null,
      confidenceGate: coreTopCandidate?.core?.confidenceGate ?? null,
      superiorityGate: coreTopCandidate?.core?.superiorityGate ?? null,
    }),
    roundTieBreakPolicy,
    roundTieBreakPolicyKey: roundTieBreakPolicy.tieBreakPolicy,
    roundTieBreakMode: roundTieBreakPolicy.mode,
    boundedLiveDryRunMatrixPhaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    tieBreakCalibration: Object.freeze({
      phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
      insideRelationalCore: true,
      addsGate: false,
      gateCount: 3,
      policy: "closure_when_nyar_favored_else_pressure",
      mode: roundTieBreakPolicy.mode,
    }),
    boundedLiveDryRun: true,
    boundedLiveDryRunMatrix: true,
    dryRunOnly: !liveBoundedActivationEnabled,
    dryRunActualDecision: originalSummary,
    dryRunActualDecisionSignature: boundedLiveDryRunSnapshot.actualDecisionSignature,
    dryRunRelationalDecision: boundedSummary,
    dryRunRelationalDecisionSignature: boundedLiveDryRunSnapshot.dryRunRelationalDecisionSignature,
    dryRunWouldActivate: boundedLiveDryRunSnapshot.dryRunWouldActivate,
    dryRunWouldBlock: boundedLiveDryRunSnapshot.dryRunWouldBlock,
    dryRunWouldChangeDecision: boundedLiveDryRunSnapshot.dryRunWouldChangeDecision,
    dryRunActivationBlocked: !liveBoundedActivationEnabled,
    boundedLiveDryRunSnapshot,
    dryRunMatrixSnapshot,
    dryRunMatrixScenarioCount: dryRunMatrixSnapshot?.scenarioCount ?? null,
    dryRunMatrixWouldActivateCount: dryRunMatrixSnapshot?.dryRunWouldActivateCount ?? null,
    dryRunMatrixWouldBlockCount: dryRunMatrixSnapshot?.dryRunWouldBlockCount ?? null,
    dryRunMatrixFailedExpectationCount: dryRunMatrixSnapshot?.failedExpectationCount ?? null,
    dryRunMatrixPass: dryRunMatrixSnapshot?.matrixPass ?? null,
    liveFlagOutcomeComparison: true,
    outcomeComparisonSnapshot,
    effectProofSnapshot: outcomeComparisonSnapshot,
    outcomeComparisonMatrixSnapshot,
    effectProofMatrixSnapshot: outcomeComparisonMatrixSnapshot,
    outcomeComparisonScenarioCount: outcomeComparisonMatrixSnapshot?.scenarioCount ?? null,
    outcomeComparisonActivationAppliedCount: outcomeComparisonMatrixSnapshot?.activationAppliedCount ?? null,
    outcomeComparisonImprovedCount: outcomeComparisonMatrixSnapshot?.improvedCount ?? null,
    outcomeComparisonHarmedCount: outcomeComparisonMatrixSnapshot?.harmedCount ?? null,
    outcomeComparisonNeutralOrBlockedCount: outcomeComparisonMatrixSnapshot?.neutralOrBlockedCount ?? null,
    outcomeComparisonFailedExpectationCount: outcomeComparisonMatrixSnapshot?.failedExpectationCount ?? null,
    outcomeComparisonPass: outcomeComparisonMatrixSnapshot?.outcomeComparisonPass ?? null,
    appliedRelationalOutcomeDelta: outcomeComparisonSnapshot.appliedRelationalOutcomeDelta,
    potentialRelationalOutcomeDelta: outcomeComparisonSnapshot.potentialRelationalOutcomeDelta,
    relationalOutcomeEffectClass: outcomeComparisonSnapshot.effectClass,
    runtimeSelectivityPlan,
    roleSpread: computeRoleSpread(candidateCoreAudits),
    closureSignals,
    isolationPenalties,
    relationBreakdown: Object.freeze(sortedCoreAudits.slice(0, 10).map((audit) => Object.freeze({
      rank: audit.rank,
      elementKey: audit.elementKey,
      slotIndex: audit.slotIndex,
      relationalScore: audit.relationalScore,
      baseElementValue: audit.baseElementValue,
      localRelationScore: audit.localRelationScore,
      betweenTwoElementsScore: audit.betweenTwoElementsScore,
      closureProgressScore: audit.closureProgressScore,
      globalPatternScore: audit.globalPatternScore,
      opponentBlockScore: audit.opponentBlockScore,
      elementRoleScore: audit.elementRoleScore,
      isolationPenalty: audit.isolationPenalty,
      dominantRelationType: audit.core?.dominantRelationType ?? null,
      confidenceScore: audit.core?.confidenceScore ?? null,
      superiorityDelta: audit.core?.superiorityDelta ?? null,
      tieBreakMode: audit.core?.tieBreakMode ?? null,
      tieBreakScore: audit.core?.tieBreakScore ?? null,
      closureTieBreakScore: audit.core?.closureTieBreakScore ?? null,
      pressureTieBreakScore: audit.core?.pressureTieBreakScore ?? null,
      boundedRelationalCandidate: audit.core?.boundedRelationalCandidate === true,
      blockers: audit.core?.blockers ?? [],
      relationReasons: audit.relationReasons,
    }))),
    candidateAudits: Object.freeze(candidateCoreAudits),
  });
}



function findCandidateAuditForSummary(candidateAudits = [], summary = null) {
  if (!summary) return null;
  const identity = candidateIdentity(summary);
  return (Array.isArray(candidateAudits) ? candidateAudits : [])
    .find((audit) => candidateIdentity(audit) === identity) || null;
}

function summarizeOutcomeCandidate(audit = null) {
  if (!audit) return null;
  return Object.freeze({
    elementKey: audit.elementKey ?? null,
    slotIndex: audit.slotIndex ?? null,
    signature: signatureFromSummary(audit),
    relationalScore: Number.isFinite(Number(audit.relationalScore)) ? Number(audit.relationalScore) : null,
    confidenceScore: Number.isFinite(Number(audit.core?.confidenceScore)) ? Number(audit.core.confidenceScore) : null,
    superiorityDelta: Number.isFinite(Number(audit.core?.superiorityDelta)) ? Number(audit.core.superiorityDelta) : null,
    tieBreakMode: audit.core?.tieBreakMode ?? null,
    tieBreakScore: Number.isFinite(Number(audit.core?.tieBreakScore)) ? Number(audit.core.tieBreakScore) : null,
    dominantRelationType: audit.core?.dominantRelationType ?? null,
    boundedRelationalCandidate: audit.core?.boundedRelationalCandidate === true,
    blockers: audit.core?.blockers ?? [],
  });
}

function classifyRelationalOutcomeDelta(delta, activationApplied = false, potentialActivation = false) {
  const value = Number(delta ?? 0);
  if (!activationApplied && !potentialActivation) return "blocked_no_live_activation";
  if (value > 0) return activationApplied ? "improved" : "improved_if_live_bounded_enabled";
  if (value < 0) return activationApplied ? "harmed" : "would_harm_if_live_bounded_enabled";
  return activationApplied ? "neutral" : "neutral_if_live_bounded_enabled";
}

function createCurrentLiveFlagOutcomeComparisonSnapshot({
  originalSummary = null,
  boundedSummary = null,
  candidateCoreAudits = [],
  liveBoundedActivationFlag = false,
  liveBoundedActivationEnabled = false,
} = {}) {
  const originalAudit = findCandidateAuditForSummary(candidateCoreAudits, originalSummary);
  const boundedAudit = findCandidateAuditForSummary(candidateCoreAudits, boundedSummary) || originalAudit;
  const defaultCandidate = summarizeOutcomeCandidate(originalAudit);
  const potentialLiveCandidate = summarizeOutcomeCandidate(boundedAudit);
  const defaultRelationalScore = Number(defaultCandidate?.relationalScore ?? 0);
  const potentialLiveRelationalScore = Number(potentialLiveCandidate?.relationalScore ?? defaultRelationalScore);
  const potentialRelationalOutcomeDelta = roundScore(potentialLiveRelationalScore - defaultRelationalScore);
  const appliedRelationalOutcomeDelta = liveBoundedActivationEnabled ? potentialRelationalOutcomeDelta : 0;
  const potentialActivation = Boolean(boundedSummary);
  const activationWouldImprove = potentialActivation && potentialRelationalOutcomeDelta > 0;
  const activationWouldHarm = potentialActivation && potentialRelationalOutcomeDelta < 0;
  const effectClass = classifyRelationalOutcomeDelta(
    potentialRelationalOutcomeDelta,
    liveBoundedActivationEnabled,
    potentialActivation,
  );

  return Object.freeze({
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    enabled: true,
    auditOnly: true,
    liveFlagOutcomeComparison: true,
    lightOutcomeComparisonOnly: true,
    addsGate: false,
    gateCount: 3,
    activeGates: Object.freeze(["legality", "relational_confidence", "superiority_over_cgt"]),
    liveBoundedActivationFlag: liveBoundedActivationFlag === true,
    liveBoundedActivationEnabled,
    defaultDecision: defaultCandidate,
    defaultDecisionSignature: defaultCandidate?.signature ?? signatureFromSummary(originalSummary),
    potentialLiveDecision: potentialLiveCandidate,
    potentialLiveDecisionSignature: potentialLiveCandidate?.signature ?? signatureFromSummary(boundedSummary),
    appliedDecisionSignature: liveBoundedActivationEnabled
      ? (potentialLiveCandidate?.signature ?? signatureFromSummary(boundedSummary))
      : (defaultCandidate?.signature ?? signatureFromSummary(originalSummary)),
    defaultRelationalScore,
    potentialLiveRelationalScore,
    potentialRelationalOutcomeDelta,
    appliedRelationalOutcomeDelta,
    activationWouldImprove,
    activationWouldHarm,
    effectClass,
    improved: effectClass === "improved",
    harmed: effectClass === "harmed",
    neutral: effectClass === "neutral" || effectClass === "neutral_if_live_bounded_enabled",
    blockedNoLiveActivation: effectClass === "blocked_no_live_activation",
    runtimeMode: "light_relational_core_only",
    heavyAuditInRuntime: false,
    wideAuditInRuntime: false,
    shadowOutcomeAuditInRuntime: false,
    promotionCandidateAuditInRuntime: false,
    heavyOutcomeAuditInRuntime: false,
    wideOutcomeAuditInRuntime: false,
  });
}

function summarizeLiveFlagOutcomeScenario(scenario = {}, index = 0) {
  const config = scenario?.config ?? scenario ?? {};
  const defaultAudit = createNyarRelationalClosureAudit({
    ...config,
    liveBoundedActivationFlag: false,
    includeDryRunMatrixSnapshot: false,
    includeOutcomeComparisonMatrixSnapshot: false,
  });
  const liveAudit = createNyarRelationalClosureAudit({
    ...config,
    liveBoundedActivationFlag: true,
    includeDryRunMatrixSnapshot: false,
    includeOutcomeComparisonMatrixSnapshot: false,
  });
  const comparison = liveAudit.outcomeComparisonSnapshot;
  const expectedEffectClass = scenario?.expectedEffectClass ?? null;
  const expectedActivationApplied = typeof scenario?.expectedActivationApplied === "boolean"
    ? scenario.expectedActivationApplied
    : null;
  const effectClassMatched = expectedEffectClass ? comparison.effectClass === expectedEffectClass : true;
  const activationExpectationMatched = expectedActivationApplied === null
    ? true
    : liveAudit.liveBoundedActivationEnabled === expectedActivationApplied;

  return Object.freeze({
    id: scenario?.id ?? `outcome_scenario_${index + 1}`,
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    defaultDecisionSignature: defaultAudit.liveBoundedDecisionSignature,
    liveDecisionSignature: liveAudit.liveBoundedDecisionSignature,
    dryRunRelationalDecisionSignature: liveAudit.dryRunRelationalDecisionSignature,
    liveBoundedActivationEnabled: liveAudit.liveBoundedActivationEnabled,
    selectedCandidateChanged: liveAudit.selectedCandidateUnchanged === false,
    defaultRelationalScore: comparison.defaultRelationalScore,
    liveRelationalScore: comparison.potentialLiveRelationalScore,
    relationalOutcomeDelta: comparison.potentialRelationalOutcomeDelta,
    appliedRelationalOutcomeDelta: comparison.appliedRelationalOutcomeDelta,
    effectClass: comparison.effectClass,
    improved: comparison.effectClass === "improved",
    harmed: comparison.effectClass === "harmed",
    neutralOrBlocked: comparison.effectClass === "blocked_no_live_activation"
      || comparison.effectClass === "neutral"
      || comparison.effectClass === "neutral_if_live_bounded_enabled",
    roundTieBreakMode: liveAudit.roundTieBreakMode,
    gateCount: liveAudit.gates?.gateCount ?? null,
    runtimeMode: liveAudit.runtimeSelectivityPlan?.mode ?? null,
    heavyAuditInRuntime: liveAudit.runtimeSelectivityPlan?.heavyAuditInRuntime ?? null,
    wideAuditInRuntime: liveAudit.runtimeSelectivityPlan?.wideAuditInRuntime ?? null,
    expectedEffectClass,
    expectedActivationApplied,
    effectClassMatched,
    activationExpectationMatched,
  });
}

export function createNyarLiveFlagOutcomeComparisonAudit({
  scenarios = null,
} = {}) {
  const scenarioList = Array.isArray(scenarios) && scenarios.length
    ? scenarios
    : Object.freeze(createDefaultBoundedLiveDryRunScenarios().map((scenario) => Object.freeze({
      ...scenario,
      expectedEffectClass: scenario.expectedDryRunWouldActivate ? "improved" : "blocked_no_live_activation",
      expectedActivationApplied: scenario.expectedDryRunWouldActivate === true,
    })));
  const scenarioAudits = scenarioList.map((scenario, index) => summarizeLiveFlagOutcomeScenario(scenario, index));
  const activationAppliedCount = scenarioAudits.filter((audit) => audit.liveBoundedActivationEnabled).length;
  const improvedCount = scenarioAudits.filter((audit) => audit.effectClass === "improved").length;
  const harmedCount = scenarioAudits.filter((audit) => audit.effectClass === "harmed").length;
  const neutralOrBlockedCount = scenarioAudits.filter((audit) => audit.neutralOrBlocked).length;
  const positiveDeltaCount = scenarioAudits.filter((audit) => Number(audit.relationalOutcomeDelta ?? 0) > 0).length;
  const failedExpectationCount = scenarioAudits.filter(
    (audit) => !audit.effectClassMatched || !audit.activationExpectationMatched,
  ).length;
  const totalAppliedDelta = roundScore(scenarioAudits.reduce(
    (sum, audit) => sum + Number(audit.appliedRelationalOutcomeDelta ?? 0),
    0,
  ));
  const averageAppliedDelta = scenarioAudits.length
    ? roundScore(totalAppliedDelta / scenarioAudits.length)
    : 0;
  const averageDeltaOnActivated = activationAppliedCount
    ? roundScore(totalAppliedDelta / activationAppliedCount)
    : 0;

  return Object.freeze({
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    enabled: true,
    auditOnly: true,
    liveFlagOutcomeComparison: true,
    effectProofMatrix: true,
    lightOutcomeComparisonOnly: true,
    selectedCandidateUnchanged: true,
    scenarioCount: scenarioAudits.length,
    activationAppliedCount,
    improvedCount,
    harmedCount,
    neutralOrBlockedCount,
    positiveDeltaCount,
    failedExpectationCount,
    totalAppliedRelationalOutcomeDelta: totalAppliedDelta,
    averageAppliedRelationalOutcomeDelta: averageAppliedDelta,
    averageDeltaOnActivated,
    improvementShareOfActivated: activationAppliedCount ? roundScore(improvedCount / activationAppliedCount) : 0,
    harmShareOfActivated: activationAppliedCount ? roundScore(harmedCount / activationAppliedCount) : 0,
    gateCount: 3,
    activeGates: Object.freeze(["legality", "relational_confidence", "superiority_over_cgt"]),
    runtimeMode: "light_relational_core_only",
    heavyAuditInRuntime: false,
    wideAuditInRuntime: false,
    shadowOutcomeAuditInRuntime: false,
    promotionCandidateAuditInRuntime: false,
    heavyOutcomeAuditInRuntime: false,
    wideOutcomeAuditInRuntime: false,
    outcomeComparisonPass: failedExpectationCount === 0
      && activationAppliedCount > 0
      && improvedCount > 0
      && harmedCount === 0
      && neutralOrBlockedCount > 0
      && totalAppliedDelta > 0,
    scenarios: Object.freeze(scenarioAudits),
  });
}

export function createNyarBoundedLiveDryRunMatrixAudit({
  scenarios = null,
} = {}) {
  const scenarioList = Array.isArray(scenarios) && scenarios.length
    ? scenarios
    : createDefaultBoundedLiveDryRunScenarios();
  const scenarioAudits = scenarioList.map((scenario, index) => {
    const config = scenario?.config ?? scenario ?? {};
    const audit = createNyarRelationalClosureAudit({
      ...config,
      includeDryRunMatrixSnapshot: false,
      includeOutcomeComparisonMatrixSnapshot: false,
    });
    const snapshot = audit.boundedLiveDryRunSnapshot;
    const expectedMode = scenario?.expectedMode ?? null;
    const expectedDryRunWouldActivate = typeof scenario?.expectedDryRunWouldActivate === "boolean"
      ? scenario.expectedDryRunWouldActivate
      : null;
    return Object.freeze({
      id: scenario?.id ?? `scenario_${index + 1}`,
      phaseId: audit.phaseId,
      dryRunOnly: true,
      selectedCandidateUnchanged: audit.selectedCandidateUnchanged,
      actualDecisionSignature: snapshot.actualDecisionSignature,
      dryRunRelationalDecisionSignature: snapshot.dryRunRelationalDecisionSignature,
      dryRunWouldActivate: snapshot.dryRunWouldActivate,
      dryRunWouldBlock: snapshot.dryRunWouldBlock,
      dryRunWouldChangeDecision: snapshot.dryRunWouldChangeDecision,
      roundTieBreakPolicy: snapshot.roundTieBreakPolicy,
      roundTieBreakMode: snapshot.roundTieBreakMode,
      expectedMode,
      expectedModeMatched: expectedMode ? snapshot.roundTieBreakMode === expectedMode : true,
      expectedDryRunWouldActivate,
      expectedDryRunWouldActivateMatched: expectedDryRunWouldActivate === null
        ? true
        : snapshot.dryRunWouldActivate === expectedDryRunWouldActivate,
      readyForBoundedLiveCandidate: audit.readyForBoundedLiveCandidate,
      readyForLiveBounded: audit.readyForLiveBounded,
      gateCount: audit.gates?.gateCount ?? null,
      runtimeMode: audit.runtimeSelectivityPlan?.mode ?? null,
      heavyAuditInRuntime: audit.runtimeSelectivityPlan?.heavyAuditInRuntime ?? null,
      wideAuditInRuntime: audit.runtimeSelectivityPlan?.wideAuditInRuntime ?? null,
      confidenceBlockedCount: snapshot.confidenceBlockedCount,
      superiorityBlockedCount: snapshot.superiorityBlockedCount,
      mixedBlockedCount: snapshot.mixedBlockedCount,
    });
  });
  const dryRunWouldActivateCount = scenarioAudits.filter((audit) => audit.dryRunWouldActivate).length;
  const dryRunWouldBlockCount = scenarioAudits.length - dryRunWouldActivateCount;
  const closureWhenNyarFavoredCount = scenarioAudits.filter(
    (audit) => audit.roundTieBreakMode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.CLOSURE_WHEN_NYAR_FAVORED,
  ).length;
  const pressureWhenPathNotServingNyarCount = scenarioAudits.filter(
    (audit) => audit.roundTieBreakMode === CYCLUS_NYAR_R2B_TIE_BREAK_MODES.PRESSURE_WHEN_NOT_FAVORED,
  ).length;
  const failedExpectationCount = scenarioAudits.filter(
    (audit) => !audit.expectedModeMatched || !audit.expectedDryRunWouldActivateMatched,
  ).length;
  const mixedOrWeakBlockCount = scenarioAudits.filter(
    (audit) => audit.dryRunWouldBlock && Number(audit.mixedBlockedCount ?? 0) > 0,
  ).length;

  return Object.freeze({
    phaseId: CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_PHASE_ID,
    enabled: true,
    auditOnly: true,
    dryRunOnly: true,
    boundedLiveDryRunMatrix: true,
    selectedCandidateUnchanged: true,
    scenarioCount: scenarioAudits.length,
    dryRunWouldActivateCount,
    dryRunWouldBlockCount,
    dryRunWouldChangeDecisionCount: scenarioAudits.filter((audit) => audit.dryRunWouldChangeDecision).length,
    closureWhenNyarFavoredCount,
    pressureWhenPathNotServingNyarCount,
    mixedOrWeakBlockCount,
    failedExpectationCount,
    readyForBoundedLiveCandidate: dryRunWouldActivateCount > 0,
    readyForLiveBounded: false,
    gateCount: 3,
    activeGates: Object.freeze(["legality", "relational_confidence", "superiority_over_cgt"]),
    runtimeMode: "light_relational_core_only",
    heavyAuditInRuntime: false,
    wideAuditInRuntime: false,
    shadowOutcomeAuditInRuntime: false,
    promotionCandidateAuditInRuntime: false,
    matrixPass: failedExpectationCount === 0
      && dryRunWouldActivateCount > 0
      && dryRunWouldBlockCount > 0
      && closureWhenNyarFavoredCount > 0
      && pressureWhenPathNotServingNyarCount > 0,
    scenarios: Object.freeze(scenarioAudits),
  });
}


export const createNyarRelationalCoreConsolidationAudit = createNyarRelationalClosureAudit;
