import { rankCgtNyarCandidates } from "./cyclus-cgt-nyar-fate-evaluator.mjs";
import {
  ELEMENT_DEFS,
  evaluateLayerScores,
  previewPlacement,
  evaluateAIMove,
} from "../domain/github-law/engine.mjs";

import {
  assertLayerScoreResult,
} from "../domain/github-law/github-law-contract.mjs";

export const CYCLUS_GITHUB_LAW_ADAPTER_PHASE_ID =
  "CB_06_F_03A_GITHUB_LAW_ADAPTER";

export const GITHUB_VERTEX_KEYS_BY_SHAPE = Object.freeze({
  3: Object.freeze(["H", "Z", "C"]),
  4: Object.freeze(["H", "Z", "C", "T"]),
  5: Object.freeze(["H", "Z", "C", "T", "P"]),
  6: Object.freeze(["H", "Z", "C", "T", "P", "X"]),
  7: Object.freeze(["H", "Z", "C", "T", "P", "X", "R"]),
  8: Object.freeze(["H", "Z", "C", "T", "P", "X", "R", "N"]),
  9: Object.freeze(["H", "Z", "C", "T", "P", "X", "R", "N", "Q"]),
  10: Object.freeze(["H", "Z", "C", "T", "P", "X", "R", "N", "Q", "O"]),
});

const ELEMENT_KEY_BY_NAME = new Map(
  ELEMENT_DEFS.map((element) => [element.name.toLowerCase(), element.key]),
);

const SUPPORTED_ELEMENT_KEYS = new Set(ELEMENT_DEFS.map((element) => element.key));

function clamp01(value) {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return 0;
  }

  return Math.max(0, Math.min(1, numeric));
}

export function normalizeAdapterShape(shapeValue = 3) {
  const shape = Number.parseInt(String(shapeValue), 10);

  if (!Object.hasOwn(GITHUB_VERTEX_KEYS_BY_SHAPE, shape)) {
    throw new Error(`Unsupported adapter shape: ${shapeValue}`);
  }

  return shape;
}

export function getGithubVerticesForShape(shapeValue = 3) {
  return GITHUB_VERTEX_KEYS_BY_SHAPE[normalizeAdapterShape(shapeValue)];
}

export function normalizeAdapterSlotIndex(shapeValue, slotIndexValue) {
  const shape = normalizeAdapterShape(shapeValue);
  const slotIndex = Number.parseInt(String(slotIndexValue), 10);

  if (!Number.isInteger(slotIndex) || slotIndex < 1 || slotIndex > shape) {
    throw new Error(`Unsupported adapter slot index: ${slotIndexValue}`);
  }

  return slotIndex;
}

export function mapSlotToVertex(shapeValue, slotIndexValue) {
  const vertices = getGithubVerticesForShape(shapeValue);
  const slotIndex = normalizeAdapterSlotIndex(shapeValue, slotIndexValue);

  return vertices[slotIndex - 1];
}

export function normalizeAdapterElementKey(elementValue) {
  if (elementValue && typeof elementValue === "object") {
    return normalizeAdapterElementKey(elementValue.key ?? elementValue.name);
  }

  const raw = String(elementValue ?? "").trim();

  if (!raw) {
    throw new Error("CYCLUS element is required for GitHub law adapter.");
  }

  const upper = raw.toUpperCase();

  if (SUPPORTED_ELEMENT_KEYS.has(upper)) {
    return upper;
  }

  const byName = ELEMENT_KEY_BY_NAME.get(raw.toLowerCase());

  if (byName) {
    return byName;
  }

  throw new Error(`Unsupported adapter element: ${elementValue}`);
}

export function normalizeAdapterOwner(ownerValue) {
  const normalized = String(ownerValue ?? "none")
    .trim()
    .toLowerCase()
    .replace("’", "'");

  if (["player", "guest", "human"].includes(normalized)) {
    return "player";
  }

  if (["nyar", "n'yar", "system", "ai"].includes(normalized)) {
    return "system";
  }

  if (["none", "empty", "neutral", ""].includes(normalized)) {
    return "none";
  }

  throw new Error(`Unsupported adapter owner: ${ownerValue}`);
}

