/**
 * CYCLUS ENGINE V3.7.1 â€” Genome Conflict Advanced Core
 * Portable, deterministic-friendly mechanics for shape evolution.
 * v3.7.1: GitHub split, public formula-hiding, deterministic scoring, unified AI.
 */

export const COMPAT_MATRIX = Object.freeze({
  'H,H': 1.00, 'H,F': 0.55, 'H,S': 0.80, 'H,C': 0.18, 'H,B': 0.88,
  'F,H': 0.55, 'F,F': 0.70, 'F,S': 0.38, 'F,C': 0.50, 'F,B': 0.60,
  'S,H': 0.80, 'S,F': 0.38, 'S,S': 1.00, 'S,C': 0.10, 'S,B': 0.72,
  'C,H': 0.18, 'C,F': 0.50, 'C,S': 0.10, 'C,C': 0.35, 'C,B': 0.28,
  'B,H': 0.88, 'B,F': 0.60, 'B,S': 0.72, 'B,C': 0.28, 'B,B': 0.82,
});

export const ELEMENT_DEFS = Object.freeze([
  { key: 'H', name: 'Harmony',   role: 'stabilizes friendly patterns', color: '#00d4aa', nameKey: 'elemHarmony', roleKey: 'elemHarmonyRole' },
  { key: 'F', name: 'Frequency', role: 'amplifies tempo and pressure', color: '#ffd700', nameKey: 'elemFrequency', roleKey: 'elemFrequencyRole' },
  { key: 'S', name: 'Structure', role: 'anchors resilient control', color: '#6c63ff', nameKey: 'elemStructure', roleKey: 'elemStructureRole' },
  { key: 'C', name: 'Chaos',     role: 'disrupts enemies with risk', color: '#ff4466', nameKey: 'elemChaos', roleKey: 'elemChaosRole' },
  { key: 'B', name: 'Bridge',    role: 'connects weak matches safely', color: '#00d4ff', nameKey: 'elemBridge', roleKey: 'elemBridgeRole' },
]);

/* ---- Layer Affixes ---- */
export const AFFIX_DEFS = Object.freeze([
  {
    id: 'resonant',
    label: 'Resonant',
    desc: 'High compatibility scores (>0.80) are doubled.',
    labelKey: 'affixResonant', descKey: 'affixResonantDesc',
    modifyScore(score, element, vertexKey, layer) { return score; },
  },
  {
    id: 'volatile',
    label: 'Volatile',
    desc: 'Chaos has side effects: friendly fire chance 15%.',
    labelKey: 'affixVolatile', descKey: 'affixVolatileDesc',
  },
  {
    id: 'echo',
    label: 'Echo',
    desc: 'Matching adjacent elements get +0.20 bonus.',
    labelKey: 'affixEcho', descKey: 'affixEchoDesc',
    modifyScore(score, element, vertexKey, layer) { return score; },
  },
  {
    id: 'barren',
    label: 'Barren',
    desc: 'All charges are reduced by 20%.',
    labelKey: 'affixBarren', descKey: 'affixBarrenDesc',
  },
  {
    id: 'harmonic_storm',
    label: 'Harmonic Storm',
    desc: 'H and C swap compatibility roles for this layer.',
    labelKey: 'affixHarmonicStorm', descKey: 'affixHarmonicStormDesc',
    modifyCompatibility(a, b) {
      if ((a === 'H' && b === 'C') || (a === 'C' && b === 'H')) return 0.75;
      return null;
    },
  },
  {
    id: 'mirage',
    label: 'Mirage',
    desc: 'Vertex affinity is randomized each turn.',
    labelKey: 'affixMirage', descKey: 'affixMirageDesc',
  },
  {
    id: 'fortress',
    label: 'Fortress',
    desc: 'System gets +0.15 charge on all placements.',
    labelKey: 'affixFortress', descKey: 'affixFortressDesc',
  },
  {
    id: 'cascade',
    label: 'Cascade',
    desc: 'Placing an element triggers a free adjacent placement (50% charge).',
    labelKey: 'affixCascade', descKey: 'affixCascadeDesc',
  },
  {
    id: 'gravity_well',
    label: 'Gravity Well',
    desc: 'First placement each turn pulls the next to the opposite vertex.',
    labelKey: 'affixGravityWell', descKey: 'affixGravityWellDesc',
  },
]);

/* ---- Element XP & Ranks ---- */
export const ELEMENT_RANK_THRESHOLDS = [0, 3, 8, 15];
export const ELEMENT_RANK_NAMES = ['Basic', 'Evolved', 'Mastered', 'Transcended'];
export const RANK_NAME_KEYS = ['rankBasic', 'rankEvolved', 'rankMastered', 'rankTranscended'];

