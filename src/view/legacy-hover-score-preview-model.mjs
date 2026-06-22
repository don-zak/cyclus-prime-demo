export const CYCLUS_LEGACY_HOVER_PREVIEW_MODEL_PHASE_ID =
  'CB_05_C_LEGACY_HOVER_SCORE_PREVIEW_MODEL';

export const LEGACY_COMPAT_MATRIX = Object.freeze({
  'H,H': 1.00, 'H,F': 0.55, 'H,S': 0.80, 'H,C': 0.18, 'H,B': 0.88,
  'F,H': 0.55, 'F,F': 0.70, 'F,S': 0.38, 'F,C': 0.50, 'F,B': 0.60,
  'S,H': 0.80, 'S,F': 0.38, 'S,S': 1.00, 'S,C': 0.10, 'S,B': 0.72,
  'C,H': 0.18, 'C,F': 0.50, 'C,S': 0.10, 'C,C': 0.35, 'C,B': 0.28,
  'B,H': 0.88, 'B,F': 0.60, 'B,S': 0.72, 'B,C': 0.28, 'B,B': 0.82
});

export const LEGACY_ELEMENT_DEFS = Object.freeze([
  { key: 'H', name: 'Harmony', color: '#00d4aa', role: 'stabilizes friendly patterns' },
  { key: 'F', name: 'Frequency', color: '#ffd700', role: 'amplifies tempo and pressure' },
  { key: 'S', name: 'Structure', color: '#6c63ff', role: 'anchors resilient control' },
  { key: 'C', name: 'Chaos', color: '#ff4466', role: 'disrupts enemies with risk' },
  { key: 'B', name: 'Bridge', color: '#00d4ff', role: 'connects weak matches safely' }
]);

export const LEGACY_VERTEX_TRAITS = Object.freeze({
  H: {
    label: 'Harmony rewards stable resonance.',
    preferred: { H: 1.00, B: 0.82, S: 0.66, F: 0.50, C: 0.16 }
  },
  Z: {
    label: 'Zenith rewards ordered structure.',
    preferred: { S: 1.00, H: 0.80, B: 0.72, F: 0.46, C: 0.20 }
  },
  C: {
    label: 'Catalyst rewards bridges and tempo.',
    preferred: { B: 1.00, F: 0.78, H: 0.66, S: 0.54, C: 0.36 }
  },
  T: {
    label: 'Tension rewards controlled chaos.',
    preferred: { C: 1.00, F: 0.78, B: 0.58, S: 0.42, H: 0.34 }
  },
  P: {
    label: 'Pulse rewards frequency.',
    preferred: { F: 1.00, C: 0.70, B: 0.64, H: 0.52, S: 0.44 }
  },
  X: {
    label: 'Xeno rewards bridges into the unknown.',
    preferred: { B: 1.00, C: 0.78, F: 0.62, S: 0.50, H: 0.42 }
  },
  R: {
    label: 'Root anchors cubic stability.',
    preferred: { S: 1.00, B: 0.76, H: 0.70, F: 0.42, C: 0.24 }
  },
  N: {
    label: 'Nexus multiplies bridge decisions.',
    preferred: { B: 1.00, H: 0.72, F: 0.70, S: 0.58, C: 0.34 }
  },
  Q: {
    label: 'Quanta rewards fast unstable momentum.',
    preferred: { F: 1.00, B: 0.74, C: 0.68, S: 0.48, H: 0.44 }
  },
  O: {
    label: 'Orbit rewards balanced cubic loops.',
    preferred: { H: 0.86, S: 0.82, B: 0.78, F: 0.52, C: 0.22 }
  }
});

export const SHAPE_PREVIEW_VERTICES = Object.freeze({
  3: Object.freeze(['H', 'Z', 'C']),
  4: Object.freeze(['H', 'Z', 'C', 'T']),
  5: Object.freeze(['H', 'Z', 'C', 'T', 'P']),
  6: Object.freeze(['H', 'Z', 'C', 'T', 'P', 'X']),
  7: Object.freeze(['H', 'Z', 'C', 'T', 'P', 'X', 'R']),
  8: Object.freeze(['H', 'Z', 'C', 'T', 'P', 'X', 'R', 'N']),
  9: Object.freeze(['H', 'Z', 'C', 'T', 'P', 'X', 'R', 'N', 'Q']),
  10: Object.freeze(['H', 'Z', 'C', 'T', 'P', 'X', 'R', 'N', 'Q', 'O'])
});

function round2(value) {
  return Math.round(value * 100) / 100;
}

export function getLegacyElementDef(elementKey) {
  return LEGACY_ELEMENT_DEFS.find((element) => element.key === elementKey) || null;
}

export function legacyCompatibility(a, b) {
  if (!a || !b) {
    return 0.5;
  }

  return LEGACY_COMPAT_MATRIX[`${a},${b}`] ?? 0.5;
}

export function legacyVertexAffinity(vertexKey, elementKey) {
  return LEGACY_VERTEX_TRAITS[vertexKey]?.preferred?.[elementKey] ?? 0.5;
}

export function getPreviewVerticesForShape(shapeId) {
  const normalized = Number.parseInt(String(shapeId), 10);
  return SHAPE_PREVIEW_VERTICES[normalized] || SHAPE_PREVIEW_VERTICES[3];
}

function topPreferredElementForVertex(vertexKey) {
  const trait = LEGACY_VERTEX_TRAITS[vertexKey];

  if (!trait) {
    return 'H';
  }

  return Object.entries(trait.preferred)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'H';
}

