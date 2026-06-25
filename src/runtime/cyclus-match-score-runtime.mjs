export const CYCLUS_MATCH_SCORE_RUNTIME_PHASE_ID =
  "CB_06_F_05A_PERSISTENT_MATCH_SCORE_RUNTIME";

export const DEFAULT_MATCH_SCORE = 50;
export const DEFAULT_ROUND_SWING = 8;
export const MIN_MATCH_SCORE = 0;
export const MAX_MATCH_SCORE = 100;

export function clampMatchScore(value) {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return DEFAULT_MATCH_SCORE;
  }

  return Math.max(
    MIN_MATCH_SCORE,
    Math.min(MAX_MATCH_SCORE, Math.round(numeric)),
  );
}

export function normalizeRoundNumber(value = 1) {
  const round = Number.parseInt(String(value), 10);

  if (!Number.isInteger(round) || round < 1) {
    return 1;
  }

  return round;
}

export function normalizeRoundSwing(value = DEFAULT_ROUND_SWING) {
  const swing = Number.parseInt(String(value), 10);

  if (!Number.isInteger(swing) || swing < 1) {
    return DEFAULT_ROUND_SWING;
  }

  return Math.max(1, Math.min(50, swing));
}

export function normalizeMatchCompetitor(value) {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace("’", "'");

  if (["player", "guest", "human"].includes(normalized)) {
    return "player";
  }

  if (["nyar", "n'yar", "system", "ai"].includes(normalized)) {
    return "nyar";
  }

  throw new Error(`Unsupported match competitor: ${value}`);
}

export function getOppositeMatchCompetitor(value) {
  const competitor = normalizeMatchCompetitor(value);

  return competitor === "player" ? "nyar" : "player";
}

export function parseBooleanFlag(value) {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();

  return ["1", "true", "yes", "on"].includes(normalized);
}

function readParam(parameters, names) {
  if (!parameters) {
    return undefined;
  }

  const candidateNames = Array.isArray(names) ? names : [names];

  for (const name of candidateNames) {
    if (typeof parameters.get === "function") {
      const value = parameters.get(name);

      if (value !== null && value !== undefined) {
        return value;
      }
    }

    if (typeof parameters === "object" && Object.hasOwn(parameters, name)) {
      return parameters[name];
    }
  }

  return undefined;
}

export function createNewMatchScore({
  playerMatchScore = DEFAULT_MATCH_SCORE,
  nyarMatchScore = DEFAULT_MATCH_SCORE,
  round = 1,
  appliedRoundResultIds = [],
} = {}) {
  return Object.freeze({
    phaseId: CYCLUS_MATCH_SCORE_RUNTIME_PHASE_ID,
    playerMatchScore: clampMatchScore(playerMatchScore),
    nyarMatchScore: clampMatchScore(nyarMatchScore),
    round: normalizeRoundNumber(round),
    roundSwingApplied: false,
    lastUpdateApplied: false,
    lastRoundSwing: 0,
    lastWinner: null,
    lastLoser: null,
    lastRoundResultId: null,
    appliedRoundResultIds: Object.freeze([...appliedRoundResultIds]),
  });
}

function normalizeCarriedMatchScores({ playerValue, nyarValue } = {}) {
  const player = clampMatchScore(playerValue ?? DEFAULT_MATCH_SCORE);
  const nyar = clampMatchScore(nyarValue ?? DEFAULT_MATCH_SCORE);

  // CB-06-SCORE-01 guard: 000/000 is not a valid persistent match state.
  // It can appear when shell/results pages are opened without round-result params
  // or when stale layer-score params leak into match-score handoff URLs.
  if (player <= MIN_MATCH_SCORE && nyar <= MIN_MATCH_SCORE) {
    return Object.freeze({
      playerMatchScore: DEFAULT_MATCH_SCORE,
      nyarMatchScore: DEFAULT_MATCH_SCORE,
      zeroZeroRecovered: true,
    });
  }

  return Object.freeze({
    playerMatchScore: player,
    nyarMatchScore: nyar,
    zeroZeroRecovered: false,
  });
}