export function getElementRank(xp) {
  let rank = 0;
  for (let i = ELEMENT_RANK_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= ELEMENT_RANK_THRESHOLDS[i]) { rank = i; break; }
  }
  return rank;
}

export function getRankBonus(element, rank, vertexKey) {
  if (rank < 1) return { affinity: 0, charge: 0, scoreMult: 1 };
  const bonus = { affinity: 0, charge: 0, scoreMult: 1 };
  if (element === 'H' && rank >= 1) bonus.charge = 0.02 * rank;
  if (element === 'F' && rank >= 1) bonus.scoreMult = 1 + 0.04 * rank;
  if (element === 'S' && rank >= 1) bonus.affinity = 0.03 * rank;
  if (element === 'C' && rank >= 1) bonus.charge = 0.03 * rank;
  if (element === 'B' && rank >= 1) bonus.affinity = 0.04 * rank;
  return bonus;
}

/* ---- AI Personalities ---- */
export const AI_PERSONALITIES = Object.freeze([
  {
    id: 'aggressor',
    name: 'Aggressor',
    desc: 'Targets player-held vertices aggressively.',
    nameKey: 'aiAggressor', descKey: 'aiAggressorDesc',
    weightFactor(ownGain, denial, affinity, playerPressure) {
      return ownGain * 0.6 + denial * 0.7 + playerPressure * 0.5;
    },
  },
  {
    id: 'defender',
    name: 'Defender',
    desc: 'Builds around existing system clusters.',
    nameKey: 'aiDefender', descKey: 'aiDefenderDesc',
    weightFactor(ownGain, denial, affinity, playerPressure) {
      return ownGain * 0.8 + denial * 0.3 + affinity * 0.6;
    },
  },
  {
    id: 'controller',
    name: 'Controller',
    desc: 'Prioritizes vertex affinity and chaos control.',
    nameKey: 'aiController', descKey: 'aiControllerDesc',
    weightFactor(ownGain, denial, affinity, playerPressure) {
      return ownGain * 0.5 + affinity * 0.8 + denial * 0.4;
    },
  },
  {
    id: 'opportunist',
    name: 'Opportunist',
    desc: 'Exploits weak player patterns.',
    nameKey: 'aiOpportunist', descKey: 'aiOpportunistDesc',
    weightFactor(ownGain, denial, affinity, playerPressure) {
      return ownGain * 0.4 + denial * 0.9 + playerPressure * 0.4;
    },
  },
]);

export const VERTEX_TRAITS = Object.freeze({
  H: { preferred: { H: 1.00, B: 0.82, S: 0.66, F: 0.50, C: 0.16 }, label: 'Harmony rewards stable resonance.', labelKey: 'vertexH' },
  Z: { preferred: { S: 1.00, H: 0.80, B: 0.72, F: 0.46, C: 0.20 }, label: 'Zenith rewards ordered structure.', labelKey: 'vertexZ' },
  C: { preferred: { B: 1.00, F: 0.78, H: 0.66, S: 0.54, C: 0.36 }, label: 'Catalyst rewards bridges and tempo.', labelKey: 'vertexC' },
  T: { preferred: { C: 1.00, F: 0.78, B: 0.58, S: 0.42, H: 0.34 }, label: 'Tension rewards controlled chaos.', labelKey: 'vertexT' },
  P: { preferred: { F: 1.00, C: 0.70, B: 0.64, H: 0.52, S: 0.44 }, label: 'Pulse rewards frequency.', labelKey: 'vertexP' },
  X: { preferred: { B: 1.00, C: 0.78, F: 0.62, S: 0.50, H: 0.42 }, label: 'Xeno rewards bridges into the unknown.', labelKey: 'vertexX' },
  R: { preferred: { S: 1.00, B: 0.76, H: 0.70, F: 0.42, C: 0.24 }, label: 'Root anchors cubic stability.', labelKey: 'vertexR' },
  N: { preferred: { B: 1.00, H: 0.72, F: 0.70, S: 0.58, C: 0.34 }, label: 'Nexus multiplies bridge decisions.', labelKey: 'vertexN' },
  Q: { preferred: { F: 1.00, B: 0.74, C: 0.68, S: 0.48, H: 0.44 }, label: 'Quanta rewards fast unstable momentum.', labelKey: 'vertexQ' },
  O: { preferred: { H: 0.86, S: 0.82, B: 0.78, F: 0.52, C: 0.22 }, label: 'Orbit rewards balanced cubic loops.', labelKey: 'vertexO' },
});


