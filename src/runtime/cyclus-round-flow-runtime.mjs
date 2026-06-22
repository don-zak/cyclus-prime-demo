import {
  normalizeAdapterElementKey,
  evaluateRuntimeLayer,
  previewRuntimePlacement,
  evaluateRuntimeAiCandidates,
} from "./cyclus-github-law-adapter.mjs";

import {
  createSlotOccupancyRuntime,
} from "./cyclus-slot-occupancy-runtime.mjs";

import {
  DEFAULT_ROUND_SWING,
  createNewMatchScore,
  createFrozenRoundResult,
  applyRoundSwingOnce,
} from "./cyclus-match-score-runtime.mjs";

export const CYCLUS_ROUND_FLOW_RUNTIME_PHASE_ID =
  "CB_06_F_06A_ROUND_FLOW_RUNTIME";

export const ROUND_FLOW_STATES = Object.freeze({
  WAITING_FOR_TARGET: "waiting_for_target",
  WAITING_FOR_ELEMENT: "waiting_for_element",
  PLAYER_COMMITTED: "player_committed",
  NYAR_PENDING: "nyar_pending",
  NYAR_COMMITTED: "nyar_committed",
  EXCHANGE_RESOLVED: "exchange_resolved",
  TERMINAL: "terminal",
  RESULTS_FROZEN: "results_frozen",
});

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function freezeJson(value) {
  return Object.freeze(cloneJson(value));
}

function makeActivation({
  slotIndex,
  owner,
  elementKey,
  charge = 0.85,
  activationId,
}) {
  return Object.freeze({
    slotIndex,
    owner,
    elementKey,
    charge,
    activationId,
  });
}

function normalizeRoundFlowShape(shapeValue = 3) {
  const shape = Number.parseInt(String(shapeValue), 10);

  if (!Number.isInteger(shape) || shape < 3 || shape > 10) {
    throw new Error(`Unsupported round-flow shape: ${shapeValue}`);
  }

  return shape;
}

function normalizeRoundFlowRound(roundValue = 1) {
  const round = Number.parseInt(String(roundValue), 10);

  if (!Number.isInteger(round) || round < 1) {
    return 1;
  }

  return round;
}

function mapLayerWinnerToMatchWinner(layerScore, fallbackWinner = "player") {
  if (layerScore?.winner === "player") {
    return "player";
  }

  if (layerScore?.winner === "system") {
    return "nyar";
  }

  if (Number(layerScore?.margin) > 0) {
    return "player";
  }

  if (Number(layerScore?.margin) < 0) {
    return "nyar";
  }

  return fallbackWinner;
}