function getSlotVertex(shapeId, slotIndex) {
  const vertices = getPreviewVerticesForShape(shapeId);
  const safeIndex = Math.max(0, Number.parseInt(String(slotIndex || 1), 10) - 1);
  return vertices[safeIndex % vertices.length];
}

function getAdjacentPreviewVertices(shapeId, slotIndex) {
  const vertices = getPreviewVerticesForShape(shapeId);
  const safeIndex = Math.max(0, Number.parseInt(String(slotIndex || 1), 10) - 1) % vertices.length;

  return [
    vertices[(safeIndex - 1 + vertices.length) % vertices.length],
    vertices[(safeIndex + 1) % vertices.length]
  ];
}

function classifyPreview(confidence, pressure, elementKey) {
  if (pressure >= 0.58) {
    return {
      level: 'risky',
      label: 'Risky pressure',
      advice: 'قوة عالية لكنها قد تقرّب النظام من الانهيار. استعملها عندما تريد كسر نمط ثابت.'
    };
  }

  if (confidence >= 0.78) {
    return {
      level: 'excellent',
      label: 'Excellent fit',
      advice: 'اختيار قوي ومتناسق مع الخانة الحالية. مناسب لحفظ الاستقرار أو رفع النتيجة بثقة.'
    };
  }

  if (confidence >= 0.62) {
    return {
      level: 'stable',
      label: 'Stable fit',
      advice: 'اختيار متوازن. يعطي نتيجة جيدة دون رفع الضغط بشكل حاد.'
    };
  }

  if (elementKey === 'B') {
    return {
      level: 'bridge',
      label: 'Bridge option',
      advice: 'Bridge مفيد عندما تكون العلاقة بين الخانات ضعيفة. قد لا يعطي أعلى نتيجة فورية لكنه يقلل التمزق.'
    };
  }

  return {
    level: 'weak',
    label: 'Weak fit',
    advice: 'الاختيار ممكن، لكنه ليس الأكثر انسجامًا مع الخانة الحالية. جرّب عنصرًا آخر قبل التفعيل.'
  };
}

export function evaluateLegacyHoverPreview({
  shapeId = 3,
  slotIndex = 1,
  elementKey
} = {}) {
  const element = getLegacyElementDef(elementKey);

  if (!element) {
    return null;
  }

  const vertexKey = getSlotVertex(shapeId, slotIndex);
  const trait = LEGACY_VERTEX_TRAITS[vertexKey];
  const adjacentVertices = getAdjacentPreviewVertices(shapeId, slotIndex);

  const affinity = legacyVertexAffinity(vertexKey, elementKey);

  const adjacentPreferred = adjacentVertices.map((vertex) => topPreferredElementForVertex(vertex));
  const adjacentCompatibility =
    adjacentPreferred.reduce((sum, preferred) => sum + legacyCompatibility(elementKey, preferred), 0) /
    Math.max(1, adjacentPreferred.length);

  const baseScore = 1.00 + 0.85 * 0.45 + affinity * 0.62;
  const neighborSignal = (adjacentCompatibility - 0.45) * 0.58;
  const bridgeSignal = elementKey === 'B' ? adjacentCompatibility * 0.12 : 0;
  const chaosRisk = elementKey === 'C'
    ? Math.max(0.08, 0.62 - adjacentCompatibility)
    : Math.max(0, 0.38 - adjacentCompatibility) * 0.35;

  const expectedScore = baseScore + neighborSignal + bridgeSignal;
  const confidence = Math.max(0, Math.min(1, affinity * 0.62 + adjacentCompatibility * 0.38));
  const deltaMargin = expectedScore - 1.0;

  const projectedWinner =
    confidence >= 0.72 && chaosRisk < 0.45
      ? 'player'
      : confidence >= 0.55
        ? 'hybrid'
        : 'system_pressure';

  const classification = classifyPreview(confidence, chaosRisk, elementKey);

  return Object.freeze({
    source: 'legacy_preview_placement_adapted',
    shapeId: Number.parseInt(String(shapeId), 10) || 3,
    slotIndex: Number.parseInt(String(slotIndex), 10) || 1,
    vertexKey,
    trait: trait?.label || 'Neutral vertex.',
    elementKey,
    elementName: element.name,
    elementColor: element.color,
    affinity: round2(affinity),
    adjacentCompatibility: round2(adjacentCompatibility),
    expectedScore: round2(expectedScore),
    deltaMargin: round2(deltaMargin),
    chaosRisk: round2(chaosRisk),
    confidence: round2(confidence),
    projectedWinner,
    level: classification.level,
    label: classification.label,
    advice: classification.advice,
    adjacentVertices,
    adjacentPreferred
  });
}

export function getLegacyHoverPreviewModelContract() {
  return Object.freeze({
    phaseId: CYCLUS_LEGACY_HOVER_PREVIEW_MODEL_PHASE_ID,
    recoveredSources: [
      'js/ui.mjs::showPreview',
      'js/game.mjs::previewElement',
      'js/engine.mjs::previewPlacement',
      'js/engine.mjs::COMPAT_MATRIX',
      'js/engine.mjs::VERTEX_TRAITS',
      'js/pyramid.mjs::SHAPE_DEFS'
    ],
    supportedElements: LEGACY_ELEMENT_DEFS.map((element) => element.key),
    supportedShapes: Object.keys(SHAPE_PREVIEW_VERTICES).map(Number),
    hoverPreview: true,
    noStorage: true,
    noNetwork: true,
    localOnly: true
  });
}