export function createEmptyGithubLayer({ shape = 3, level = 1 } = {}) {
  const normalizedShape = normalizeAdapterShape(shape);
  const vertexKeys = getGithubVerticesForShape(normalizedShape);

  const vertices = {};

  for (const vertexKey of vertexKeys) {
    vertices[vertexKey] = {
      owner: "none",
      element: null,
      charge: 0,
    };
  }

  return {
    level: Number.parseInt(String(level), 10) || 1,
    vertexCount: normalizedShape,
    vertexKeys: [...vertexKeys],
    vertices,
  };
}

export function applyActivationToGithubLayer(layer, activation = {}) {
  if (!layer || typeof layer !== "object") {
    throw new TypeError("GitHub layer is required.");
  }

  const shape = layer.vertexCount;
  const slotIndex = normalizeAdapterSlotIndex(
    shape,
    activation.slotIndex ?? activation.slot ?? activation.index,
  );

  const vertexKey = mapSlotToVertex(shape, slotIndex);
  const current = layer.vertices?.[vertexKey];

  if (!current) {
    throw new Error(`Layer missing vertex: ${vertexKey}`);
  }

  if (current.owner !== "none" || current.element !== null) {
    throw new Error(`GitHub layer vertex already occupied: ${vertexKey}`);
  }

  layer.vertices[vertexKey] = {
    owner: normalizeAdapterOwner(activation.owner),
    element: normalizeAdapterElementKey(
      activation.elementKey ?? activation.element ?? activation.name,
    ),
    charge: clamp01(activation.charge ?? 0.85),
  };

  return layer;
}

export function createGithubLayerFromActivations({
  shape = 3,
  level = 1,
  activations = [],
} = {}) {
  const layer = createEmptyGithubLayer({ shape, level });

  for (const activation of activations) {
    applyActivationToGithubLayer(layer, activation);
  }

  return layer;
}

export function evaluateRuntimeLayer({
  shape = 3,
  level = 1,
  activations = [],
} = {}) {
  const layer = createGithubLayerFromActivations({
    shape,
    level,
    activations,
  });

  const layerScore = evaluateLayerScores(layer);
  assertLayerScoreResult(layerScore);

  return Object.freeze({
    adapterPhaseId: CYCLUS_GITHUB_LAW_ADAPTER_PHASE_ID,
    layer,
    layerScore,
  });
}

export function previewRuntimePlacement({
  shape = 3,
  level = 1,
  activations = [],
  slotIndex,
  element,
  elementKey,
  owner = "player",
} = {}) {
  const layer = createGithubLayerFromActivations({
    shape,
    level,
    activations,
  });

  const vertexKey = mapSlotToVertex(shape, slotIndex);
  const normalizedElement = normalizeAdapterElementKey(elementKey ?? element);
  const normalizedOwner = normalizeAdapterOwner(owner);

  const beforeSnapshot = JSON.stringify(layer);

  const preview = previewPlacement(
    layer,
    vertexKey,
    normalizedElement,
    normalizedOwner,
  );

  if (JSON.stringify(layer) !== beforeSnapshot) {
    throw new Error("previewRuntimePlacement mutated the input layer.");
  }

  assertLayerScoreResult(preview.before);
  assertLayerScoreResult(preview.after);

  return Object.freeze({
    adapterPhaseId: CYCLUS_GITHUB_LAW_ADAPTER_PHASE_ID,
    vertexKey,
    elementKey: normalizedElement,
    owner: normalizedOwner,
    preview,
  });
}

export function getOwnedGithubVertices(layer, owner) {
  const normalizedOwner = normalizeAdapterOwner(owner);

  return Object.entries(layer.vertices)
    .filter(([, vertex]) => vertex.owner === normalizedOwner)
    .map(([vertexKey]) => vertexKey);
}

export function getEmptyGithubVertices(layer) {
  return Object.entries(layer.vertices)
    .filter(([, vertex]) => vertex.owner === "none" && vertex.element === null)
    .map(([vertexKey]) => vertexKey);
}