export function createRoundFlowRuntime({
  shape = 3,
  level = 1,
  round = 1,
  matchScore = null,
  initialActivations = [],
  aiDifficulty = 0.6,
} = {}) {
  const normalizedShape = normalizeRoundFlowShape(shape);
  const normalizedRound = normalizeRoundFlowRound(round);

  let state = ROUND_FLOW_STATES.WAITING_FOR_TARGET;
  let selectedTargetSlot = null;
  let selectedElementKey = null;
  let playerMoveCounter = 0;
  let currentPlayerMoveId = null;
  let lastNyarReplyForMoveId = null;
  let terminalReason = null;
  let frozenResult = null;

  let activeMatchScore =
    matchScore ??
    createNewMatchScore({
      round: normalizedRound,
    });

  const activations = initialActivations.map((activation, index) =>
    makeActivation({
      slotIndex: activation.slotIndex ?? activation.slot ?? activation.index,
      owner: activation.owner,
      elementKey: normalizeAdapterElementKey(
        activation.elementKey ?? activation.element ?? activation.name,
      ),
      charge: activation.charge ?? 0.85,
      activationId:
        activation.activationId ??
        `initial_${normalizedRound}_${index + 1}`,
    }),
  );

  const history = [];

  const occupancy = createSlotOccupancyRuntime({
    shape: normalizedShape,
    activations,
  });

  function computeLayerState() {
    return evaluateRuntimeLayer({
      shape: normalizedShape,
      level,
      activations,
    });
  }

  let currentLayerState = computeLayerState();

  function record(event) {
    history.push(Object.freeze({
      index: history.length + 1,
      state,
      ...event,
    }));
  }

  function assertState(expectedState, actionName) {
    if (state !== expectedState) {
      throw new Error(
        `${actionName} requires ${expectedState}, current state is ${state}`,
      );
    }
  }

  function getPublicViewState() {
    return Object.freeze({
      phaseId: CYCLUS_ROUND_FLOW_RUNTIME_PHASE_ID,
      state,
      shape: normalizedShape,
      round: normalizedRound,
      selectedTargetSlot,
      selectedElementKey,
      currentPlayerMoveId,
      lastNyarReplyForMoveId,
      terminalReason,
      matchScore: freezeJson(activeMatchScore),
      layerScore: freezeJson(currentLayerState.layerScore),
      occupancy: occupancy.getPublicOccupancySnapshot(),
      activations: activations.map((activation) => freezeJson(activation)),
      frozenResult: frozenResult ? freezeJson(frozenResult) : null,
      history: history.map((entry) => freezeJson(entry)),
    });
  }

  function selectTarget(slotIndex) {
    assertState(ROUND_FLOW_STATES.WAITING_FOR_TARGET, "selectTarget");

    if (occupancy.isSlotOccupied(slotIndex)) {
      throw new Error(`Cannot select occupied slot: ${slotIndex}`);
    }

    selectedTargetSlot = slotIndex;
    selectedElementKey = null;
    state = ROUND_FLOW_STATES.WAITING_FOR_ELEMENT;

    record({
      type: "select_target",
      slotIndex,
    });

    return getPublicViewState();
  }

  function selectElement(elementValue) {
    assertState(ROUND_FLOW_STATES.WAITING_FOR_ELEMENT, "selectElement");

    selectedElementKey = normalizeAdapterElementKey(elementValue);

    record({
      type: "select_element",
      elementKey: selectedElementKey,
    });

    return getPublicViewState();
  }

  function commitPlayerMove() {
    assertState(ROUND_FLOW_STATES.WAITING_FOR_ELEMENT, "commitPlayerMove");

    if (!selectedTargetSlot) {
      throw new Error("Cannot commit player move without target slot.");
    }

    if (!selectedElementKey) {
      throw new Error("Cannot commit player move without element.");
    }

    const preview = previewRuntimePlacement({
      shape: normalizedShape,
      level,
      activations,
      slotIndex: selectedTargetSlot,
      elementKey: selectedElementKey,
      owner: "player",
    });

    playerMoveCounter += 1;
    currentPlayerMoveId = `player_move_${normalizedRound}_${playerMoveCounter}`;

    const reservedSlot = occupancy.reservePlayerSlot(
      selectedTargetSlot,
      selectedElementKey,
      {
        activationId: currentPlayerMoveId,
      },
    );

    activations.push(makeActivation({
      slotIndex: reservedSlot.slotIndex,
      owner: "player",
      elementKey: reservedSlot.elementKey,
      charge: 0.85,
      activationId: reservedSlot.activationId,
    }));

    currentLayerState = computeLayerState();
    selectedTargetSlot = null;
    selectedElementKey = null;
    state = ROUND_FLOW_STATES.PLAYER_COMMITTED;

    record({
      type: "commit_player_move",
      playerMoveId: currentPlayerMoveId,
      slotIndex: reservedSlot.slotIndex,
      elementKey: reservedSlot.elementKey,
      previewDeltaPlayer: preview.preview.deltaPlayer,
      matchScoreUnchanged: true,
    });

    return getPublicViewState();
  }

  function openNyarReply() {
    assertState(ROUND_FLOW_STATES.PLAYER_COMMITTED, "openNyarReply");

    if (!occupancy.hasAvailableSlot()) {
      terminalReason = "no_valid_continuation_after_player_move";
      state = ROUND_FLOW_STATES.TERMINAL;

      record({
        type: "terminal_without_nyar_reply",
        reason: terminalReason,
      });

      return getPublicViewState();
    }

    state = ROUND_FLOW_STATES.NYAR_PENDING;

    record({
      type: "open_nyar_reply",
      playerMoveId: currentPlayerMoveId,
    });

    return getPublicViewState();
  }

  function commitNyarMove() {
    assertState(ROUND_FLOW_STATES.NYAR_PENDING, "commitNyarMove");

    if (lastNyarReplyForMoveId === currentPlayerMoveId) {
      throw new Error(`n'yar already replied for move: ${currentPlayerMoveId}`);
    }

    const legalSlots = occupancy.getNyarLegalSlots({
      avoidPlayerSlots: true,
    });

    if (legalSlots.length === 0) {
      terminalReason = "no_valid_nyar_reply";
      state = ROUND_FLOW_STATES.TERMINAL;

      record({
        type: "terminal_no_valid_nyar_reply",
        playerMoveId: currentPlayerMoveId,
      });

      return getPublicViewState();
    }

    const candidates = evaluateRuntimeAiCandidates({
      shape: normalizedShape,
      level,
      activations,
      candidateSlots: legalSlots,
      difficulty: aiDifficulty,
    });

    if (candidates.length === 0) {
      terminalReason = "no_ai_candidate";
      state = ROUND_FLOW_STATES.TERMINAL;

      record({
        type: "terminal_no_ai_candidate",
        playerMoveId: currentPlayerMoveId,
      });

      return getPublicViewState();
    }

    const bestCandidate = candidates[0];
    const nyarActivationId = `nyar_reply_${currentPlayerMoveId}`;

    const reservedSlot = occupancy.reserveNyarSlot(
      bestCandidate.slotIndex,
      bestCandidate.elementKey,
      {
        activationId: nyarActivationId,
      },
    );

    activations.push(makeActivation({
      slotIndex: reservedSlot.slotIndex,
      owner: "nyar",
      elementKey: reservedSlot.elementKey,
      charge: 0.75,
      activationId: reservedSlot.activationId,
    }));

    currentLayerState = computeLayerState();
    lastNyarReplyForMoveId = currentPlayerMoveId;
    state = ROUND_FLOW_STATES.NYAR_COMMITTED;

    record({
      type: "commit_nyar_move",
      playerMoveId: currentPlayerMoveId,
      slotIndex: reservedSlot.slotIndex,
      elementKey: reservedSlot.elementKey,
      aiScore: bestCandidate.aiScore,
    });

    return getPublicViewState();
  }

  function resolveExchange() {
    assertState(ROUND_FLOW_STATES.NYAR_COMMITTED, "resolveExchange");

    currentLayerState = computeLayerState();

    if (!occupancy.hasAvailableSlot()) {
      terminalReason = "no_valid_continuation_after_exchange";
      state = ROUND_FLOW_STATES.TERMINAL;

      record({
        type: "terminal_after_exchange",
        reason: terminalReason,
      });

      return getPublicViewState();
    }

    state = ROUND_FLOW_STATES.EXCHANGE_RESOLVED;

    record({
      type: "exchange_resolved",
      availableSlots: occupancy.getAvailableSlots(),
    });

    return getPublicViewState();
  }

  function continueAfterExchange() {
    assertState(
      ROUND_FLOW_STATES.EXCHANGE_RESOLVED,
      "continueAfterExchange",
    );

    state = ROUND_FLOW_STATES.WAITING_FOR_TARGET;
    currentPlayerMoveId = null;

    record({
      type: "continue_after_exchange",
    });

    return getPublicViewState();
  }

  function forceTerminal(reason = "forced_terminal") {
    if (
      state === ROUND_FLOW_STATES.RESULTS_FROZEN ||
      state === ROUND_FLOW_STATES.TERMINAL
    ) {
      return getPublicViewState();
    }

    terminalReason = reason;
    state = ROUND_FLOW_STATES.TERMINAL;

    record({
      type: "force_terminal",
      reason,
    });

    return getPublicViewState();
  }

  function freezeResult({
    resultId = null,
    winner = null,
    roundSwing = DEFAULT_ROUND_SWING,
  } = {}) {
    if (state === ROUND_FLOW_STATES.RESULTS_FROZEN) {
      return getPublicViewState();
    }

    assertState(ROUND_FLOW_STATES.TERMINAL, "freezeResult");

    const normalizedWinner =
      winner ??
      mapLayerWinnerToMatchWinner(currentLayerState.layerScore, "player");

    const roundResult = createFrozenRoundResult({
      resultId:
        resultId ??
        `round_${normalizedRound}_${normalizedWinner}_${terminalReason ?? "terminal"}`,
      round: normalizedRound,
      winner: normalizedWinner,
      roundSwing,
      resultFrozen: true,
    });

    activeMatchScore = applyRoundSwingOnce(activeMatchScore, roundResult);

    frozenResult = Object.freeze({
      ...roundResult,
      terminalReason,
      layerScore: freezeJson(currentLayerState.layerScore),
      matchScore: freezeJson(activeMatchScore),
    });

    state = ROUND_FLOW_STATES.RESULTS_FROZEN;

    record({
      type: "freeze_result",
      winner: roundResult.winner,
      loser: roundResult.loser,
      roundSwing: roundResult.roundSwing,
      matchScoreApplied: activeMatchScore.lastUpdateApplied === true,
    });

    return getPublicViewState();
  }

  return Object.freeze({
    phaseId: CYCLUS_ROUND_FLOW_RUNTIME_PHASE_ID,
    selectTarget,
    selectElement,
    commitPlayerMove,
    openNyarReply,
    commitNyarMove,
    resolveExchange,
    continueAfterExchange,
    forceTerminal,
    freezeResult,
    getPublicViewState,
  });
}