export function createMatchScoreFromParams(parameters = {}) {
  const fromResultsHub = parseBooleanFlag(
    readParam(parameters, ["fromResultsHub", "from_results_hub", "fromResultsOverlay"]),
  );

  if (!fromResultsHub) {
    return createNewMatchScore({
      round: readParam(parameters, "round") ?? 1,
    });
  }

  const carried = normalizeCarriedMatchScores({
    playerValue:
      readParam(parameters, ["playerMatchScore", "player_match_score", "playerScore", "score"]) ??
      DEFAULT_MATCH_SCORE,
    nyarValue:
      readParam(parameters, ["nyarMatchScore", "nyar_match_score", "nyarScore"]) ??
      DEFAULT_MATCH_SCORE,
  });

  return createNewMatchScore({
    playerMatchScore: carried.playerMatchScore,
    nyarMatchScore: carried.nyarMatchScore,
    round: readParam(parameters, "round") ?? 1,
  });
}

export function assertMatchScoreState(matchScore) {
  if (!matchScore || typeof matchScore !== "object") {
    throw new TypeError("Match score state must be an object.");
  }

  for (const fieldName of ["playerMatchScore", "nyarMatchScore", "round"]) {
    if (!Number.isFinite(Number(matchScore[fieldName]))) {
      throw new TypeError(`${fieldName} must be a finite number.`);
    }
  }

  for (const forbiddenField of ["playerScore", "systemScore", "layerScore"]) {
    if (forbiddenField in matchScore) {
      throw new Error(
        `Match score state must not expose layer field: ${forbiddenField}`,
      );
    }
  }

  return true;
}

export function createFrozenRoundResult({
  resultId = null,
  round = 1,
  winner,
  loser = null,
  roundSwing = DEFAULT_ROUND_SWING,
  resultFrozen = true,
} = {}) {
  if (resultFrozen !== true) {
    throw new Error("Match score update requires a frozen round result.");
  }

  const normalizedWinner = normalizeMatchCompetitor(winner);
  const normalizedLoser = loser
    ? normalizeMatchCompetitor(loser)
    : getOppositeMatchCompetitor(normalizedWinner);

  if (normalizedWinner === normalizedLoser) {
    throw new Error("Winner and loser must be different competitors.");
  }

  const normalizedRound = normalizeRoundNumber(round);
  const normalizedSwing = normalizeRoundSwing(roundSwing);

  return Object.freeze({
    resultId:
      resultId ??
      `round_${normalizedRound}_${normalizedWinner}_${normalizedSwing}`,
    round: normalizedRound,
    winner: normalizedWinner,
    loser: normalizedLoser,
    roundSwing: normalizedSwing,
    resultFrozen: true,
  });
}

export function applyRoundSwingOnce(matchScore, frozenRoundResult) {
  assertMatchScoreState(matchScore);

  const result = createFrozenRoundResult(frozenRoundResult);
  const appliedRoundResultIds = Array.isArray(matchScore.appliedRoundResultIds)
    ? [...matchScore.appliedRoundResultIds]
    : [];

  if (appliedRoundResultIds.includes(result.resultId)) {
    return Object.freeze({
      ...matchScore,
      roundSwingApplied: false,
      lastUpdateApplied: false,
      lastRoundResultId: result.resultId,
      appliedRoundResultIds: Object.freeze(appliedRoundResultIds),
    });
  }

  let playerMatchScore = clampMatchScore(matchScore.playerMatchScore);
  let nyarMatchScore = clampMatchScore(matchScore.nyarMatchScore);

  if (result.winner === "player") {
    playerMatchScore = clampMatchScore(playerMatchScore + result.roundSwing);
    nyarMatchScore = clampMatchScore(nyarMatchScore - result.roundSwing);
  } else {
    nyarMatchScore = clampMatchScore(nyarMatchScore + result.roundSwing);
    playerMatchScore = clampMatchScore(playerMatchScore - result.roundSwing);
  }

  return Object.freeze({
    phaseId: CYCLUS_MATCH_SCORE_RUNTIME_PHASE_ID,
    playerMatchScore,
    nyarMatchScore,
    round: result.round,
    roundSwingApplied: true,
    lastUpdateApplied: true,
    lastRoundSwing: result.roundSwing,
    lastWinner: result.winner,
    lastLoser: result.loser,
    lastRoundResultId: result.resultId,
    appliedRoundResultIds: Object.freeze([
      ...appliedRoundResultIds,
      result.resultId,
    ]),
  });
}

export function serializeMatchScoreForHandoff(matchScore) {
  assertMatchScoreState(matchScore);

  return Object.freeze({
    fromResultsHub: "1",
    playerMatchScore: String(clampMatchScore(matchScore.playerMatchScore)),
    nyarMatchScore: String(clampMatchScore(matchScore.nyarMatchScore)),
    round: String(normalizeRoundNumber(matchScore.round)),
  });
}