export function evaluateRuntimeAiCandidates({
  shape = 3,
  level = 1,
  activations = [],
  candidateSlots = null,
  elementCandidates = ["H", "F", "S", "C", "B"],
  difficulty = 0.6,
} = {}) {
  const layer = createGithubLayerFromActivations({
    shape,
    level,
    activations,
  });

  const systemOwned = getOwnedGithubVertices(layer, "system");
  const playerOwned = getOwnedGithubVertices(layer, "player");

  const candidateVertexKeys = Array.isArray(candidateSlots)
    ? candidateSlots.map((slotIndex) => mapSlotToVertex(shape, slotIndex))
    : getEmptyGithubVertices(layer);

  const candidates = [];

  for (const vertexKey of candidateVertexKeys) {
    const vertex = layer.vertices[vertexKey];

    if (!vertex || vertex.owner !== "none" || vertex.element !== null) {
      continue;
    }

    for (const elementCandidate of elementCandidates) {
      const normalizedElement = normalizeAdapterElementKey(elementCandidate);
      const aiScore = evaluateAIMove(
        layer,
        vertexKey,
        normalizedElement,
        systemOwned,
        playerOwned,
        difficulty,
      );

      candidates.push(Object.freeze({
        vertexKey,
        slotIndex: getGithubVerticesForShape(shape).indexOf(vertexKey) + 1,
        elementKey: normalizedElement,
        owner: "system",
        aiScore,
      }));
    }
  }

  return Object.freeze(
    candidates.sort((left, right) => right.aiScore - left.aiScore),
  );
}

function countCgtNyarOwnedFromActivations(activations = [], ownerName) {
  if (!Array.isArray(activations)) return 0;

  return activations.filter((activation) => {
    const owner = String(activation.owner ?? "").toLowerCase();
    if (ownerName === "system") {
      return owner === "system" || owner === "nyar";
    }
    return owner === ownerName;
  }).length;
}

function getRecentPlayerElementsFromAdapterOptions(options = {}) {
  if (Array.isArray(options.recentPlayerElements)) {
    return options.recentPlayerElements;
  }

  if (!Array.isArray(options.activations)) {
    return [];
  }

  return options.activations
    .filter((activation) => String(activation.owner ?? "").toLowerCase() === "player")
    .map((activation) => activation.elementKey ?? activation.element ?? activation.key)
    .filter(Boolean);
}

function getCgtNyarContextFromAdapterOptions(options = {}) {
  const candidateSlots = Array.isArray(options.candidateSlots)
    ? options.candidateSlots
    : [];

  return {
    playerOwnedCount: Number.isFinite(options.playerOwnedCount)
      ? options.playerOwnedCount
      : countCgtNyarOwnedFromActivations(options.activations, "player"),

    systemOwnedCount: Number.isFinite(options.systemOwnedCount)
      ? options.systemOwnedCount
      : countCgtNyarOwnedFromActivations(options.activations, "system"),

    availableSlotsAfterMove: Number.isFinite(options.availableSlotsAfterMove)
      ? options.availableSlotsAfterMove
      : Math.max(0, candidateSlots.length - 1),

    recentPlayerElements: getRecentPlayerElementsFromAdapterOptions(options)
  };
}

function normalizeRuntimeAiCandidateResult(result) {
  if (Array.isArray(result)) {
    return {
      arrayResult: true,
      candidates: result
    };
  }

  if (result && Array.isArray(result.candidates)) {
    return {
      arrayResult: false,
      candidates: result.candidates
    };
  }

  return {
    arrayResult: Array.isArray(result),
    candidates: []
  };
}

export function evaluateRuntimeAiCandidatesWithCgtNyar(options = {}) {
  const result = evaluateRuntimeAiCandidates(options);
  const normalized = normalizeRuntimeAiCandidateResult(result);

  const rankedCandidates = rankCgtNyarCandidates(
    normalized.candidates,
    getCgtNyarContextFromAdapterOptions(options)
  );

  if (normalized.arrayResult) {
    return rankedCandidates;
  }

  return {
    ...result,
    candidates: rankedCandidates,
    cgtNyarPredictive: true
  };
}