export function deterministicHash01(...parts) {
  const text = parts.map(p => String(p ?? '')).join('|');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function deterministicJitter(amplitude, ...parts) {
  return (deterministicHash01(...parts) - 0.5) * amplitude;
}

export function compatibility(a, b) {
  if (!a || !b) return 0.50;
  return COMPAT_MATRIX[`${a},${b}`] ?? 0.50;
}

export function vertexAffinity(vertexKey, element) {
  return VERTEX_TRAITS[vertexKey]?.preferred?.[element] ?? 0.50;
}

export function getAdjacentKeys(layer, vertexKey) {
  if (!layer || !layer.vertexKeys) return [];
  const idx = layer.vertexKeys.indexOf(vertexKey);
  if (idx < 0) return [];
  const n = layer.vertexKeys.length;
  return [layer.vertexKeys[(idx - 1 + n) % n], layer.vertexKeys[(idx + 1) % n]];
}

function placedView(layer, override) {
  const view = {};
  for (const k of layer.vertexKeys) {
    const v = layer.vertices[k];
    view[k] = { owner: v.owner, element: v.element, charge: v.charge };
  }
  if (override) {
    view[override.vertexKey] = {
      owner: override.owner,
      element: override.element,
      charge: override.charge ?? 0.8,
    };
  }
  return view;
}

function viewFingerprint(layer, view) {
  return layer.vertexKeys.map(k => {
    const v = view[k] || {};
    return `${k}:${v.owner || 'none'}:${v.element || '-'}:${Math.round((v.charge || 0) * 100)}`;
  }).join(',');
}

export function scoreOne(layer, view, vertexKey, affix, rankBonuses, layerScars) {
  const v = view[vertexKey];
  if (!v || v.owner === 'none') return null;

  let baseAff = vertexAffinity(vertexKey, v.element);
  if (affix?.id === 'mirage') {
    baseAff = Math.max(0.05, Math.min(1.0, baseAff + deterministicJitter(0.5, 'mirage', layer.level, vertexKey, v.owner, v.element, viewFingerprint(layer, view))));
  }
  const rb = rankBonuses?.[v.element] || { affinity: 0, charge: 0, scoreMult: 1 };
  const scarBonus = (layerScars && layerScars[vertexKey]) || 0;
  const aff = Math.min(1, baseAff + rb.affinity + scarBonus);
  let chargeVal = v.charge + (rb.charge || 0);
  if (affix?.id === 'barren') chargeVal *= 0.8;

  if (affix?.id === 'fortress' && v.owner === 'system') chargeVal += 0.15;

  let score = 1.00 + chargeVal * 0.45 + aff * 0.62;
  let harmony = 0;
  let tension = 0;
  let bridge = v.element === 'B' ? 0.18 : 0;
  let chaosRisk = 0;

  for (const nk of getAdjacentKeys(layer, vertexKey)) {
    const nv = view[nk];
    if (!nv || nv.owner === 'none' || !nv.element) continue;
    let comp = compatibility(v.element, nv.element);

    if (affix?.id === 'harmonic_storm') {
      const override = AFFIX_DEFS[4].modifyCompatibility(v.element, nv.element);
      if (override !== null) comp = override;
    }
    if (affix?.id === 'resonant' && comp > 0.80) comp *= 2;

    if (nv.owner === v.owner) {
      const bonus = (comp - 0.45) * 0.58;
      score += bonus;
      harmony += Math.max(0, bonus);
    } else {
      const conflict = (0.55 - comp) * 0.50;
      score += conflict;
      tension += Math.max(0, conflict);
      if (v.element === 'B') score += comp * 0.12;
    }
    if (v.element === 'C' && comp < 0.25) chaosRisk += 0.10;
  }

  if (affix?.id === 'echo') {
    for (const nk of getAdjacentKeys(layer, vertexKey)) {
      const nv = view[nk];
      if (nv && nv.owner === v.owner && nv.element === v.element) score += 0.20;
    }
  }

  if (affix?.id === 'cascade') {
    for (const nk of getAdjacentKeys(layer, vertexKey)) {
      const nv = view[nk];
      if (nv && nv.owner === 'none') {
        const cascadeAff = vertexAffinity(nk, v.element);
        score += (0.8 + cascadeAff * 0.5) * 0.35;
      }
    }
  }

  if (affix?.id === 'gravity_well') {
    const n = layer.vertexKeys.length;
    const idx = layer.vertexKeys.indexOf(vertexKey);
    if (idx >= 0 && n >= 4) {
      const oppIdx = (idx + Math.floor(n / 2)) % n;
      const oppKey = layer.vertexKeys[oppIdx];
      const oppV = view[oppKey];
      if (oppV && oppV.owner === v.owner && oppV.element) score += 0.20;
    }
  }

  if (v.element === 'C') {
    const riskyHome = vertexKey === 'T' || vertexKey === 'X' || vertexKey === 'P';
    score += riskyHome ? 0.22 : -0.18;
    score -= chaosRisk;
    if (affix?.id === 'volatile' && deterministicHash01('volatile', layer.level, vertexKey, v.owner, v.element, viewFingerprint(layer, view)) < 0.15) score -= 0.25;
  }
  if (v.element === 'H' && aff > 0.85) score += 0.12;
  if (v.element === 'S' && (vertexKey === 'Z' || vertexKey === 'H')) score += 0.12;
  if (v.element === 'F' && vertexKey === 'P') score += 0.16;

  score *= rb.scoreMult;

  return {
    owner: v.owner,
    element: v.element,
    score: Math.max(0, score + bridge),
    affinity: aff,
    harmony,
    tension,
    bridge,
    chaosRisk,
  };
}

export function evaluateLayerScores(layer, override = null, affix = null, rankBonuses = null, layerScars = null) {
  const view = placedView(layer, override);
  let playerScore = 0;
  let systemScore = 0;
  let harmony = 0;
  let tension = 0;
  let bridge = 0;
  let chaosRisk = 0;
  const vertexScores = {};

  for (const key of layer.vertexKeys) {
    const sv = scoreOne(layer, view, key, affix, rankBonuses, layerScars);
    if (!sv) continue;
    vertexScores[key] = sv;
    if (sv.owner === 'player') playerScore += sv.score;
    if (sv.owner === 'system') systemScore += sv.score;
    harmony += sv.harmony;
    tension += sv.tension;
    bridge += sv.bridge;
    chaosRisk += sv.chaosRisk;
  }

  const total = playerScore + systemScore;
  const margin = playerScore - systemScore;
  const coherence = total > 0 ? Math.max(0, Math.min(1, 0.5 + margin / Math.max(4, total * 2))) : 0.5;
  let winner = 'hybrid';
  const threshold = Math.max(0.35, layer.vertexCount * 0.13);
  if (margin > threshold) winner = 'player';
  if (margin < -threshold) winner = 'system';

  return {
    winner,
    playerScore: round2(playerScore),
    systemScore: round2(systemScore),
    margin: round2(margin),
    coherence: round2(coherence),
    harmony: round2(harmony),
    tension: round2(tension),
    bridge: round2(bridge),
    chaosRisk: round2(chaosRisk),
    vertexScores,
  };
}

export function previewPlacement(layer, vertexKey, element, owner = 'player', affix = null, rankBonuses = null, layerScars = null) {
  const before = evaluateLayerScores(layer, null, affix, rankBonuses, layerScars);
  const after = evaluateLayerScores(layer, { vertexKey, element, owner, charge: owner === 'player' ? 0.85 : 0.75 }, affix, rankBonuses, layerScars);
  const vDef = VERTEX_TRAITS[vertexKey];
  return {
    vertexKey,
    element,
    owner,
    affinity: round2(vertexAffinity(vertexKey, element)),
    before,
    after,
    deltaPlayer: round2(after.playerScore - before.playerScore),
    deltaSystem: round2(after.systemScore - before.systemScore),
    deltaMargin: round2(after.margin - before.margin),
    projectedWinner: after.winner,
    trait: vDef?.label || 'Neutral vertex.',
    traitKey: vDef?.labelKey || 'vertexNeutral',
  };
}

export function evaluateAIMove(layer, emptyVertex, element, systemOwned, playerOwned, difficulty = 0.6, personality = null, affix = null, rankBonuses = null, layerScars = null) {
  const activePersonality = personality || AI_PERSONALITIES[0];
  const preview = previewPlacement(layer, emptyVertex, element, 'system', affix, rankBonuses, layerScars);
  const ownGain = preview.deltaSystem;
  const denial = Math.max(0, -preview.deltaMargin) * 0.18;
  const playerPressure = playerOwned.length > systemOwned.length ? 0.12 : 0;
  const affinity = preview.affinity * 0.55;
  const chaosControl = element === 'C' && (emptyVertex === 'T' || emptyVertex === 'X') ? 0.18 : 0;
  const bridgeControl = element === 'B' && preview.after.bridge > 0 ? 0.12 : 0;
  const jitter = deterministicHash01('ai', layer.level, emptyVertex, element, activePersonality.id, difficulty, viewFingerprint(layer, placedView(layer, null))) * 0.04 * (1.2 - Math.min(1, difficulty));
  const weighted = activePersonality.weightFactor(ownGain, denial, affinity, playerPressure);
  return weighted + chaosControl + bridgeControl + jitter;
}

function round2(x) {
  return Math.round(x * 100) / 100;
}
