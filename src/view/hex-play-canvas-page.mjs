import {
  CYCLUS_RECOVERED_ELEMENT_DEFS,
  createRecoveredElementButtons,
  getRecoveredElementButtonsContract
} from './recovered-element-buttons.mjs';

import {
  getShapeFloorGroup,
  isSupportedFloorShapeId,
  normalizeFloorShapeId
} from './shape-group-floor-palette.mjs';
import { renderHexFloor } from './hex-play-canvas-visual-floor-core.mjs';
import {
  CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_PHASE_ID,
  readCb06VisR3FloorDominanceFromParams,
  readCb06VisR3FloorDominanceFromScores,
  computeCb06VisR3FloorVisualTokens,
  computeCb06VisR3AdaptiveGrainMetrics,
  createCb06VisR3DominanceSignature,
} from './cb06visr3-live-adaptive-grain-runtime.mjs';

import {
  evaluateLegacyHoverPreview
} from './legacy-hover-score-preview-model.mjs';
import { renderShapeSurface } from './shape-surface-view.mjs';
import {
  applyRoundSwingOnce,
  createMatchScoreFromParams
} from '../runtime/cyclus-match-score-runtime.mjs';
import {
  evaluateRuntimeLayer,
  previewRuntimePlacement,
  evaluateRuntimeAiCandidates,
  evaluateRuntimeAiCandidatesWithCgtNyar
} from '../runtime/cyclus-github-law-adapter.mjs';
import { createPositionAwarenessAudit, createLiveBoundedPositionBlend } from '../runtime/cyclus-position-awareness-runtime.mjs?cb06pos02b=1';
import { createNyarRelationalClosureAudit } from '../runtime/cyclus-nyar-relational-closure-audit.mjs';
import { evaluateInteraction } from '../core/rule-engine.mjs';
import { createCard } from '../core/card-model.mjs';
import { createAudioCuePolicy } from '../experience/audio-cue-policy.mjs';
// CB-06-G-06G5: opaque paint cap keeps activated slot colors as paint, not transparent glass.
import { queueCb06G06G5OpaquePaintCapUpdate } from './cb06g06g5-opaque-paint-cap.mjs';

import { installCb06G08bHudOpaqueCap, queueCb06G08bHudOpaqueCapUpdate } from "./cb06g08b-hud-opaque-cap.mjs";





export const CYCLUS_HEX_PLAY_CANVAS_PAGE_PHASE_ID =
  'CB_05_C_DEDICATED_HEX_PLAY_CANVAS_PAGE';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULT_SHAPE_ID = 3;
const FIRST_MINUTE_SECONDS = 60;
const PLAYER_WIN_THRESHOLD = 0.95;
const NYAR_WIN_THRESHOLD = 0.05;
const STARTING_GENOME = 0.5;
const STARTING_SEED = 1;
const RESULT_REDIRECT_DELAY_MS = 2000;

const PHASES = Object.freeze({
  PLAYER_TARGET: 'player_target',
  PLAYER_ELEMENT: 'player_element',
  PLAYER_COMMITTED: 'player_committed',
  NYAR_RESPONDING: 'nyar_responding',
  EXCHANGE_RESOLVED: 'exchange_resolved',
  TERMINAL: 'terminal'
});

const CYCLUS_LR_SAFE_RESULTS_OVERLAY_PHASE_ID =
  'CB-06-LR-03-safe-same-page-results-overlay-preserve-backgrounds';

const RESULTS_SHAPE_CHOICES = Object.freeze([
  Object.freeze({ id: 3, family: 'star_cluster_family', label: '3' }),
  Object.freeze({ id: 4, family: 'star_cluster_family', label: '4' }),
  Object.freeze({ id: 5, family: 'star_cluster_family', label: '5' }),
  Object.freeze({ id: 6, family: 'star_cluster_family', label: '6' }),
  Object.freeze({ id: 7, family: 'segmented_star_family', label: '7' }),
  Object.freeze({ id: 8, family: 'segmented_star_family', label: '8' }),
  Object.freeze({ id: 9, family: 'segmented_star_family', label: '9' }),
  Object.freeze({ id: 10, family: 'segmented_star_family', label: '10' })
]);

const ELEMENT_COLORS = Object.freeze(Object.fromEntries(
  CYCLUS_RECOVERED_ELEMENT_DEFS.map((element) => [element.key, element.color])
));

const audioPolicy = createAudioCuePolicy();

const UI_COPY = Object.freeze({
  ar: Object.freeze({
    dir: 'rtl',
    title: 'CYCLUS',
    player: 'اللاعب',
    nyar: 'n’yar',
    element: 'العنصر',
    time: 'الوقت',
    menu: 'القائمة',
    pause: 'إيقاف',
    resume: 'متابعة',
    soundOn: 'الصوت: تشغيل',
    soundOff: 'الصوت: إيقاف',
    results: 'النتائج والأشكال',
    closeMenu: 'إغلاق القائمة',
    endSession: 'إنهاء الجلسة',
    sessionTitle: 'تم إيقاف الدورة',
    sessionText: 'كل نهاية بذرة. يمكنك الرجوع إلى النتائج أو العودة إلى CYCLUS.',
    returnCyclus: 'العودة إلى CYCLUS',
    close: 'إغلاق',
    finalExit: 'مغادرة نهائية',
    finalExitTitle: 'تمت مغادرة CYCLUS',
    finalExitText: 'انتهت الجلسة الحالية دون رجوع إلى اللعب أو إعادة احتساب النتائج.',
    noElement: '—',
    chooseTarget: 'اختر نجمًا أو جزءًا أولًا، ثم اضغط عنصر التفعيل.',
    targetSelected: 'تم تحديد موضع مؤقت. يمكنك تغييره قبل ضغط زر العنصر.',
    playerCommitted: 'تم تثبيت التفعيل. ينتظر رد n’yar التلقائي.',
    nyarAuto: 'n’yar نفّذ ردًا تلقائيًا.',
    pausedStatus: 'اللعب متوقف مؤقتًا. الحالة محفوظة دون حسم.',
    soundMuted: 'الصوت متوقف. المؤثرات البصرية مستمرة.',
    playerVictory: 'بلغ اللاعب حد السيطرة. الكائن الحي يولد.',
    nyarVictory: 'فنت البذرة لصالح n’yar.',
    firstMinuteTitle: 'نصائح الدقيقة الأولى',
    firstMinuteBody: 'ابدأ من التوازن. اختر الموضع أولًا، ثم احسمه بعنصر. السيطرة لا تُحسم من نقلة واحدة.',
    nyarPressesSeed: 'n’yar يضغط على البذرة.',
    nyarWidensFracture: 'n’yar يوسّع التشقق.',
    nyarContestsImprint: 'n’yar ينازع أثر التفعيل.',
    nyarRedirectsPressure: 'n’yar يعيد توجيه الضغط.',
    nyarMirrorsRhythm: 'n’yar يعاكس الإيقاع.',
    nyarOpensShape: 'n’yar يفتح الشكل.'
  }),

  en: Object.freeze({
    dir: 'ltr',
    title: 'CYCLUS',
    player: 'Player',
    nyar: 'n’yar',
    element: 'Element',
    time: 'Time',
    menu: 'Menu',
    pause: 'Pause',
    resume: 'Resume',
    soundOn: 'Sound: ON',
    soundOff: 'Sound: OFF',
    results: 'Results & Shapes',
    closeMenu: 'Close menu',
    endSession: 'End session',
    sessionTitle: 'Cycle paused',
    sessionText: 'Every end is a seed. You can review results or return to CYCLUS.',
    returnCyclus: 'Return to CYCLUS',
    close: 'Close',
    finalExit: 'Final exit',
    finalExitTitle: 'CYCLUS ended',
    finalExitText: 'The current session has ended without returning to play or recalculating results.',
    noElement: '—',
    chooseTarget: 'Choose a star or segment first, then press an element.',
    targetSelected: 'A provisional target is selected. You can still change it before pressing an element.',
    playerCommitted: 'The activation is locked. Waiting for n’yar automatic response.',
    nyarAuto: 'n’yar executed an automatic counterplay.',
    pausedStatus: 'Play is paused. State is preserved without resolution.',
    soundMuted: 'Sound is muted. Visual effects remain active.',
    playerVictory: 'The player reached control. The organism is born.',
    nyarVictory: 'The seed collapsed under n’yar.',
    firstMinuteTitle: 'First-minute tips',
    firstMinuteBody: 'Start from balance. Select the position first, then commit with an element. Control is not decided by one move.',
    nyarPressesSeed: 'n’yar presses the seed.',
    nyarWidensFracture: 'n’yar widens the fracture.',
    nyarContestsImprint: 'n’yar contests the imprint.',
    nyarRedirectsPressure: 'n’yar redirects pressure.',
    nyarMirrorsRhythm: 'n’yar mirrors the rhythm.',
    nyarOpensShape: 'n’yar opens the shape.'
  }),

  fr: Object.freeze({
    dir: 'ltr',
    title: 'CYCLUS',
    player: 'Joueur',
    nyar: 'n’yar',
    element: 'Élément',
    time: 'Temps',
    menu: 'Menu',
    pause: 'Pause',
    resume: 'Reprendre',
    soundOn: 'Son : actif',
    soundOff: 'Son : coupé',
    results: 'Résultats et formes',
    closeMenu: 'Fermer le menu',
    endSession: 'Terminer la session',
    sessionTitle: 'Cycle suspendu',
    sessionText: 'Chaque fin est une graine. Vous pouvez consulter les résultats ou revenir à CYCLUS.',
    returnCyclus: 'Retour à CYCLUS',
    close: 'Fermer',
    finalExit: 'Sortie définitive',
    finalExitTitle: 'CYCLUS est terminé',
    finalExitText: 'La session actuelle est terminée sans retour au jeu ni recalcul des résultats.',
    noElement: '—',
    chooseTarget: 'Choisissez d’abord une étoile ou un segment, puis un élément.',
    targetSelected: 'Cible provisoire sélectionnée. Vous pouvez encore la changer.',
    playerCommitted: 'La cible a été activée. n’yar répond.',
    nyarAuto: 'n’yar déclenche une riposte automatique.',
    pausedStatus: 'Le jeu est en pause. L’état reste conservé.',
    soundMuted: 'Le son est coupé. Les effets visuels continuent.',
    playerVictory: 'Le joueur atteint le seuil de contrôle. L’organisme naît.',
    nyarVictory: 'La graine s’effondre sous n’yar.',
    firstMinuteTitle: 'Conseils de la première minute',
    firstMinuteBody: 'Commencez depuis l’équilibre. Sélectionnez la position, puis confirmez avec un élément. Une seule action ne décide pas tout.',
    nyarPressesSeed: 'n’yar met la graine sous pression.',
    nyarWidensFracture: 'n’yar élargit la fracture.',
    nyarContestsImprint: 'n’yar conteste l’empreinte.',
    nyarRedirectsPressure: 'n’yar redirige la pression.',
    nyarMirrorsRhythm: 'n’yar inverse le rythme.',
    nyarOpensShape: 'n’yar ouvre la forme.'
  }),

  zh: Object.freeze({
    dir: 'ltr',
    title: 'CYCLUS',
    player: '玩家',
    nyar: 'n’yar',
    element: '元素',
    time: '时间',
    menu: '菜单',
    pause: '暂停',
    resume: '继续',
    soundOn: '声音：开',
    soundOff: '声音：关',
    results: '结果与形状',
    closeMenu: '关闭菜单',
    endSession: '结束本轮体验',
    sessionTitle: '循环已暂停',
    sessionText: '每一次结束都是种子。你可以查看结果，或返回 CYCLUS。',
    returnCyclus: '返回 CYCLUS',
    close: '关闭',
    finalExit: '最终退出',
    finalExitTitle: 'CYCLUS 已结束',
    finalExitText: '当前会话已结束，不会返回游戏或重新计算结果。',
    noElement: '—',
    chooseTarget: '先选择一颗星或一个分段，再按元素按钮。',
    targetSelected: '已选择临时目标。激活前仍可更改。',
    playerCommitted: '目标已被元素激活。n’yar 正在回应。',
    nyarAuto: 'n’yar 自动发动反击。',
    pausedStatus: '游戏暂停，状态保持不结算。',
    soundMuted: '声音已关闭，视觉效果继续。',
    playerVictory: '玩家达到控制阈值，生命体诞生。',
    nyarVictory: '种子在 n’yar 下崩塌。',
    firstMinuteTitle: '第一分钟提示',
    firstMinuteBody: '从平衡开始。先选择位置，再用元素确认。控制不会由一步决定。',
    nyarPressesSeed: 'n’yar 压迫种子。',
    nyarWidensFracture: 'n’yar 扩大裂痕。',
    nyarContestsImprint: 'n’yar 争夺印记。',
    nyarRedirectsPressure: 'n’yar 重定向压力。',
    nyarMirrorsRhythm: 'n’yar 反制节奏。',
    nyarOpensShape: 'n’yar 打开形状。'
  })
});

const FLOOR_PALETTES = Object.freeze({
  group_1: Object.freeze({ label: "chromium-lab-metal", base: "#090d0f", fill: "rgba(184, 194, 194, .105)", stroke: "rgba(226, 232, 230, .34)", tint: "rgba(196, 204, 204, .18)" }),
  group_2: Object.freeze({ label: "chromium-lab-metal", base: "#090d0f", fill: "rgba(184, 194, 194, .105)", stroke: "rgba(226, 232, 230, .34)", tint: "rgba(196, 204, 204, .18)" }),
  group_3: Object.freeze({ label: "chromium-lab-metal", base: "#090d0f", fill: "rgba(184, 194, 194, .105)", stroke: "rgba(226, 232, 230, .34)", tint: "rgba(196, 204, 204, .18)" }),
  group_4: Object.freeze({ label: "chromium-lab-metal", base: "#090d0f", fill: "rgba(184, 194, 194, .105)", stroke: "rgba(226, 232, 230, .34)", tint: "rgba(196, 204, 204, .18)" })
});

function applyShapePalette(shapeId) {
  const group = getShapeFloorGroup(shapeId);
  if (!group) throw new Error("Unsupported shape for play canvas: " + shapeId);
  const palette = FLOOR_PALETTES[group.id];
  document.documentElement.style.setProperty("--hex-play-base", palette.base);
  document.documentElement.style.setProperty("--hex-play-fill", palette.fill);
  document.documentElement.style.setProperty("--hex-play-stroke", palette.stroke);
  document.documentElement.style.setProperty("--hex-play-tint", palette.tint);
  document.body.dataset.hexPlayShapeId = String(shapeId);
  document.body.dataset.hexPlayGroup = group.id;
  document.body.dataset.hexPlayPalette = palette.label;
  document.body.dataset.hexPlayLanguage = state.lang;
  return { group, palette };
}

const state = {
  activeShapeId: DEFAULT_SHAPE_ID,
  activeElementKey: null,
  playerScore: 0,
  nyarScore: 0,
  githubLawActivations: [],
  githubLawLayerScore: null,
  githubLawLastPreview: null,
  matchScore: null,
  secondsElapsed: 0,
  firstMoveTime: null,
  timerHandle: null,
  paused: false,
  soundEnabled: true,
  soundContext: null,
  menuOpen: false,
  lang: 'ar',
  cellCount: 0,
  activeSlotIndex: null,
  confirmedSlotIndex: null,
  confirmedElementKey: null,
  playerActivations: [],
  nyarActivations: [],
  pendingNyarCounterMove: null,
  nyarSlotIndex: null,
  nyarElementKey: null,
  phase: PHASES.PLAYER_TARGET,
  roundIndex: 1,
  moveCount: 0,
  genome: STARTING_GENOME,
  seedIntegrity: STARTING_SEED,
  lastRoundEndedBy: null,
  terminal: false,
  terminalWinner: null,
  autoResultHandle: null,
  nyarAutoHandle: null,
  lastScoringActor: null,
  scoreLedger: [],
  pendingNyarDueAt: null,
  pendingNyarRemainingMs: null,
  resultsOverlayOpen: false,
  floorDominanceSignature: null
};

function createNode(tagName, className, textContent) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (typeof textContent === 'string') node.textContent = textContent;
  return node;
}

function createSvgElement(tagName) {
  return document.createElementNS(SVG_NS, tagName);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getCopy() {
  return UI_COPY[state.lang] || UI_COPY.ar;
}

function getLanguageKey() {
  const params = new URLSearchParams(window.location.search);
  const lang = params.get('lang') || 'ar';
  return Object.hasOwn(UI_COPY, lang) ? lang : 'ar';
}

function readNumberParam(parameters, names, fallback = null) {
  for (const name of names) {
    const value = Number(parameters.get(name));
    if (Number.isFinite(value)) return value;
  }

  return fallback;
}

function isSegmentedShapeAuthorizedFromParams(parameters) {
  const continueAfterMatchWin = parameters.get('continueAfterMatchWin') === '1';
  const matchWin = parameters.get('matchWin') === '1';
  const unlockSegmented = parameters.get('unlockSegmented') === '1';
  const player = readNumberParam(parameters, ['playerMatchScore', 'playerScore', 'score'], 50);
  const nyar = readNumberParam(parameters, ['nyarMatchScore', 'nyarScore'], 50);

  return continueAfterMatchWin && matchWin && unlockSegmented && player >= 100 && player > nyar;
}

function normalizeRequestedShapeForMatchUnlock(shapeValue, parameters) {
  const requested = normalizeFloorShapeId(shapeValue);
  const supported = isSupportedFloorShapeId(requested) ? requested : DEFAULT_SHAPE_ID;

  if (supported >= 7 && !isSegmentedShapeAuthorizedFromParams(parameters)) {
    return 6;
  }

  return supported;
}
function getInitialShapeId() {
  const params = new URLSearchParams(window.location.search);
  return normalizeRequestedShapeForMatchUnlock(params.get('shape'), params);
}

function getInitialRoundIndex() {
  const params = new URLSearchParams(window.location.search);
  const parsed = Number.parseInt(params.get('round') || '1', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function getInitialStarter() {
  const params = new URLSearchParams(window.location.search);
  const starter = params.get('starter') || params.get('turn');
  return starter === 'nyar' ? 'nyar' : 'player';
}

function formatScore(value) {
  return String(Math.max(0, Math.round(value))).padStart(3, '0');
}

function normalizeDisplayMatchScores(playerValue, nyarValue) {
  const player = Number(playerValue);
  const nyar = Number(nyarValue);
  const safePlayer = Number.isFinite(player) ? player : 50;
  const safeNyar = Number.isFinite(nyar) ? nyar : 50;

  // CB-06-SCORE-01 guard: 000/000 is a corrupted handoff state,
  // not a valid CYCLUS persistent match score.
  if (safePlayer <= 0 && safeNyar <= 0) {
    return { player: 50, nyar: 50, zeroZeroRecovered: true };
  }

  return { player: safePlayer, nyar: safeNyar, zeroZeroRecovered: false };
}

function hasPlayerWonFullMatch() {
  const displayScores = getDisplayMatchScores();
  const player = Number(displayScores.player);
  const nyar = Number(displayScores.nyar);

  return !displayScores.zeroZeroRecovered && Number.isFinite(player) && Number.isFinite(nyar) && (player >= 100 || nyar <= 0);
}

function hasNyarWonFullMatch() {
  const displayScores = getDisplayMatchScores();
  const player = Number(displayScores.player);
  const nyar = Number(displayScores.nyar);

  return !displayScores.zeroZeroRecovered && Number.isFinite(player) && Number.isFinite(nyar) && (nyar >= 100 || player <= 0);
}

function getFullMatchWinner() {
  if (hasNyarWonFullMatch()) return 'nyar';
  if (hasPlayerWonFullMatch()) return 'player';
  return null;
}

function hasFullMatchEnded() {
  return getFullMatchWinner() !== null;
}
function getDisplayMatchScores() {
  return normalizeDisplayMatchScores(
    state.matchScore?.playerMatchScore ?? state.playerScore,
    state.matchScore?.nyarMatchScore ?? state.nyarScore
  );
}

function updateScores({ refreshFloorDominance = true, reason = 'score_update' } = {}) {
  const playerNode = document.getElementById('hexPlayPlayerScoreValue');
  const nyarNode = document.getElementById('hexPlayNyarScoreValue');
  const displayScores = getDisplayMatchScores();
  if (playerNode) playerNode.textContent = formatScore(displayScores.player);
  if (nyarNode) nyarNode.textContent = formatScore(displayScores.nyar);

  if (refreshFloorDominance) {
    refreshCb06VisR3FloorDominanceFromLiveMatchScore({ reason, rerenderFloor: true });
  }
}

function updateTimer() {
  const timerNode = document.getElementById('hexPlayTimerValue');
  if (!timerNode) return;
  const minutes = Math.floor(state.secondsElapsed / 60);
  const seconds = state.secondsElapsed % 60;
  timerNode.textContent = `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function updateStatus(message = null) {
  const adviceNode = document.getElementById('hexPlayAdviceText');
  if (adviceNode) adviceNode.textContent = message || getCopy().chooseTarget;
}

function shouldShowFirstMinuteTips() {
  const roundValue = Number(state.roundIndex || 1);
  const roundNumber = Number.isFinite(roundValue) && roundValue > 0 ? Math.floor(roundValue) : 1;
  return roundNumber === 1 && !state.minuteTipsDismissed && state.secondsElapsed < FIRST_MINUTE_SECONDS && !state.terminal;
}
function updateFirstMinuteTips() {
  const card = document.getElementById('hexPlayMinuteTips');
  if (card) card.hidden = !shouldShowFirstMinuteTips();
}



function updateElementLabel(elementName = null) {
  const node = document.getElementById('hexPlayElementValue');
  if (node) node.textContent = elementName || getCopy().noElement;
}

// CB-06-G-06 ? living control visual/audio state binding
function getLivingControlState() {
  if (state.terminal) return 'round_end';
  if (state.paused) return 'paused';
  if (state.phase === PHASES.NYAR_RESPONDING || state.phase === PHASES.PLAYER_COMMITTED) return 'nyar';

  const pressureClass = computePressureClass(state.moveCount);
  if (pressureClass === 'high' || pressureClass === 'critical') return 'pressure';

  return 'player';
}

function getLivingAudioState() {
  if (!state.soundEnabled) return 'muted';
  if (!audioPolicy.enabled) return 'gesture_guarded';
  if (audioPolicy.muted) return 'muted';
  return audioPolicy.canPlay() ? 'gesture_unlocked' : 'gesture_guarded';
}

function updateLivingControlState() {
  const controlState = getLivingControlState();
  const pressureClass = computePressureClass(state.moveCount);
  const audioState = getLivingAudioState();
  const seedLoss = clamp(1 - state.seedIntegrity, 0, 1);

  const playerBreath = controlState === 'player'
    ? clamp(0.28 + state.moveCount * 0.018, 0.28, 0.62)
    : 0;

  const nyarPressure = controlState === 'nyar'
    ? 0.72
    : controlState === 'pressure'
      ? 0.54
      : 0;

  const roundPulse = controlState === 'round_end' ? 1 : 0;

  document.documentElement.dataset.cyclusG06LivingControl = '1';
  document.documentElement.dataset.cyclusG06ControlState = controlState;
  document.documentElement.dataset.cyclusG06PressureClass = pressureClass;
  document.documentElement.dataset.cyclusG06AudioState = audioState;

  document.body.dataset.cyclusG06LivingControl = '1';
  document.body.dataset.cyclusG06ControlState = controlState;
  document.body.dataset.cyclusG06PressureClass = pressureClass;
  document.body.dataset.cyclusG06AudioState = audioState;

  document.documentElement.style.setProperty('--cyclus-g06-player-breath', playerBreath.toFixed(3));
  document.documentElement.style.setProperty('--cyclus-g06-nyar-pressure', nyarPressure.toFixed(3));
  document.documentElement.style.setProperty('--cyclus-g06-seed-loss', seedLoss.toFixed(3));
  document.documentElement.style.setProperty('--cyclus-g06-round-pulse', String(roundPulse));

  return {
    phaseId: 'CB-06-G-06',
    livingControlVisualAudioState: true,
    controlState,
    pressureClass,
    audioState,
    audioGestureGuard: true,
    livingControlAudioGestureGuard: true,
    nyarFullMatchSeedDestructionEnd: true,
    localOnly: true,
    noStorage: true,
    noNetwork: true
  };
}

function updateControlVisuals() {
  const playerDominance = clamp((state.genome - STARTING_GENOME) / (PLAYER_WIN_THRESHOLD - STARTING_GENOME), 0, 1);
  const nyarDominance = clamp((STARTING_GENOME - state.genome) / (STARTING_GENOME - NYAR_WIN_THRESHOLD), 0, 1);
  const seedLow = 1 - state.seedIntegrity;

  document.documentElement.style.setProperty('--cyclus-player-control', playerDominance.toFixed(3));
  document.documentElement.style.setProperty('--cyclus-nyar-control', nyarDominance.toFixed(3));
  document.documentElement.style.setProperty('--cyclus-seed-integrity', state.seedIntegrity.toFixed(3));
  document.body.dataset.cyclusControlLeader = playerDominance >= nyarDominance ? 'player' : 'nyar';
  updateLivingControlState();

  if (document.documentElement.dataset.cyclusG06GapDominance === "1") {
    document.documentElement.style.setProperty('--cyclus-floor-player-light', "0");
    document.documentElement.style.setProperty('--cyclus-floor-nyar-light', "0");
    document.documentElement.style.setProperty('--cyclus-floor-seed-loss', "0");
  } else {
    document.documentElement.style.setProperty('--cyclus-floor-player-light', playerDominance.toFixed(3));
    document.documentElement.style.setProperty('--cyclus-floor-nyar-light', nyarDominance.toFixed(3));
    document.documentElement.style.setProperty('--cyclus-floor-seed-loss', seedLow.toFixed(3));
  }

  const grass = document.querySelector('.cyclus-control-grass');
  const leak = document.querySelector('.cyclus-control-leak');
  const dark = document.querySelector('.cyclus-control-dark');
  const cracks = document.querySelector('.cyclus-control-cracks');
  const floorLight = document.querySelector('.cyclus-control-floor-light');
  if (floorLight) {
    floorLight.dataset.leader = playerDominance >= nyarDominance ? 'player' : 'nyar';
    floorLight.style.opacity = String(clamp(Math.max(playerDominance, nyarDominance) * 0.72 + seedLow * 0.18, 0, 0.86));
  }
  if (!grass || !leak || !dark || !cracks) return;

  if (playerDominance > 0.15) {
    grass.style.opacity = clamp(playerDominance * 0.5, 0, 0.5);
    grass.style.filter = `brightness(${0.8 + playerDominance * 0.4})`;
  } else { grass.style.opacity = '0'; }

  if (nyarDominance > 0.12) {
    leak.style.opacity = clamp(nyarDominance * 0.45, 0, 0.45);
    leak.style.filter = `brightness(${0.7 + nyarDominance * 0.6})`;
  } else { leak.style.opacity = '0'; }

  dark.style.opacity = clamp(nyarDominance * 0.6, 0, 0.6);
  cracks.style.opacity = clamp(nyarDominance * 0.55 + seedLow * 0.3, 0, 0.8);
}

function getActiveElementColor() {
  return ELEMENT_COLORS[state.activeElementKey] || '#4CAF50';
}

function getConfirmedElementColor() {
  return ELEMENT_COLORS[state.confirmedElementKey] || ELEMENT_COLORS[state.activeElementKey] || '#4CAF50';
}

function getNyarElementColor() {
  return ELEMENT_COLORS[state.nyarElementKey] || 'rgba(255, 92, 118, .92)';
}

function getShapeSurfaceScale() {
  // CB-06: shape-surface-view.mjs now fits the original geometry into its own viewBox.
  // Keep this function for compatibility with existing contracts, but avoid late DOM scaling
  // that made groups too small or pushed them off-center.
  return 1;
}

function queueSafeVisualCapUpdates() {
  queueCb06G06G5OpaquePaintCapUpdate();
  queueCb06G08bHudOpaqueCapUpdate();
}
function renderApprovedShapeSurface() {

  const host = document.getElementById('hexPlayShapeSurfaceHost');
  if (!host) return null;

  const result = renderShapeSurface(host, {
    shape: state.activeShapeId,
    selectedSlot: state.activeSlotIndex,
    confirmedSlot: state.confirmedSlotIndex,
    nyarSlot: state.nyarSlotIndex,
    playerActivations: state.playerActivations,
    nyarActivations: state.nyarActivations,
    frozen: state.paused || state.terminal || state.phase === PHASES.PLAYER_COMMITTED || state.phase === PHASES.NYAR_RESPONDING,
    elementColor: getConfirmedElementColor(),
    nyarElementColor: getNyarElementColor(),
    surfaceScale: getShapeSurfaceScale(),
    onSlotSelect: (slotIndex) => {
      if (state.paused || state.terminal || (state.phase !== PHASES.PLAYER_TARGET && state.phase !== PHASES.PLAYER_ELEMENT)) return;
      state.activeSlotIndex = slotIndex;
      state.phase = PHASES.PLAYER_ELEMENT;
      renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
      updateStatus(getCopy().targetSelected);
    }
  });

  const surface = host.querySelector('.shape-surface');
  if (surface) {
    surface.dataset.cyclusApprovedOriginalShape = 'true';
    surface.dataset.activeShapeId = String(state.activeShapeId);
    surface.dataset.activeSlotIndex = String(state.activeSlotIndex || '');
    surface.dataset.confirmedSlotIndex = String(state.confirmedSlotIndex || '');
    surface.dataset.nyarSlotIndex = String(state.nyarSlotIndex || '');
    surface.dataset.phase = state.phase;
    surface.dataset.cyclusG06ControlState = getLivingControlState();
    surface.dataset.cyclusG06PressureClass = computePressureClass(state.moveCount);
    surface.dataset.cyclusG06AudioState = getLivingAudioState();
  }

  return result;
}

function getElementDef(key) {
  return CYCLUS_RECOVERED_ELEMENT_DEFS.find((element) => element.key === key) || CYCLUS_RECOVERED_ELEMENT_DEFS[0];
}


function normalizeSlotIndex(slotIndex) {
  const shapeSlots = Math.max(3, state.activeShapeId);
  const parsed = Number(slotIndex);
  if (!Number.isFinite(parsed)) return null;
  const normalized = Math.trunc(parsed);
  if (normalized < 1 || normalized > shapeSlots) return null;
  return normalized;
}

function getOccupiedSlotIndexes() {
  const occupied = new Set();
  for (const activation of [...state.playerActivations, ...state.nyarActivations]) {
    const normalized = normalizeSlotIndex(activation?.slotIndex);
    if (normalized !== null) occupied.add(normalized);
  }
  return occupied;
}

function isSlotOccupied(slotIndex) {
  const normalized = normalizeSlotIndex(slotIndex);
  if (normalized === null) return false;
  return getOccupiedSlotIndexes().has(normalized);
}

function getAvailableNyarSlotIndexes() {
  const shapeSlots = Math.max(3, state.activeShapeId);
  const occupied = getOccupiedSlotIndexes();
  return Array.from({ length: shapeSlots }, (_, index) => index + 1)
    .filter((slotIndex) => !occupied.has(slotIndex));
}

function getOwnedSlotIndexesForPositionAudit(ownerName) {
  const activations = ownerName === 'nyar' ? state.nyarActivations : state.playerActivations;
  return [...new Set((Array.isArray(activations) ? activations : [])
    .map((activation) => normalizeSlotIndex(activation?.slotIndex))
    .filter((slotIndex) => slotIndex !== null))]
    .sort((left, right) => left - right);
}


function normalizeElementKeyForPositionAudit(elementValue) {
  const key = String(elementValue ?? '').trim().toUpperCase();
  return ['H', 'F', 'S', 'C', 'B'].includes(key) ? key : null;
}

function makePositionAuditMove(slotValue, elementValue, source, ownerName) {
  const slotIndex = normalizeSlotIndex(slotValue);
  if (slotIndex === null) return null;
  const ownedSlots = getOwnedSlotIndexesForPositionAudit(ownerName);
  if (!ownedSlots.includes(slotIndex)) return null;
  return {
    slotIndex,
    elementKey: normalizeElementKeyForPositionAudit(elementValue),
    source
  };
}

function getLastOwnedMoveForPositionAudit(ownerName) {
  const owner = ownerName === 'nyar' ? 'nyar' : 'player';

  if (owner === 'player') {
    const confirmedMove = makePositionAuditMove(
      state.confirmedSlotIndex,
      state.confirmedElementKey,
      'current_confirmed_player_slot',
      owner
    );
    if (confirmedMove) return confirmedMove;
  }

  if (owner === 'nyar') {
    const activeNyarMove = makePositionAuditMove(
      state.nyarSlotIndex,
      state.nyarElementKey,
      'current_nyar_runtime_slot',
      owner
    );
    if (activeNyarMove) return activeNyarMove;
  }

  for (let index = state.scoreLedger.length - 1; index >= 0; index -= 1) {
    const entry = state.scoreLedger[index] || {};
    if (String(entry.actor || '').toLowerCase() !== owner) continue;
    const ledgerMove = makePositionAuditMove(
      entry.slotIndex,
      entry.elementKey,
      'score_ledger',
      owner
    );
    if (ledgerMove) return ledgerMove;
  }

  const activations = owner === 'nyar' ? state.nyarActivations : state.playerActivations;
  for (let index = activations.length - 1; index >= 0; index -= 1) {
    const activation = activations[index] || {};
    const activationMove = makePositionAuditMove(
      activation.slotIndex,
      activation.elementKey,
      'visual_activations',
      owner
    );
    if (activationMove) return activationMove;
  }

  return null;
}

function makeOwnedSlotsFallbackMoveForPositionAudit(ownedSlots = [], source = 'owned_slots_fallback') {
  if (!Array.isArray(ownedSlots) || ownedSlots.length === 0) return null;
  for (let index = ownedSlots.length - 1; index >= 0; index -= 1) {
    const slotIndex = normalizeSlotIndex(ownedSlots[index]);
    if (slotIndex !== null) {
      return {
        slotIndex,
        elementKey: null,
        source
      };
    }
  }
  return null;
}

function createNyarPositionAwarenessAudit(candidates = [], topCandidate = null, candidateSlots = null) {
  const availableSlots = Array.isArray(candidateSlots) && candidateSlots.length
    ? candidateSlots
    : getAvailableNyarSlotIndexes();

  const playerOwnedSlots = getOwnedSlotIndexesForPositionAudit('player');
  const nyarOwnedSlots = getOwnedSlotIndexesForPositionAudit('nyar');
  const lastPlayerMove = getLastOwnedMoveForPositionAudit('player')
    || makeOwnedSlotsFallbackMoveForPositionAudit(playerOwnedSlots, 'player_owned_slots_hard_fallback');
  const lastNyarMove = getLastOwnedMoveForPositionAudit('nyar')
    || makeOwnedSlotsFallbackMoveForPositionAudit(nyarOwnedSlots, 'nyar_owned_slots_hard_fallback');

  return createPositionAwarenessAudit({
    shapeId: getGithubLawShapeId(),
    activations: state.githubLawActivations,
    playerOwnedSlots,
    nyarOwnedSlots,
    emptySlots: availableSlots,
    candidates,
    topSlot: topCandidate?.slotIndex ?? null,
    lastPlayerSlot: lastPlayerMove?.slotIndex ?? null,
    lastPlayerElement: lastPlayerMove?.elementKey ?? null,
    lastPlayerSlotSource: lastPlayerMove?.source ?? null,
    lastNyarSlot: lastNyarMove?.slotIndex ?? null,
    lastNyarElement: lastNyarMove?.elementKey ?? null,
    lastNyarSlotSource: lastNyarMove?.source ?? null
  });
}

function coerceNyarMoveToLegalEmptySlot(move) {
  const availableSlots = getAvailableNyarSlotIndexes();
  if (availableSlots.length === 0) return null;

  const preferredSlot = normalizeSlotIndex(move?.slotIndex);
  const slotIndex = preferredSlot !== null && availableSlots.includes(preferredSlot)
    ? preferredSlot
    : availableSlots[(state.roundIndex + state.moveCount) % availableSlots.length];

  return {
    ...(move || {}),
    slotIndex
  };
}

function getPreviewFor(slotIndex, elementKey) {
  return evaluateLegacyHoverPreview({
    shapeId: state.activeShapeId,
    slotIndex,
    elementKey
  });
}

function normalizeNyarAiScoreValue(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function getNyarPressureFromAiScore(aiScore) {
  const score = normalizeNyarAiScoreValue(aiScore);

  if (score >= 9) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}

function isCgtNyarRuntimeFlagEnabled() {
  try {
    const params = new URLSearchParams(window.location.search);
    const legacyOptOut = params.get('legacyNyar') === '1' || params.get('legacyNyar') === 'true' || params.get('cgtNyar') === '0' || params.get('cgtNyar') === 'false';
    return !legacyOptOut;
  } catch (error) {
    return true;
  }
}


function isPositionBlendLiveEnabled() {
  try {
    const params = new URLSearchParams(window.location.search);
    const value = String(params.get('posBlend') ?? '').trim().toLowerCase();
    return !(value === '0' || value === 'false' || value === 'off' || value === 'shadow');
  } catch (error) {
    return true;
  }
}

function isNyarR2LiveBoundedActivationFlagEnabled() {
  try {
    const params = new URLSearchParams(window.location.search);
    const value = String(params.get('nyarR2Live') ?? '').trim().toLowerCase();
    return value === '1' || value === 'true' || value === 'on' || value === 'bounded';
  } catch (error) {
    return false;
  }
}

function sameNyarCandidate(left = {}, right = {}) {
  return Number(left?.slotIndex) === Number(right?.slotIndex) && String(left?.elementKey ?? '') === String(right?.elementKey ?? '');
}

function findRuntimeCandidateByBlend(candidates = [], blendCandidate = null) {
  if (!blendCandidate) return null;
  return (Array.isArray(candidates) ? candidates : []).find((candidate) => sameNyarCandidate(candidate, blendCandidate)) || null;
}

function getRecentPlayerElementKeysForCgtNyar() {
  if (!Array.isArray(state.githubLawActivations)) return [];

  return state.githubLawActivations
    .filter((activation) => String(activation.owner ?? '').toLowerCase() === 'player')
    .map((activation) => activation.elementKey ?? activation.element ?? activation.key)
    .filter(Boolean)
    .slice(-6);
}
const CYCLUS_CGT_NYAR_RUNTIME_RECEIPT = 'CB-06-MATH-02C-default-cgt-nyar-bridge';
const CYCLUS_NYAR_RELATIONAL_CLOSURE_AUDIT_RECEIPT = 'CB-06-NYAR-R2E-live-flag-outcome-comparison';

function createNyarR2EOutcomeReceiptBridge(details = {}) {
  const source = details?.relationalCoreConsolidationAudit
    || details?.relationalClosureAudit
    || details
    || {};
  const outcomeComparisonSnapshot = source.outcomeComparisonSnapshot
    || source.effectProofSnapshot
    || null;
  const outcomeComparisonMatrixSnapshot = source.outcomeComparisonMatrixSnapshot
    || source.effectProofMatrixSnapshot
    || null;

  return {
    outcomeComparisonSnapshot,
    effectProofSnapshot: outcomeComparisonSnapshot,
    outcomeComparisonMatrixSnapshot,
    effectProofMatrixSnapshot: outcomeComparisonMatrixSnapshot,
    outcomeComparisonScenarioCount: outcomeComparisonMatrixSnapshot?.scenarioCount ?? source.outcomeComparisonScenarioCount ?? null,
    outcomeComparisonActivationAppliedCount: outcomeComparisonMatrixSnapshot?.activationAppliedCount ?? source.outcomeComparisonActivationAppliedCount ?? null,
    outcomeComparisonImprovedCount: outcomeComparisonMatrixSnapshot?.improvedCount ?? source.outcomeComparisonImprovedCount ?? null,
    outcomeComparisonHarmedCount: outcomeComparisonMatrixSnapshot?.harmedCount ?? source.outcomeComparisonHarmedCount ?? null,
    outcomeComparisonNeutralOrBlockedCount: outcomeComparisonMatrixSnapshot?.neutralOrBlockedCount ?? source.outcomeComparisonNeutralOrBlockedCount ?? null,
    outcomeComparisonFailedExpectationCount: outcomeComparisonMatrixSnapshot?.failedExpectationCount ?? source.outcomeComparisonFailedExpectationCount ?? null,
    outcomeComparisonPass: outcomeComparisonMatrixSnapshot?.outcomeComparisonPass ?? source.outcomeComparisonPass ?? null,
    appliedRelationalOutcomeDelta: outcomeComparisonSnapshot?.appliedRelationalOutcomeDelta ?? source.appliedRelationalOutcomeDelta ?? null,
    potentialRelationalOutcomeDelta: outcomeComparisonSnapshot?.potentialRelationalOutcomeDelta ?? source.potentialRelationalOutcomeDelta ?? null,
    relationalOutcomeEffectClass: outcomeComparisonSnapshot?.effectClass ?? source.relationalOutcomeEffectClass ?? null
  };
}

function writeNyarRelationalClosureAuditReceipt(details = {}) {
  try {
    const outcomeBridge = createNyarR2EOutcomeReceiptBridge(details);
    const receipt = {
      phaseId: CYCLUS_NYAR_RELATIONAL_CLOSURE_AUDIT_RECEIPT,
      enabled: true,
      auditOnly: true,
      href: window.location.href,
      timestamp: new Date().toISOString(),
      ...details,
      ...outcomeBridge,
      phaseId: CYCLUS_NYAR_RELATIONAL_CLOSURE_AUDIT_RECEIPT,
      auditOnly: true
    };

    window.__CYCLUS_NYAR_RELATIONAL_CLOSURE_AUDIT_RECEIPT__ = receipt;
    window.__CYCLUS_NYAR_RELATIONAL_CORE_CONSOLIDATION_RECEIPT__ = receipt;
    document.documentElement.dataset.nyarRelationalClosureAudit = '1';
    document.documentElement.dataset.nyarRelationalCoreConsolidation = '1';

    return receipt;
  } catch (error) {
    return null;
  }
}

function writeCgtNyarRuntimeReceipt(details = {}) {
  try {
    const outcomeBridge = createNyarR2EOutcomeReceiptBridge(details);
    const receipt = {
      phaseId: CYCLUS_CGT_NYAR_RUNTIME_RECEIPT,
      enabled: isCgtNyarRuntimeFlagEnabled(),
      href: window.location.href,
      timestamp: new Date().toISOString(),
      ...details,
      ...outcomeBridge,
      relationalCoreOutcomeComparisonPass: outcomeBridge.outcomeComparisonPass,
      relationalCoreOutcomeImprovedCount: outcomeBridge.outcomeComparisonImprovedCount,
      relationalCoreOutcomeHarmedCount: outcomeBridge.outcomeComparisonHarmedCount,
      relationalCoreAppliedOutcomeDelta: outcomeBridge.appliedRelationalOutcomeDelta,
      relationalCorePotentialOutcomeDelta: outcomeBridge.potentialRelationalOutcomeDelta,
      relationalCoreOutcomeEffectClass: outcomeBridge.relationalOutcomeEffectClass
    };

    window.__CYCLUS_CGT_NYAR_RUNTIME_RECEIPT__ = receipt;
    document.documentElement.dataset.cgtNyarRuntime = receipt.enabled ? '1' : '0';

    if (receipt.cgtNyarPredictive) {
      document.documentElement.dataset.cgtNyarPredictive = '1';
    } else {
      delete document.documentElement.dataset.cgtNyarPredictive;
    }

    return receipt;
  } catch (error) {
    return null;
  }
}
function createNyarTacticalMoveFromCandidate(candidate, noteKey = 'nyarContestsImprint') {
  if (!candidate) return null;

  return {
    elementKey: candidate.elementKey,
    slotIndex: candidate.slotIndex,
    gain: Math.max(1, Math.round(Math.abs(normalizeNyarAiScoreValue(candidate.aiScore)))),
    pressure: getNyarPressureFromAiScore(candidate.aiScore),
    noteKey,
    aiScore: normalizeNyarAiScoreValue(candidate.aiScore),
    tacticalSource: 'github_law_evaluate_ai_move',
    cgtNyarPredictive: Boolean(candidate.cgtNyar),
    cgtNyarTacticalSource: candidate.cgtNyar ? 'cgt_nyar_predictive_adapter' : null,
    predictiveScore: Number.isFinite(candidate.predictiveScore) ? candidate.predictiveScore : null
  };
}

function getBestNyarTacticalMove({ candidateSlots = null, noteKey = 'nyarContestsImprint' } = {}) {
  const slots = Array.isArray(candidateSlots) && candidateSlots.length
    ? candidateSlots
    : getAvailableNyarSlotIndexes();

  if (!slots.length) return null;

  try {
    const cgtNyarPredictive = isCgtNyarRuntimeFlagEnabled();
    const candidates = cgtNyarPredictive
      ? evaluateRuntimeAiCandidatesWithCgtNyar({
        shape: getGithubLawShapeId(),
        level: getGithubLawLevel(),
        activations: state.githubLawActivations,
        candidateSlots: slots,
        elementCandidates: ['H', 'F', 'S', 'C', 'B'],
        difficulty: 0.6,
        recentPlayerElements: getRecentPlayerElementKeysForCgtNyar()
      })
      : evaluateRuntimeAiCandidates({
        shape: getGithubLawShapeId(),
        level: getGithubLawLevel(),
        activations: state.githubLawActivations,
        candidateSlots: slots,
        elementCandidates: ['H', 'F', 'S', 'C', 'B'],
        difficulty: 0.6
      });

    const topCandidate = candidates[0];
    const rawPositionAwareness = createNyarPositionAwarenessAudit(candidates, topCandidate, slots);
    const positionBlendLiveEnabled = isPositionBlendLiveEnabled();
    const positionBlend = createLiveBoundedPositionBlend({
      candidates,
      positionAwareness: rawPositionAwareness,
      cap: 0.14,
      minScore: 0.1,
      maxPredictiveGap: 0.14,
      minShadowGain: 0.03,
      minLivePositionScore: 0.18,
      enabled: positionBlendLiveEnabled,
      optOut: !positionBlendLiveEnabled
    });
    const positionAwareness = {
      ...rawPositionAwareness,
      positionBlend,
      shadowPositionBlend: positionBlend
    };
    const positionByCandidateKey = new Map((positionAwareness.candidateAudits || [])
      .map((audit) => [`${audit.slotIndex}:${audit.elementKey}`, audit]));
    const positionBlendByCandidateKey = new Map((positionBlend.candidateBlends || [])
      .map((blend) => [`${blend.slotIndex}:${blend.elementKey}`, blend]));
    const selectedCandidate = findRuntimeCandidateByBlend(candidates, positionBlend.selectedCandidate) || topCandidate;
    const selectedPositionBlend = positionBlendByCandidateKey.get(`${selectedCandidate?.slotIndex}:${selectedCandidate?.elementKey}`) || null;
    const nyarR2LiveBoundedActivationFlag = isNyarR2LiveBoundedActivationFlagEnabled();
    const nyarR2DefaultCandidateFlag =
      new URLSearchParams(window.location.search).get('nyarR2DefaultCandidate') === '1';
    const relationalClosureAudit = createNyarRelationalClosureAudit({
      shapeId: getGithubLawShapeId(),
      activations: state.githubLawActivations,
      playerOwnedSlots: getOwnedSlotIndexesForPositionAudit('player'),
      nyarOwnedSlots: getOwnedSlotIndexesForPositionAudit('nyar'),
      emptySlots: slots,
      candidates,
      originalTopCandidate: selectedCandidate,
      includeOutcomeComparisonMatrixSnapshot: true,
      liveBoundedActivationFlag: nyarR2LiveBoundedActivationFlag,
      defaultCandidateActivationFlag: nyarR2DefaultCandidateFlag
    });
    const relationalActivationCandidateEnabled = Boolean(
      relationalClosureAudit.readyForLiveBounded || relationalClosureAudit.defaultCandidateEnabled
    );
    const relationalBoundedCandidate = relationalActivationCandidateEnabled
      ? findRuntimeCandidateByBlend(candidates, relationalClosureAudit.boundedRelationalCandidate)
      : null;
    const finalSelectedCandidate = relationalBoundedCandidate || selectedCandidate;
    const selectedPositionBlendFinal = positionBlendByCandidateKey.get(`${finalSelectedCandidate?.slotIndex}:${finalSelectedCandidate?.elementKey}`) || null;
    writeNyarRelationalClosureAuditReceipt(relationalClosureAudit);

    writeCgtNyarRuntimeReceipt({
      candidateCount: candidates.length,
      topElement: finalSelectedCandidate?.elementKey ?? null,
      topSlot: finalSelectedCandidate?.slotIndex ?? null,
      originalTopElement: topCandidate?.elementKey ?? null,
      originalTopSlot: topCandidate?.slotIndex ?? null,
      cgtBaselineElement: selectedCandidate?.elementKey ?? null,
      cgtBaselineSlot: selectedCandidate?.slotIndex ?? null,
      liveBoundedActivationFlag: nyarR2LiveBoundedActivationFlag,
      liveBoundedActivationApplied: Boolean(relationalClosureAudit.liveBoundedActivationEnabled),
      liveBoundedActivationSource: relationalClosureAudit.liveBoundedActivationEnabled ? 'r2d_three_gate_bounded_candidate' : 'current_cgt_or_position_blend',
      defaultCandidateFlag: relationalClosureAudit.defaultCandidateFlag,
      defaultCandidateEnabled: relationalClosureAudit.defaultCandidateEnabled,
      defaultCandidateApplied: relationalClosureAudit.defaultCandidateApplied,
      defaultCandidateSource: relationalClosureAudit.defaultCandidateSource,
      defaultCandidateDecisionSignature: relationalClosureAudit.defaultCandidateDecisionSignature,
      defaultCandidateOutcomeEffectClass: relationalClosureAudit.defaultCandidateOutcomeEffectClass,
      defaultCandidateAppliedDelta: relationalClosureAudit.defaultCandidateAppliedDelta,
      defaultCandidateGlobalActivationStillFalse: relationalClosureAudit.defaultCandidateGlobalActivationStillFalse,
      effectiveDecisionSource: relationalClosureAudit.effectiveDecisionSource,
      effectiveDecisionSignature: relationalClosureAudit.effectiveDecisionSignature,
      selectedByPositionBlend: Boolean(positionBlend.blendAppliedToDecision),
      selectedPositionAdjustedScore: selectedPositionBlendFinal?.positionAdjustedScore ?? selectedPositionBlend?.positionAdjustedScore ?? null,
      aiScore: Number.isFinite(finalSelectedCandidate?.aiScore) ? finalSelectedCandidate.aiScore : null,
      predictiveScore: Number.isFinite(finalSelectedCandidate?.predictiveScore) ? finalSelectedCandidate.predictiveScore : null,
      cgtNyarPredictive: Boolean(finalSelectedCandidate?.cgtNyar),
      cgtNyarTacticalSource: finalSelectedCandidate?.cgtNyar ? 'cgt_nyar_predictive_adapter' : null,
      positionAwareness,
      positionBlend,
      shadowPositionBlend: positionBlend,
      positionBlendPhaseId: positionBlend.phaseId,
      wouldPositionChange: positionBlend.wouldPositionChange,
      positionBlendMode: positionBlend.mode,
      positionBlendAppliedToDecision: Boolean(positionBlend.blendAppliedToDecision),
      relationalClosureAudit,
      relationalCoreConsolidationAudit: relationalClosureAudit,
      relationalClosureAuditPhaseId: relationalClosureAudit.phaseId,
      relationalCoreConsolidationPhaseId: relationalClosureAudit.phaseId,
      relationalClosureWouldChangeDecision: relationalClosureAudit.wouldChangeDecision,
      relationalCoreRawWouldChangeDecision: relationalClosureAudit.rawWouldChangeDecision,
      relationalCoreReadyForBoundedLiveCandidate: relationalClosureAudit.readyForBoundedLiveCandidate,
      relationalCoreReadyForLiveBounded: relationalClosureAudit.readyForLiveBounded,
      relationalCoreLiveBoundedActivationFlag: relationalClosureAudit.liveBoundedActivationFlag,
      relationalCoreLiveBoundedActivationEnabled: relationalClosureAudit.liveBoundedActivationEnabled,
      relationalCoreLiveBoundedDecisionSignature: relationalClosureAudit.liveBoundedDecisionSignature,
      relationalCoreSelectedCandidateChanged: relationalClosureAudit.selectedCandidateUnchanged === false,
      relationalCoreOutcomeComparisonPass: relationalClosureAudit.outcomeComparisonPass,
      relationalCoreOutcomeImprovedCount: relationalClosureAudit.outcomeComparisonImprovedCount,
      relationalCoreOutcomeHarmedCount: relationalClosureAudit.outcomeComparisonHarmedCount,
      relationalCoreAppliedOutcomeDelta: relationalClosureAudit.appliedRelationalOutcomeDelta,
      relationalCorePotentialOutcomeDelta: relationalClosureAudit.potentialRelationalOutcomeDelta,
      relationalCoreOutcomeEffectClass: relationalClosureAudit.relationalOutcomeEffectClass,
      relationalCoreTopElement: relationalClosureAudit.relationalTopCandidate?.elementKey ?? null,
      relationalCoreTopSlot: relationalClosureAudit.relationalTopCandidate?.slotIndex ?? null,
      relationalCoreBoundedElement: relationalClosureAudit.boundedRelationalCandidate?.elementKey ?? null,
      relationalCoreBoundedSlot: relationalClosureAudit.boundedRelationalCandidate?.slotIndex ?? null,
      relationalClosureTopElement: relationalClosureAudit.relationalTopCandidate?.elementKey ?? null,
      relationalClosureTopSlot: relationalClosureAudit.relationalTopCandidate?.slotIndex ?? null,
      fullCandidateOrder: candidates.map((candidate) => {
        const positionAudit = positionByCandidateKey.get(`${candidate.slotIndex}:${candidate.elementKey}`) || null;
        const positionBlendAudit = positionBlendByCandidateKey.get(`${candidate.slotIndex}:${candidate.elementKey}`) || null;
        return {
          mediationScore: Number.isFinite(candidate.cgtNyar?.mediationScore) ? candidate.cgtNyar.mediationScore : null,
          mediationGate: Number.isFinite(candidate.cgtNyar?.mediationGate) ? candidate.cgtNyar.mediationGate : null,
          collapseMediationGuard: Number.isFinite(candidate.cgtNyar?.collapseMediationGuard) ? candidate.cgtNyar.collapseMediationGuard : null,
          recoveryMediationGuard: Number.isFinite(candidate.cgtNyar?.recoveryMediationGuard) ? candidate.cgtNyar.recoveryMediationGuard : null,
          roleSpecificMediationGate: Number.isFinite(candidate.cgtNyar?.roleSpecificMediationGate) ? candidate.cgtNyar.roleSpecificMediationGate : null,
          effectiveMediationScore: Number.isFinite(candidate.cgtNyar?.effectiveMediationScore) ? candidate.cgtNyar.effectiveMediationScore : null,
          mediationCenter: candidate.cgtNyar?.mediation?.centerElement ?? null,
          mediationMatched: candidate.cgtNyar?.mediation?.matched === true,
          elementKey: candidate.elementKey,
          slotIndex: candidate.slotIndex,
          aiScore: Number.isFinite(candidate.aiScore) ? candidate.aiScore : null,
          predictiveScore: Number.isFinite(candidate.predictiveScore) ? candidate.predictiveScore : null,
          cgtNyarPredictive: Boolean(candidate.cgtNyar),
          positionScore: positionAudit?.positionScore ?? null,
          positionReasons: positionAudit?.positionReasons ?? [],
          positionBoost: positionBlendAudit?.positionBoost ?? 0,
          positionAdjustedScore: positionBlendAudit?.positionAdjustedScore ?? null,
          positionBlendEligible: positionBlendAudit?.positionBlendEligible ?? false,
          positionBlendReasons: positionBlendAudit?.positionBlendReasons ?? [],
          wouldBePositionTop: positionBlend.shadowTopCandidate
            ? positionBlend.shadowTopCandidate.slotIndex === candidate.slotIndex && positionBlend.shadowTopCandidate.elementKey === candidate.elementKey
            : false,
          selectedByPositionBlend: Boolean(positionBlend.blendAppliedToDecision && selectedCandidate && selectedCandidate.slotIndex === candidate.slotIndex && selectedCandidate.elementKey === candidate.elementKey),
          positionAdjusted: Boolean(positionBlend.blendAppliedToDecision && selectedCandidate && selectedCandidate.slotIndex === candidate.slotIndex && selectedCandidate.elementKey === candidate.elementKey),
          distanceToLastPlayerSlot: positionAudit?.distanceToLastPlayerSlot ?? null,
          adjacentToLastPlayerSlot: positionAudit?.adjacentToLastPlayerSlot ?? null,
          lastPlayerSlot: positionAudit?.lastPlayerSlot ?? null,
          lastPlayerElement: positionAudit?.lastPlayerElement ?? null,
          lastPlayerSlotSource: positionAudit?.lastPlayerSlotSource ?? null,
          distanceToLastNyarSlot: positionAudit?.distanceToLastNyarSlot ?? null,
          lastNyarSlot: positionAudit?.lastNyarSlot ?? null,
          lastNyarElement: positionAudit?.lastNyarElement ?? null,
          lastNyarSlotSource: positionAudit?.lastNyarSlotSource ?? null,
          adjacentToPlayer: positionAudit?.adjacentToPlayer ?? null,
          adjacentToNyar: positionAudit?.adjacentToNyar ?? null,
          blocksPlayerExpansion: positionAudit?.blocksPlayerExpansion ?? null,
          extendsNyarStructure: positionAudit?.extendsNyarStructure ?? null,
          contestsHotZone: positionAudit?.contestsHotZone ?? null
        };
      }),
      candidateOrder: candidates.slice(0, 5).map((candidate) => {
        const positionAudit = positionByCandidateKey.get(`${candidate.slotIndex}:${candidate.elementKey}`) || null;
        const positionBlendAudit = positionBlendByCandidateKey.get(`${candidate.slotIndex}:${candidate.elementKey}`) || null;
        return {
          mediationScore: Number.isFinite(candidate.cgtNyar?.mediationScore) ? candidate.cgtNyar.mediationScore : null,
          mediationGate: Number.isFinite(candidate.cgtNyar?.mediationGate) ? candidate.cgtNyar.mediationGate : null,
          collapseMediationGuard: Number.isFinite(candidate.cgtNyar?.collapseMediationGuard) ? candidate.cgtNyar.collapseMediationGuard : null,
          recoveryMediationGuard: Number.isFinite(candidate.cgtNyar?.recoveryMediationGuard) ? candidate.cgtNyar.recoveryMediationGuard : null,
          roleSpecificMediationGate: Number.isFinite(candidate.cgtNyar?.roleSpecificMediationGate) ? candidate.cgtNyar.roleSpecificMediationGate : null,
          effectiveMediationScore: Number.isFinite(candidate.cgtNyar?.effectiveMediationScore) ? candidate.cgtNyar.effectiveMediationScore : null,
          mediationCenter: candidate.cgtNyar?.mediation?.centerElement ?? null,
          mediationMatched: candidate.cgtNyar?.mediation?.matched === true,
          elementKey: candidate.elementKey,
          slotIndex: candidate.slotIndex,
          aiScore: Number.isFinite(candidate.aiScore) ? candidate.aiScore : null,
          predictiveScore: Number.isFinite(candidate.predictiveScore) ? candidate.predictiveScore : null,
          cgtNyarPredictive: Boolean(candidate.cgtNyar),
          positionScore: positionAudit?.positionScore ?? null,
          positionReasons: positionAudit?.positionReasons ?? [],
          positionBoost: positionBlendAudit?.positionBoost ?? 0,
          positionAdjustedScore: positionBlendAudit?.positionAdjustedScore ?? null,
          positionBlendEligible: positionBlendAudit?.positionBlendEligible ?? false,
          positionBlendReasons: positionBlendAudit?.positionBlendReasons ?? [],
          wouldBePositionTop: positionBlend.shadowTopCandidate
            ? positionBlend.shadowTopCandidate.slotIndex === candidate.slotIndex && positionBlend.shadowTopCandidate.elementKey === candidate.elementKey
            : false,
          selectedByPositionBlend: Boolean(positionBlend.blendAppliedToDecision && selectedCandidate && selectedCandidate.slotIndex === candidate.slotIndex && selectedCandidate.elementKey === candidate.elementKey),
          positionAdjusted: Boolean(positionBlend.blendAppliedToDecision && selectedCandidate && selectedCandidate.slotIndex === candidate.slotIndex && selectedCandidate.elementKey === candidate.elementKey),
          distanceToLastPlayerSlot: positionAudit?.distanceToLastPlayerSlot ?? null,
          adjacentToLastPlayerSlot: positionAudit?.adjacentToLastPlayerSlot ?? null,
          lastPlayerSlot: positionAudit?.lastPlayerSlot ?? null,
          lastPlayerElement: positionAudit?.lastPlayerElement ?? null,
          lastPlayerSlotSource: positionAudit?.lastPlayerSlotSource ?? null,
          distanceToLastNyarSlot: positionAudit?.distanceToLastNyarSlot ?? null,
          lastNyarSlot: positionAudit?.lastNyarSlot ?? null,
          lastNyarElement: positionAudit?.lastNyarElement ?? null,
          lastNyarSlotSource: positionAudit?.lastNyarSlotSource ?? null,
          adjacentToPlayer: positionAudit?.adjacentToPlayer ?? null,
          adjacentToNyar: positionAudit?.adjacentToNyar ?? null,
          blocksPlayerExpansion: positionAudit?.blocksPlayerExpansion ?? null,
          extendsNyarStructure: positionAudit?.extendsNyarStructure ?? null,
          contestsHotZone: positionAudit?.contestsHotZone ?? null
        };
      })
    });

    return createNyarTacticalMoveFromCandidate(finalSelectedCandidate, noteKey);
  } catch (error) {
    writeCgtNyarRuntimeReceipt({
      failed: true,
      error: String(error?.message ?? error)
    });
    console.warn('[CB-06-G-03 NYAR AI CANDIDATE FAILED]', error);
    return null;
  }
}


function getLegacyNyarCounterMoveFallback(preview) {
  const shapeSlots = Math.max(3, state.activeShapeId);
  const slotIndex = ((state.activeSlotIndex || 1) % shapeSlots) + 1;
  if (!preview) {
    return { elementKey: 'C', slotIndex, gain: 2, pressure: 'medium', noteKey: 'nyarPressesSeed' };
  }
  if (preview.level === 'risky') {
    return { elementKey: 'S', slotIndex, gain: 8, pressure: 'high', noteKey: 'nyarWidensFracture' };
  }
  if (preview.projectedWinner === 'system_pressure') {
    return { elementKey: 'C', slotIndex, gain: 6, pressure: 'medium', noteKey: 'nyarContestsImprint' };
  }
  if (preview.level === 'excellent') {
    return { elementKey: 'B', slotIndex, gain: 2, pressure: 'low', noteKey: 'nyarRedirectsPressure' };
  }
  return { elementKey: 'F', slotIndex, gain: 4, pressure: 'medium', noteKey: 'nyarMirrorsRhythm' };
}

function getNyarCounterMove(preview) {
  const tacticalMove = getBestNyarTacticalMove({
    candidateSlots: getAvailableNyarSlotIndexes(),
    noteKey: preview?.level === 'risky' ? 'nyarWidensFracture' : 'nyarContestsImprint'
  });

  return tacticalMove || getLegacyNyarCounterMoveFallback(preview);
}


function getLegacyNyarOpeningMoveFallback() {
  const shapeSlots = Math.max(3, state.activeShapeId);
  const slotIndex = ((state.roundIndex + state.nyarScore + state.moveCount) % shapeSlots) + 1;
  const elementKey = ['C', 'F', 'S', 'B'][(state.roundIndex + state.nyarScore) % 4];
  return { elementKey, slotIndex, gain: 5, pressure: 'medium', noteKey: 'nyarOpensShape' };
}

function getNyarOpeningMove() {
  const tacticalMove = getBestNyarTacticalMove({
    candidateSlots: getAvailableNyarSlotIndexes(),
    noteKey: 'nyarOpensShape'
  });

  return tacticalMove || getLegacyNyarOpeningMoveFallback();
}


function resolveNextStarter(roundIndex, lastRoundEndedBy) {
  if (roundIndex <= 1) return 'player';
  if (roundIndex === 2) return 'nyar';
  return lastRoundEndedBy === 'player' ? 'nyar' : 'player';
}

function isCurrentShapeFullyOccupied() {
  const shapeSlots = Math.max(3, state.activeShapeId);
  return getOccupiedSlotIndexes().size >= shapeSlots;
}

function normalizeGithubLawScoreValue(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function getGithubLawShapeId() {
  return Math.max(3, Number.parseInt(String(state.activeShapeId || 3), 10) || 3);
}

function getGithubLawLevel() {
  return Math.max(1, Number.parseInt(String(state.roundIndex || 1), 10) || 1);
}

function evaluateCurrentGithubLawLayer() {
  const result = evaluateRuntimeLayer({
    shape: getGithubLawShapeId(),
    level: getGithubLawLevel(),
    activations: state.githubLawActivations
  });

  state.githubLawLayerScore = result.layerScore;
  return result.layerScore;
}

function resetGithubLawRoundState() {
  state.githubLawActivations = [];
  state.githubLawLayerScore = null;
  state.githubLawLastPreview = null;
  evaluateCurrentGithubLawLayer();
}

function getGithubLawPreviewDelta(previewResult, owner) {
  const preview = previewResult?.preview || {};
  const before = preview.before || {};
  const after = preview.after || {};

  if (owner === 'nyar') {
    return normalizeGithubLawScoreValue(
      preview.deltaSystem ?? after.systemScore - before.systemScore
    );
  }

  return normalizeGithubLawScoreValue(
    preview.deltaPlayer ?? after.playerScore - before.playerScore
  );
}

function calculateGithubLawActivationGain(slotIndex, elementKey, owner) {
  const previewResult = previewRuntimePlacement({
    shape: getGithubLawShapeId(),
    level: getGithubLawLevel(),
    activations: state.githubLawActivations,
    slotIndex,
    elementKey,
    owner
  });

  state.githubLawLastPreview = previewResult;

  const delta = getGithubLawPreviewDelta(previewResult, owner);
  return Math.max(0, Math.round(delta * 100) / 100);
}

function commitGithubLawActivation({ slotIndex, elementKey, owner }) {
  state.githubLawActivations.push({
    slotIndex,
    elementKey,
    owner,
    charge: owner === 'nyar' ? 0.75 : 0.85
  });

  return evaluateCurrentGithubLawLayer();
}

function syncRoundScoresFromGithubLaw(layerScore = state.githubLawLayerScore) {
  if (!layerScore) return;

  state.playerScore = normalizeGithubLawScoreValue(layerScore.playerScore);
  state.nyarScore = normalizeGithubLawScoreValue(layerScore.systemScore);
}

function resolveRoundWinnerFromLayerScores() {
  const layerScore = state.githubLawLayerScore || evaluateCurrentGithubLawLayer();

  if (layerScore && Number.isFinite(Number(layerScore.margin))) {
    if (layerScore.margin > 0) return 'player';
    if (layerScore.margin < 0) return 'nyar';
  }

  return state.playerScore >= state.nyarScore ? 'player' : 'nyar';
}

function finalizeRoundAndScheduleResults(endedBy, reason = 'roundComplete') {
  if (!state.terminal) {
    state.phase = PHASES.TERMINAL;
    state.terminal = true;
  }

  if (!state.terminalWinner) {
    state.terminalWinner = resolveRoundWinnerFromLayerScores();
  }

  state.lastRoundEndedBy = endedBy;

  freezeTerminalMatchScoreForHud(endedBy);

  state.pendingNyarCounterMove = null;
  state.pendingNyarDueAt = null;
  state.pendingNyarRemainingMs = null;
  removeSamePageResultsOverlay();
  window.clearTimeout(state.nyarAutoHandle);
  state.nyarAutoHandle = null;

  updateControlVisuals();
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  updateStatus(state.terminalWinner === 'player' ? getCopy().playerVictory : getCopy().nyarVictory);
  cueOutcome(state.terminalWinner);

  window.clearTimeout(state.autoResultHandle);
  state.autoResultHandle = window.setTimeout(() => goToResults(reason), RESULT_REDIRECT_DELAY_MS);

  return true;
}

function resolveRoundCompleteByOccupancyIfNeeded(endedBy) {
  if (!isCurrentShapeFullyOccupied()) return false;
  return finalizeRoundAndScheduleResults(endedBy, 'shapeFilled');
}

function createTerminalRoundResultForMatchScore(endedBy) {
  const winner = state.terminalWinner;
  const loser = winner === 'player' ? 'nyar' : 'player';

  return {
    resultId: `hex_play_round_${state.roundIndex}_${winner}_${endedBy || 'unknown'}`,
    round: state.roundIndex,
    winner,
    loser,
    roundSwing: 8,
    resultFrozen: true
  };
}

function freezeTerminalMatchScoreForHud(endedBy) {
  if (!state.terminal || !state.terminalWinner || !state.matchScore) return null;

  try {
    state.matchScore = applyRoundSwingOnce(
      state.matchScore,
      createTerminalRoundResultForMatchScore(endedBy)
    );

    updateScores({ reason: 'round_score_frozen' });

    return state.matchScore;
  } catch (error) {
    console.warn('[CB-06-F-08C MATCH SCORE FREEZE FAILED]', error);
    updateScores({ reason: 'round_score_freeze_failed' });
    return state.matchScore;
  }
}

function resolveTerminalIfNeeded(endedBy) {
  if (state.genome >= PLAYER_WIN_THRESHOLD) {
    state.phase = PHASES.TERMINAL;
    state.terminal = true;
    state.terminalWinner = 'player';
  } else if (state.genome <= NYAR_WIN_THRESHOLD || state.seedIntegrity <= 0) {
    state.phase = PHASES.TERMINAL;
    state.terminal = true;
    state.terminalWinner = 'nyar';
  }

  if (!state.terminal) return false;

  return finalizeRoundAndScheduleResults(endedBy, 'gameResolved');
}

function pulseElementButton(elementKey) {
  for (const button of document.querySelectorAll('.cyclus-recovered-element-btn')) {
    button.dataset.active = String(button.dataset.elementKey === elementKey);
  }
}

function activatePlayerElement(detail) {
  if (state.paused || state.terminal || state.phase !== PHASES.PLAYER_ELEMENT) return;
  window.clearTimeout(state.nyarAutoHandle);
  state.nyarAutoHandle = null;
  state.pendingNyarDueAt = null;
  state.pendingNyarRemainingMs = null;
  if (!state.activeSlotIndex) {
    updateStatus(getCopy().chooseTarget);
    return;
  }

  if (isSlotOccupied(state.activeSlotIndex)) {
    state.activeSlotIndex = null;
    updateStatus(getCopy().chooseTarget);
    updateControlVisuals();
    renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
    return;
  }

  if (state.firstMoveTime === null) state.firstMoveTime = state.secondsElapsed;

  state.activeElementKey = detail.key;
  state.confirmedElementKey = detail.key;
  state.confirmedSlotIndex = state.activeSlotIndex;
  state.playerActivations = [
    ...state.playerActivations.filter((activation) => activation.slotIndex !== state.activeSlotIndex),
    { slotIndex: state.activeSlotIndex, elementKey: detail.key, color: detail.color }
  ];
  state.phase = PHASES.PLAYER_COMMITTED;
  state.moveCount += 1;
  pulseElementButton(detail.key);

  const card = createCard({ element: detail.name, shape: state.activeShapeId });
  const outcome = evaluateInteraction({
    card,
    selectedShape: state.activeShapeId,
    pressureClass: computePressureClass(state.moveCount),
    recentPattern: readNyarPattern(state.moveCount)
  });
  const playerGain = calculateGithubLawActivationGain(state.confirmedSlotIndex, detail.key, 'player');
  const preview = getPreviewFor(state.confirmedSlotIndex, detail.key);
  const nyarMove = coerceNyarMoveToLegalEmptySlot(getNyarCounterMove(preview));

  state.playerScore += playerGain;
  const playerLayerScore = commitGithubLawActivation({
    slotIndex: state.confirmedSlotIndex,
    elementKey: detail.key,
    owner: 'player'
  });
  syncRoundScoresFromGithubLaw(playerLayerScore);
  state.lastScoringActor = 'player';
  state.scoreLedger.push({ actor: 'player', slotIndex: state.confirmedSlotIndex, elementKey: detail.key, gain: playerGain, move: state.moveCount });
  state.pendingNyarCounterMove = nyarMove;
  state.genome = clamp(state.genome + genomeDeltaForOutcome(outcome.outcomeType), NYAR_WIN_THRESHOLD, PLAYER_WIN_THRESHOLD);
  state.seedIntegrity = clamp(state.seedIntegrity + seedDeltaForOutcome(outcome.outcomeType), 0, 1);
  updateScores({ reason: 'player_activation' });
  updateElementLabel(detail.name);
  updateControlVisuals();
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  updateStatus(getCopy().playerCommitted);
  cueControl('player');

  if (resolveTerminalIfNeeded('player')) return;
  if (resolveRoundCompleteByOccupancyIfNeeded('player')) return;

  state.phase = PHASES.NYAR_RESPONDING;
  window.clearTimeout(state.nyarAutoHandle);
  state.pendingNyarRemainingMs = 620;
  state.pendingNyarDueAt = Date.now() + state.pendingNyarRemainingMs;
  state.nyarAutoHandle = window.setTimeout(() => runNyarAutomaticTurn('counterplay'), state.pendingNyarRemainingMs);
}

function genomeDeltaForOutcome(outcomeType) {
  const deltas = { victory: 0.050, recovery: 0.030, warning: 0.010, chaos: -0.020, defeat: -0.040, neutral: 0 };
  return deltas[outcomeType] ?? 0;
}

function seedDeltaForOutcome(outcomeType) {
  const deltas = { victory: 0.020, recovery: 0.010, warning: 0, chaos: -0.030, defeat: -0.050, neutral: -0.010 };
  return deltas[outcomeType] ?? 0;
}

function computePressureClass(moveCount) {
  if (moveCount <= 3) return 'none';
  if (moveCount <= 6) return 'low';
  if (moveCount <= 10) return 'medium';
  if (moveCount <= 15) return 'high';
  return 'critical';
}

function readNyarPattern(moveCount) {
  if (moveCount <= 2) return 'balanced_player';
  if (moveCount <= 5) return 'frequency_looping';
  if (moveCount <= 8) return 'under_pressure';
  return 'chaos_leaning';
}

function runNyarAutomaticTurn(reason = 'turnStart') {
  if (state.terminal) return;
  if (reason !== 'turnStart' && state.phase !== PHASES.NYAR_RESPONDING) return;
  if (reason === 'counterplay' && !state.pendingNyarCounterMove) return;
  if (state.paused) {
    window.clearTimeout(state.nyarAutoHandle);
    if (state.pendingNyarDueAt) {
      state.pendingNyarRemainingMs = Math.max(120, state.pendingNyarDueAt - Date.now());
    }
    state.nyarAutoHandle = null;
    return;
  }

  window.clearTimeout(state.nyarAutoHandle);
  state.nyarAutoHandle = null;
  state.pendingNyarDueAt = null;
  state.pendingNyarRemainingMs = null;
  const legacyMove = reason === 'turnStart' ? getNyarOpeningMove() : state.pendingNyarCounterMove;
  const move = coerceNyarMoveToLegalEmptySlot(legacyMove);
  if (!move) {
    state.pendingNyarCounterMove = null;
    state.activeSlotIndex = null;
    if (finalizeRoundAndScheduleResults('player', 'noLegalNyarReply')) return;
    state.phase = PHASES.PLAYER_TARGET;
    updateStatus(getCopy().chooseTarget);
    updateControlVisuals();
    renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
    return;
  }
  const elementKey = move.elementKey;
  const elementDef = getElementDef(elementKey);
  const nyarCard = createCard({ element: elementDef.name, shape: state.activeShapeId });
  const nyarOutcome = evaluateInteraction({
    card: nyarCard,
    selectedShape: state.activeShapeId,
    pressureClass: computePressureClass(state.moveCount),
    recentPattern: readNyarPattern(state.moveCount)
  });
  const nyarGain = calculateGithubLawActivationGain(move.slotIndex, elementKey, 'nyar');

  state.activeSlotIndex = null;
  state.nyarSlotIndex = move.slotIndex;
  state.nyarElementKey = elementKey;
  state.nyarActivations = [
    ...state.nyarActivations.filter((activation) => activation.slotIndex !== move.slotIndex),
    { slotIndex: move.slotIndex, elementKey, color: elementDef.color }
  ];
  state.pendingNyarCounterMove = null;
  state.moveCount += 1;
  state.nyarScore += nyarGain;
  const nyarLayerScore = commitGithubLawActivation({
    slotIndex: move.slotIndex,
    elementKey,
    owner: 'nyar'
  });
  syncRoundScoresFromGithubLaw(nyarLayerScore);
  state.lastScoringActor = 'nyar';
  state.scoreLedger.push({ actor: 'nyar', slotIndex: move.slotIndex, elementKey, gain: nyarGain, move: state.moveCount, reason });
  state.genome = clamp(state.genome - 0.030 - nyarGain * 0.003, NYAR_WIN_THRESHOLD, PLAYER_WIN_THRESHOLD);
  state.seedIntegrity = clamp(state.seedIntegrity - 0.025, 0, 1);

  updateScores({ reason: 'nyar_activation' });
  updateElementLabel(elementDef.name);
  updateControlVisuals();
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  updateStatus(`${getCopy().nyarAuto} ${getCopy()[move.noteKey] || ''}`.trim());
  cueControl('nyar');

  if (resolveTerminalIfNeeded('nyar')) return;
  if (resolveRoundCompleteByOccupancyIfNeeded('nyar')) return;

  state.phase = PHASES.PLAYER_TARGET;
  state.activeSlotIndex = null;
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
}


function cueControl(leader) {
  if (!state.soundEnabled || !audioPolicy.canPlay()) return false;
  const frequency = leader === 'player' ? 620 : 220;
  return playTone(frequency, 0.07, 0.022);
}



function cueOutcome(winner) {
  if (!state.soundEnabled || !audioPolicy.canPlay()) return false;
  const frequency = winner === 'player' ? 520 : 180;
  return playTone(frequency, 0.08, 0.024);
}



function getAudioContext() {
  if (!state.soundEnabled || !audioPolicy.canPlay()) return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!state.soundContext) state.soundContext = new AudioCtor();
  if (state.soundContext.state === 'suspended') state.soundContext.resume?.();
  return state.soundContext;
}

function playTone(frequency, duration, gainValue) {
  if (!state.soundEnabled || !audioPolicy.canPlay()) return false;
  const context = getAudioContext();
  if (!context) return false;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = 'sine';
  gain.gain.value = gainValue;
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration);
  return true;
}



function getSafeDisplayMatchScores() {
  const matchPlayer = Number(state.matchScore?.playerMatchScore);
  const matchNyar = Number(state.matchScore?.nyarMatchScore);

  if (Number.isFinite(matchPlayer) && Number.isFinite(matchNyar)) {
    return { player: matchPlayer, nyar: matchNyar };
  }

  return { player: 50, nyar: 50 };
}

function getAllowedResultsShapeChoices() {
  const segmentedUnlocked = hasPlayerWonFullMatch();
  return RESULTS_SHAPE_CHOICES.filter((shape) =>
    shape.family === 'star_cluster_family' || segmentedUnlocked
  );
}

function pickNyarNextShapeFromOverlay(currentShapeId, nextRoundIndex) {
  const allowed = getAllowedResultsShapeChoices();
  const nonRepeating = allowed.filter((shape) => shape.id !== currentShapeId);
  const pool = nonRepeating.length ? nonRepeating : allowed;
  const displayScores = getSafeDisplayMatchScores();
  const seed = Math.abs(
    (Number(nextRoundIndex) || 1) * 17 +
    (Number(displayScores.player) || 50) * 3 +
    (Number(displayScores.nyar) || 50) * 5 +
    (Number(state.moveCount) || 0)
  );
  return pool[seed % pool.length]?.id || DEFAULT_SHAPE_ID;
}

function removeSamePageResultsOverlay() {
  const existing = document.getElementById('cyclusHexPlaySamePageResultsOverlay');
  if (existing) existing.remove();
  state.resultsOverlayOpen = false;
}

function writeSamePageResultsOverlayReceipt(details = {}) {
  const receipt = Object.freeze({
    phaseId: CYCLUS_LR_SAFE_RESULTS_OVERLAY_PHASE_ID,
    samePageResultsOverlay: true,
    preserveAcceptedBackgrounds: true,
    shapeResultsHubBackgroundUntouched: true,
    playBackgroundUntouched: true,
    sharedBackgroundUntouched: true,
    floorRendererUntouched: true,
    noHexFloorReplacement: true,
    noBackgroundCssPatch: true,
    avoidsShapeResultsHubReload: true,
    fullPageReload: false,
    timestamp: new Date().toISOString(),
    ...details
  });

  window.CYCLUS_HEX_PLAY_RESULTS_OVERLAY_RECEIPT = receipt;
  return receipt;
}

function writeSamePageResultsOverlayHandoffReceipt(details = {}) {
  const receipt = Object.freeze({
    phaseId: 'CB-06-LR-03B-safe-same-page-round-handoff',
    samePageResultsOverlay: true,
    preserveAcceptedBackgrounds: true,
    shapeResultsHubBackgroundUntouched: true,
    playBackgroundUntouched: true,
    sharedBackgroundUntouched: true,
    floorRendererUntouched: true,
    noHexFloorReplacement: true,
    noBackgroundCssPatch: true,
    reusedPlayDom: true,
    rebuiltPage: false,
    reusedHexFloor: true,
    fullPageReload: false,
    timestamp: new Date().toISOString(),
    ...details
  });

  window.CYCLUS_HEX_PLAY_RESULTS_OVERLAY_HANDOFF_RECEIPT = receipt;
  return receipt;
}

function updateUrlForSamePageRoundHandoff({ shapeId, nextRoundIndex, nextStarter, chosenBy }) {
  try {
    const params = new URLSearchParams(window.location.search);
    params.set('shape', String(shapeId));
    params.set('round', String(nextRoundIndex));
    params.set('starter', nextStarter);
    params.set('chosenBy', chosenBy);
    params.set('fromResultsOverlay', '1');
    params.set('fromResultsHub', '1');
    const displayScores = getSafeDisplayMatchScores();
    params.set('playerMatchScore', String(displayScores.player));
    params.set('nyarMatchScore', String(displayScores.nyar));
    params.set('score', String(displayScores.player));
    params.set('playerScore', String(displayScores.player));
    params.set('nyarScore', String(displayScores.nyar));
    params.set('lang', state.lang);
    if (hasPlayerWonFullMatch()) {
      params.set('continueAfterMatchWin', '1');
      params.set('matchWin', '1');
      params.set('unlockSegmented', '1');
    } else {
      params.delete('continueAfterMatchWin');
      params.delete('matchWin');
      params.delete('unlockSegmented');
    }
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  } catch (error) {
    console.warn('[CB-06-LR-03 URL HANDOFF FAILED]', error);
  }
}

function startNextRoundFromSamePageResultsOverlay(shapeId, { chosenBy = 'player', nextStarter = 'player' } = {}) {
  const displayScoresForSegmentedUnlock = getSafeDisplayMatchScores();
  const segmentedUnlockParams = new URLSearchParams();
  if (hasPlayerWonFullMatch()) {
    segmentedUnlockParams.set('continueAfterMatchWin', '1');
    segmentedUnlockParams.set('matchWin', '1');
    segmentedUnlockParams.set('unlockSegmented', '1');
    segmentedUnlockParams.set('playerMatchScore', String(displayScoresForSegmentedUnlock.player));
    segmentedUnlockParams.set('nyarMatchScore', String(displayScoresForSegmentedUnlock.nyar));
  }
  const safeShapeId = normalizeRequestedShapeForMatchUnlock(shapeId, segmentedUnlockParams);
  const nextRoundIndex = Math.max(1, Number(state.roundIndex || 1) + 1);
  const oldShapeId = state.activeShapeId;
  const safeStarter = nextStarter === 'nyar' ? 'nyar' : 'player';

  window.clearTimeout(state.autoResultHandle);
  window.clearTimeout(state.nyarAutoHandle);
  state.autoResultHandle = null;
  state.nyarAutoHandle = null;

  removeSamePageResultsOverlay();

  state.shapeHistory = [...(state.shapeHistory || []), oldShapeId];
  state.activeShapeId = safeShapeId;
  state.activeElementKey = null;
  state.playerScore = 0;
  state.nyarScore = 0;
  resetGithubLawRoundState();
  state.secondsElapsed = 0;
  state.firstMoveTime = null;
  state.minuteTipsDismissed = nextRoundIndex !== 1;
  state.paused = false;
  state.menuOpen = false;
  state.activeSlotIndex = null;
  state.confirmedSlotIndex = null;
  state.confirmedElementKey = null;
  state.playerActivations = [];
  state.nyarActivations = [];
  state.pendingNyarCounterMove = null;
  state.nyarSlotIndex = null;
  state.nyarElementKey = null;
  state.phase = safeStarter === 'nyar' ? PHASES.NYAR_RESPONDING : PHASES.PLAYER_TARGET;
  state.roundIndex = nextRoundIndex;
  state.moveCount = 0;
  state.genome = STARTING_GENOME;
  state.seedIntegrity = STARTING_SEED;
  state.lastRoundEndedBy = null;
  state.terminal = false;
  state.terminalWinner = null;
  state.lastScoringActor = null;
  state.scoreLedger = [];
  state.pendingNyarDueAt = null;
  state.pendingNyarRemainingMs = null;

  if (state.matchScore) {
    state.matchScore = Object.freeze({
      ...state.matchScore,
      round: nextRoundIndex,
      roundSwingApplied: false,
      lastUpdateApplied: false
    });
  }

  applyShapePalette(state.activeShapeId);
  updateUrlForSamePageRoundHandoff({ shapeId: state.activeShapeId, nextRoundIndex, nextStarter: safeStarter, chosenBy });
  state.floorDominanceSignature = null;
  updateScores({ reason: 'same_page_round_handoff', refreshFloorDominance: true });
  updateTimer();
  updateFirstMinuteTips();
  updateElementLabel();
  updateControlVisuals();
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  updateStatus(safeStarter === 'nyar' ? getCopy().nyarOpensShape : getCopy().chooseTarget);
  startTimer();

  if (safeStarter === 'nyar') {
    state.pendingNyarRemainingMs = 420;
    state.pendingNyarDueAt = Date.now() + state.pendingNyarRemainingMs;
    state.nyarAutoHandle = window.setTimeout(() => runNyarAutomaticTurn('turnStart'), state.pendingNyarRemainingMs);
  }

  return writeSamePageResultsOverlayHandoffReceipt({
    nextRoundIndex,
    oldShapeId,
    nextShapeId: state.activeShapeId,
    nextStarter: safeStarter,
    chosenBy,
    playerMatchScore: getSafeDisplayMatchScores().player,
    nyarMatchScore: getSafeDisplayMatchScores().nyar
  });
}

function createSamePageShapeButton(shape, nextStarter, nextChooser) {
  const button = createNode('button', 'cyclus-hex-play-session-button', `Shape ${shape.id}`);
  button.type = 'button';
  button.dataset.cyclusSamePageShapeId = String(shape.id);
  button.dataset.cyclusSamePageShapeFamily = shape.family;
  button.addEventListener('click', () => startNextRoundFromSamePageResultsOverlay(shape.id, {
    chosenBy: nextChooser === 'nyar' ? 'nyar-manual-review' : 'player',
    nextStarter
  }));
  return button;
}

function showSamePageResultsOverlay({ reason = 'roundComplete' } = {}) {
  removeSamePageResultsOverlay();

  const displayScores = getSafeDisplayMatchScores();
  const nextRoundIndex = Math.max(1, Number(state.roundIndex || 1) + 1);
  const winner = state.terminalWinner || (state.playerScore >= state.nyarScore ? 'player' : 'nyar');
  const loser = winner === 'player' ? 'nyar' : 'player';
  const endedBy = state.lastRoundEndedBy || winner;
  const nextStarter = resolveNextStarter(nextRoundIndex, endedBy);
  const nextChooser = loser;
  const copy = getCopy();
  const allowedShapes = getAllowedResultsShapeChoices();

  const overlay = createNode('section', 'cyclus-hex-play-results-overlay');
  overlay.id = 'cyclusHexPlaySamePageResultsOverlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'false');
  overlay.style.position = 'fixed';
  overlay.style.inset = 'auto clamp(12px, 3vw, 34px) clamp(18px, 4vh, 42px) auto';
  overlay.style.zIndex = '35';
  overlay.style.maxWidth = 'min(520px, calc(100vw - 28px))';
  overlay.style.pointerEvents = 'auto';

  const card = createNode('article', 'cyclus-hex-play-session-card');
  card.dataset.cyclusSamePageResultsCard = 'true';

  card.appendChild(createNode('h2', null, state.lang === 'ar' ? 'نتيجة الجولة' : 'Round result'));
  card.appendChild(createNode('p', null, `${copy.player}: ${formatScore(displayScores.player)} / ${copy.nyar}: ${formatScore(displayScores.nyar)}`));
  card.appendChild(createNode('p', null, `${state.lang === 'ar' ? 'الفائز' : 'Winner'}: ${winner} · ${state.lang === 'ar' ? 'بادئ الجولة التالية' : 'Next starter'}: ${nextStarter}`));

  const actions = createNode('div', 'cyclus-hex-play-session-actions');

  if (nextChooser === 'nyar') {
    const nyarChoice = pickNyarNextShapeFromOverlay(state.activeShapeId, nextRoundIndex);
    const auto = createNode('button', 'cyclus-hex-play-session-button', state.lang === 'ar' ? `n’yar يختار الشكل ${nyarChoice}` : `n’yar chooses Shape ${nyarChoice}`);
    auto.type = 'button';
    auto.dataset.cyclusNyarAutoShapeChoice = String(nyarChoice);
    auto.addEventListener('click', () => startNextRoundFromSamePageResultsOverlay(nyarChoice, {
      chosenBy: 'nyar',
      nextStarter
    }));
    actions.appendChild(auto);
  }

  for (const shape of allowedShapes) {
    actions.appendChild(createSamePageShapeButton(shape, nextStarter, nextChooser));
  }

  const fallback = createNode('button', 'cyclus-hex-play-session-button cyclus-hex-play-session-button-muted', state.lang === 'ar' ? 'صفحة الأشكال الكاملة' : 'Full shapes page');
  fallback.type = 'button';
  fallback.addEventListener('click', () => navigateToResultsHubFallback(reason));
  actions.appendChild(fallback);

  card.appendChild(actions);
  overlay.appendChild(card);
  document.body.appendChild(overlay);
  state.resultsOverlayOpen = true;

  return writeSamePageResultsOverlayReceipt({
    reason,
    currentShapeId: state.activeShapeId,
    nextRoundIndex,
    winner,
    loser,
    endedBy,
    nextStarter,
    nextChooser,
    playerMatchScore: displayScores.player,
    nyarMatchScore: displayScores.nyar,
    allowedShapeIds: allowedShapes.map((shape) => shape.id)
  });
}

function navigateToResultsHubFallback(reason = 'roundComplete') {
  const displayScores = getDisplayMatchScores();
  const fullMatchWinner = getFullMatchWinner();
  const seedDestroyed = fullMatchWinner === 'nyar';
  const nextRoundIndex = state.roundIndex + 1;
  const winner = state.terminalWinner || (state.playerScore >= state.nyarScore ? 'player' : 'nyar');
  const loser = winner === 'player' ? 'nyar' : 'player';
  const endedBy = state.lastRoundEndedBy || winner;
  const nextStarter = resolveNextStarter(nextRoundIndex, endedBy);
  const params = new URLSearchParams({
    roundComplete: '1',
    fromHexPlayCanvas: '1',
    reason,
    shape: String(state.activeShapeId),
    playerMatchScore: String(displayScores.player),
    nyarMatchScore: String(displayScores.nyar),
    score: String(displayScores.player),
    playerScore: String(displayScores.player),
    nyarScore: String(displayScores.nyar),
    element: state.activeElementKey || '',
    lang: state.lang,
    genome: state.genome.toFixed(3),
    seed: state.seedIntegrity.toFixed(3),
    winner,
    loser,
    lastRoundEndedBy: endedBy,
    nextStarter,
    nextChooser: loser,
    round: String(nextRoundIndex),
    turns: String(state.moveCount),
    duration: String(state.secondsElapsed),
    firstMoveTime: String(state.firstMoveTime ?? ''),
    resultFrozen: state.terminal ? '1' : '0'
  });

  if (fullMatchWinner) {
    params.set('fullMatch', '1');
    params.set('matchWinner', fullMatchWinner);
  }

  if (seedDestroyed) {
    params.set('seedDestroyed', '1');
    params.set('finalOutcome', 'seedDestroyedByNyar');
  }

  const shapeHistory = [...(state.shapeHistory || []), state.activeShapeId];
  params.set('history', shapeHistory.join(','));

  const stageOneWin = winner === 'player' && [3, 4, 5, 6].includes(state.activeShapeId);

  if (stageOneWin) {
    params.set('stage1Win', '1');
  }


  const sourceParams = new URLSearchParams(window.location.search);
  if (sourceParams.get('g05_layout_r2') === '1') {
    params.set('g05_layout_r2', '1');
  }
  if (hasPlayerWonFullMatch()) {
    params.set('continueAfterMatchWin', '1');
    params.set('matchWin', '1');
    params.set('unlockSegmented', '1');
  }

  if (seedDestroyed) {
    params.set('nyarMatchWin', '1');
    window.location.href = `./cyclus-session-ended.html?${params.toString()}`;
    return;
  }

  window.location.href = `./shape-results-hub.html?${params.toString()}`;
}

function goToResults(reason = 'roundComplete') {
  if (state.terminal && reason !== 'menuResults') {
    const fullMatchWinner = getFullMatchWinner();
    if (fullMatchWinner === 'nyar') {
      navigateToResultsHubFallback(reason);
      return;
    }

    showSamePageResultsOverlay({ reason });
    return;
  }

  navigateToResultsHubFallback(reason);
}

function returnToCyclus() {
  window.location.href = `./cyclus-clean-start.html?lang=${state.lang}`;
}

function startTimer() {
  window.clearInterval(state.timerHandle);
  state.timerHandle = null;
  updateTimer();
  updateFirstMinuteTips();
  state.timerHandle = window.setInterval(() => {
    if (state.paused || state.terminal) return;
    state.secondsElapsed += 1;
    updateTimer();
    updateFirstMinuteTips();
  }, 1000);
}
function togglePause() {
  state.paused = !state.paused;

  const pauseButton = document.getElementById('hexPlayPauseButton');
  if (pauseButton) {
    pauseButton.textContent = state.paused ? getCopy().resume : getCopy().pause;
    pauseButton.setAttribute('aria-pressed', String(state.paused));
  }

  if (state.paused) {
    if (state.phase === PHASES.NYAR_RESPONDING && state.pendingNyarCounterMove) {
      window.clearTimeout(state.nyarAutoHandle);
      const dueAt = Number(state.pendingNyarDueAt) || Date.now();
      state.pendingNyarRemainingMs = Math.max(120, dueAt - Date.now());
    }
  } else if (state.phase === PHASES.NYAR_RESPONDING && state.pendingNyarCounterMove) {
    window.clearTimeout(state.nyarAutoHandle);
    const delay = Math.max(120, state.pendingNyarRemainingMs || 260);
    state.pendingNyarDueAt = Date.now() + delay;
    state.nyarAutoHandle = window.setTimeout(() => runNyarAutomaticTurn('counterplay'), delay);
  }

  updateControlVisuals();
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  updateStatus(state.paused ? getCopy().pausedStatus : getCopy().chooseTarget);
}
function getSoundButtonPresentation() {
  const audioState = getLivingAudioState();
  const copy = getCopy();
  if (audioState === 'muted') {
    return { icon: '🔇', label: copy.soundOff, audioState, audioUnlocked: false };
  }
  if (audioState === 'gesture_guarded') {
    return { icon: '🔈', label: copy.soundOn + ' / gesture', audioState, audioUnlocked: false };
  }
  return { icon: '🔊', label: copy.soundOn, audioState, audioUnlocked: true };
}
function renderSoundButton(button) {
  if (!button) return;
  const presentation = getSoundButtonPresentation();
  button.textContent = presentation.icon;
  button.setAttribute('aria-label', presentation.label);
  button.setAttribute('title', presentation.label);
  button.dataset.soundEnabled = String(state.soundEnabled);
  button.dataset.cyclusSpeakerIcon = 'true';
  button.dataset.cyclusG06AudioState = presentation.audioState;
  button.dataset.audioUnlocked = String(presentation.audioUnlocked);
  button.dataset.audioGestureGuarded = String(presentation.audioState === 'gesture_guarded');
}

function refreshSoundButtons() {
  renderSoundButton(document.getElementById('hexPlaySoundButton'));
  renderSoundButton(document.getElementById('hexPlaySoundInlineButton'));
}

function toggleSound() {
  if (state.soundEnabled && !audioPolicy.enabled) {
    audioPolicy.enableAfterUserGesture();
    refreshSoundButtons();
    updateLivingControlState();
    updateStatus(getCopy().chooseTarget);
    return;
  }
  state.soundEnabled = !state.soundEnabled;
  if (state.soundEnabled) {
    audioPolicy.unmute();
    audioPolicy.enableAfterUserGesture();
  } else {
    audioPolicy.mute();
  }
  refreshSoundButtons();
  updateLivingControlState();
  updateStatus(state.soundEnabled ? getCopy().chooseTarget : getCopy().soundMuted);
}

function closeMenu() {
  state.menuOpen = false;
  const menu = document.getElementById('hexPlayMenuCard');
  if (menu) menu.hidden = true;
}

function toggleMenu() {
  state.menuOpen = !state.menuOpen;
  const menu = document.getElementById('hexPlayMenuCard');
  if (menu) menu.hidden = !state.menuOpen;
}

function closeEndSessionCard() {
  const existing = document.getElementById('hexPlayEndSessionOverlay');
  if (existing) existing.remove();
}

function finalExitProgram() {
  state.terminal = true;
  state.paused = true;
  window.clearInterval(state.timerHandle);
  window.clearTimeout(state.nyarAutoHandle);
  window.clearTimeout(state.autoResultHandle);
  state.nyarAutoHandle = null;
  state.autoResultHandle = null;
  state.pendingNyarCounterMove = null;
  state.pendingNyarDueAt = null;
  state.pendingNyarRemainingMs = null;

  const params = new URLSearchParams({ lang: state.lang, reason: 'final-exit' });
  try { window.close(); } catch {}
  window.setTimeout(() => {
    window.location.href = `./cyclus-session-ended.html?${params.toString()}`;
  }, 80);
}

function showEndSessionCard() {
  closeMenu();
  const copy = getCopy();
  const existing = document.getElementById('hexPlayEndSessionOverlay');
  if (existing) existing.remove();

  const overlay = createNode('section', 'cyclus-hex-play-session-overlay');
  overlay.id = 'hexPlayEndSessionOverlay';
  const card = createNode('article', 'cyclus-hex-play-session-card');
  card.appendChild(createNode('h2', null, copy.sessionTitle));
  card.appendChild(createNode('p', null, copy.sessionText));
  const actions = createNode('div', 'cyclus-hex-play-session-actions');
  const results = createNode('button', 'cyclus-hex-play-session-button', copy.results);
  results.type = 'button';
  results.addEventListener('click', () => goToResults('endSession'));
  const cyclus = createNode('button', 'cyclus-hex-play-session-button cyclus-hex-play-session-button-muted', copy.returnCyclus);
  cyclus.type = 'button';
  cyclus.addEventListener('click', returnToCyclus);
  const close = createNode('button', 'cyclus-hex-play-session-button cyclus-hex-play-session-button-muted', copy.finalExit || copy.close);
  close.type = 'button';
  close.dataset.cyclusFinalExit = 'true';
  close.addEventListener('click', finalExitProgram);
  actions.appendChild(results);
  actions.appendChild(cyclus);
  actions.appendChild(close);
  card.appendChild(actions);
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

function buildScoreCard(id, className, label, value) {
  const card = createNode('article', `cyclus-hex-play-glass-card cyclus-hex-play-score-card ${className}`);
  card.appendChild(createNode('span', null, label));
  const valueNode = createNode('strong', null, formatScore(value));
  valueNode.id = id;
  card.appendChild(valueNode);
  return card;
}

function buildHudLeft(copy) {
  const left = createNode('section', 'cyclus-hex-play-hud-left');
  const displayScores = getDisplayMatchScores();
  left.appendChild(buildScoreCard('hexPlayPlayerScoreValue', 'cyclus-hex-play-player-score', copy.player, displayScores.player));
  left.appendChild(buildScoreCard('hexPlayNyarScoreValue', 'cyclus-hex-play-nyar-score', copy.nyar, displayScores.nyar));
  return left;
}

function buildHudRight(copy) {
  const right = createNode('section', 'cyclus-hex-play-hud-right');
  const row = createNode('div', 'cyclus-hex-play-status-row');
  const timeCard = createNode('article', 'cyclus-hex-play-glass-card cyclus-hex-play-time-card');
  timeCard.appendChild(createNode('span', null, copy.time));
  const timeValue = createNode('strong', null, '0:00');
  timeValue.id = 'hexPlayTimerValue';
  timeCard.appendChild(timeValue);

  const inlinePause = createNode('button', 'cyclus-hex-play-inline-control', copy.pause);
  inlinePause.id = 'hexPlayPauseInlineButton';
  inlinePause.type = 'button';
  inlinePause.addEventListener('click', togglePause);

  const inlineSound = createNode('button', 'cyclus-hex-play-inline-control cyclus-hex-play-sound-icon-button', '🔊');
  inlineSound.id = 'hexPlaySoundInlineButton';
  inlineSound.type = 'button';
  inlineSound.addEventListener('click', toggleSound);

  const menuWrap = createNode('div', 'cyclus-hex-play-menu-wrap');
  const menuButton = createNode('button', 'cyclus-hex-play-menu-button', '☰');
  menuButton.id = 'hexPlayMenuButton';
  menuButton.type = 'button';
  menuButton.setAttribute('aria-label', copy.menu);
  menuButton.addEventListener('click', toggleMenu);

  const menuCard = createNode('div', 'cyclus-hex-play-menu-card');
  menuCard.id = 'hexPlayMenuCard';
  menuCard.hidden = true;

  const pause = createNode('button', null, copy.pause);
  pause.id = 'hexPlayPauseButton';
  pause.type = 'button';
  pause.addEventListener('click', togglePause);

  const sound = createNode('button', 'cyclus-hex-play-sound-menu-button', '🔊');
  sound.id = 'hexPlaySoundButton';
  sound.type = 'button';
  sound.addEventListener('click', toggleSound);

  const results = createNode('button', null, copy.results);
  results.type = 'button';
  results.addEventListener('click', () => goToResults('menuResults'));
  const close = createNode('button', null, copy.closeMenu);
  close.type = 'button';
  close.addEventListener('click', closeMenu);
  const end = createNode('button', null, copy.endSession);
  end.type = 'button';
  end.addEventListener('click', showEndSessionCard);

  menuCard.appendChild(pause);
  menuCard.appendChild(sound);
  menuCard.appendChild(results);
  menuCard.appendChild(close);
  menuCard.appendChild(end);
  menuWrap.appendChild(menuButton);
  menuWrap.appendChild(menuCard);
  row.appendChild(timeCard);
  row.appendChild(inlinePause);
  row.appendChild(inlineSound);
  row.appendChild(menuWrap);

  const advice = createNode('p', 'cyclus-hex-play-advice');
  advice.id = 'hexPlayAdviceText';

  right.appendChild(row);
  right.appendChild(advice);
  return right;
}

function buildFirstMinuteTips(copy) {
  const card = createNode('aside', 'cyclus-hex-play-minute-tips');
  card.id = 'hexPlayMinuteTips';

  const header = createNode('div', 'cyclus-hex-play-minute-tips-header');
  header.appendChild(createNode('strong', null, copy.firstMinuteTitle));

  const close = createNode('button', 'cyclus-hex-play-minute-tips-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', copy.closeMinuteTips || copy.close || copy.closeMenu || 'Close first-minute tips');
  close.addEventListener('click', () => {
    state.minuteTipsDismissed = true;
    card.hidden = true;
  });

  header.appendChild(close);
  card.appendChild(header);
  card.appendChild(createNode('p', null, copy.firstMinuteBody));
  return card;
}



function buildElementDock(onElementSelect) {
  const dock = createNode('nav', 'cyclus-hex-play-elements cyclus-recovered-element-buttons');
  dock.setAttribute('aria-label', 'Element buttons');
  createRecoveredElementButtons({ root: dock, onSelect: onElementSelect });
  return dock;
}

function applyG05LayoutR2Flag() {
  document.documentElement.setAttribute('data-cyclus-g05-layout-r2', '1');
  document.body.setAttribute('data-cyclus-g05-layout-r2', '1');
}
function buildPage() {
  const app = document.getElementById('hexPlayCanvasApp');
  if (!app) throw new Error('Missing #hexPlayCanvasApp');
  const copy = getCopy();
  app.innerHTML = '';
  applyG05LayoutR2Flag();
  document.documentElement.lang = state.lang;
  document.documentElement.dir = copy.dir;

  const floor = createNode('section', 'cyclus-hex-play-floor');
  const floorCanvas = document.createElement('canvas');
  floorCanvas.id = 'hexPlayFloorCanvas';
  floorCanvas.classList.add('cyclus-hex-play-floor-svg');
  floorCanvas.setAttribute('aria-hidden', 'true');
  floorCanvas.setAttribute('data-cyclus-accepted-floor-canvas', '1');
  floor.appendChild(floorCanvas);

  const floorLight = createNode('section', 'cyclus-control-floor-light');
  floorLight.setAttribute('aria-hidden', 'true');

  const shapeStage = createNode('section', 'cyclus-hex-play-shape-stage');
  shapeStage.id = 'hexPlayShapeStage';
  shapeStage.setAttribute('aria-label', 'Approved CYCLUS shape surface');
  const shapeSurfaceHost = createNode('div', 'cyclus-hex-play-shape-surface-host');
  shapeSurfaceHost.id = 'hexPlayShapeSurfaceHost';

  const controlGrass = createNode('section', 'cyclus-control-grass');
  controlGrass.setAttribute('aria-hidden', 'true');
  const controlLeak = createNode('section', 'cyclus-control-leak');
  controlLeak.setAttribute('aria-hidden', 'true');
  const controlDark = createNode('section', 'cyclus-control-dark');
  controlDark.setAttribute('aria-hidden', 'true');
  const controlCracks = createNode('section', 'cyclus-control-cracks');
  controlCracks.setAttribute('aria-hidden', 'true');
  shapeStage.appendChild(controlGrass);
  shapeStage.appendChild(controlLeak);
  shapeStage.appendChild(controlDark);
  shapeStage.appendChild(controlCracks);
  shapeStage.appendChild(shapeSurfaceHost);

  app.appendChild(floor);
  app.appendChild(floorLight);
  app.appendChild(shapeStage);
  app.appendChild(buildHudLeft(copy));
  app.appendChild(buildHudRight(copy));
  app.appendChild(buildFirstMinuteTips(copy));
  app.appendChild(buildElementDock(activatePlayerElement));

  state.cellCount = renderHexFloor(floorCanvas);
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  updateStatus(copy.chooseTarget);

  window.addEventListener('resize', () => {
    state.cellCount = renderHexFloor(floorCanvas);
    renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  });
}

export function mountHexPlayCanvasPage() {
  state.lang = getLanguageKey();
  state.activeShapeId = getInitialShapeId();
  state.matchScore = createMatchScoreFromParams(new URLSearchParams(window.location.search));
  state.floorDominanceSignature = null;
  state.activeElementKey = null;
  state.playerScore = 0;
  state.nyarScore = 0;
  resetGithubLawRoundState();
  state.secondsElapsed = 0;
  state.firstMoveTime = null;
  state.minuteTipsDismissed = false;
  state.paused = false;
  state.soundEnabled = true;
  state.menuOpen = false;
  state.activeSlotIndex = null;
  state.confirmedSlotIndex = null;
  state.confirmedElementKey = null;
  state.playerActivations = [];
  state.nyarActivations = [];
  state.pendingNyarCounterMove = null;
  state.nyarSlotIndex = null;
  state.nyarElementKey = null;
  state.phase = getInitialStarter() === 'nyar' ? PHASES.NYAR_RESPONDING : PHASES.PLAYER_TARGET;
  state.roundIndex = getInitialRoundIndex();
  state.moveCount = 0;
  state.shapeHistory = [];
  state.genome = STARTING_GENOME;
  state.seedIntegrity = STARTING_SEED;
  state.lastRoundEndedBy = null;
  state.terminal = false;
  state.terminalWinner = null;
  state.lastScoringActor = null;
  state.scoreLedger = [];
  state.pendingNyarDueAt = null;
  state.pendingNyarRemainingMs = null;
  window.clearTimeout(state.nyarAutoHandle);
  window.clearTimeout(state.autoResultHandle);
  state.nyarAutoHandle = null;
  state.autoResultHandle = null;

  buildPage();
  installCb06G08bHudOpaqueCap();
  queueCb06G08bHudOpaqueCapUpdate();
  applyShapePalette(state.activeShapeId);
  updateScores({ reason: 'mount_initial_match_score', refreshFloorDominance: true });
  updateTimer();
  updateElementLabel();
  updateControlVisuals();
  refreshSoundButtons();
    startTimer();

    if (state.phase === PHASES.NYAR_RESPONDING) {
      state.nyarAutoHandle = window.setTimeout(() => runNyarAutomaticTurn('turnStart'), 420);
    }
  const buttonContract = getRecoveredElementButtonsContract();

  window.CYCLUS_HEX_PLAY_CANVAS_PAGE_RECEIPT = Object.freeze({
    phaseId: CYCLUS_HEX_PLAY_CANVAS_PAGE_PHASE_ID,
    mounted: true,
    activeShapeId: state.activeShapeId,
    language: state.lang,
    elementButtonsRecovered: true,
    recoveredButtonSource: buttonContract.sourceFunction,
    elementButtonCount: CYCLUS_RECOVERED_ELEMENT_DEFS.length,
    splitFloatingHud: true,
    playerScoreCounter: true,
    nyarScoreCounter: true,
    nyarTacticalChoiceUsesGithubLawAi: true,
    segmentedShapeRequiresMatchWin: true,
    zeroZeroMatchScoreGuard: true,
    matchScoreStartsAtFiftyWhenMissing: true,
    segmentedUnlockRequiresAuthorizedPlayerMatchWin: true,
    timeCounter: true,
    adviceBelowTime: true,
    menuCard: true,
    soundToggle: true,
    soundSpeakerIcon: true,
    pauseControl: true,
    firstMinuteTipsCard: true,
    elementDock: true,
    firstMinuteGuide: true,
    hexFloor: true,
    smallDenseHexes: true,
    shapeColorBinding: true,
    chromiumLabMetalCanvas: true,
    provisionalTargetBeforeElement: true,
    activeStarOrSegmentElementColor: true,
    approvedOriginalShapeSurface: true,
    shapeSurfaceUsesShapeSlotMap: true,
    shape3DefaultVisible: true,
    multiExchangeUntilGenomeThreshold: true,
    playerWinThreshold: PLAYER_WIN_THRESHOLD,
    nyarWinThreshold: NYAR_WIN_THRESHOLD,
    seedExhaustionLoss: true,
    nyarCounterplayActive: true,
    nyarAutomaticActivation: true,
    roundStarterTurnoverFromRound3: true,
    timeAsPerformanceReference: true,
    shapeCardRemovedFromHud: true,
    exchangeLocksTargetUntilNyarResponse: true,
    nyarResponseResumesAfterPause: true,
    neutralUnconfirmedShapeSlots: true,
    persistentActivationHistory: true,
    isolatedEffectLayer: true,
    livingFloorActivation: true,
    scoreOwnershipIsolated: true,
    finalExitCloseButton: true,
    returnToResultsPage: true,
    localOnly: true,
    noStorage: true,
    noNetwork: true
  });  window.CYCLUS_HEX_PLAY_G06_READ_STATE = () => Object.freeze(updateLivingControlState());
  window.CYCLUS_HEX_PLAY_G06_LIVING_CONTROL_RECEIPT = window.CYCLUS_HEX_PLAY_G06_READ_STATE();



  window.CYCLUS_HEX_PLAY_GO_TO_RESULTS = goToResults;
  window.CYCLUS_HEX_PLAY_TOGGLE_PAUSE = togglePause;
  window.CYCLUS_HEX_PLAY_TOGGLE_SOUND = toggleSound;
  window.CYCLUS_HEX_PLAY_FINAL_EXIT = finalExitProgram;
  window.CYCLUS_HEX_PLAY_RESOLVE_NEXT_STARTER = resolveNextStarter;

  return window.CYCLUS_HEX_PLAY_CANVAS_PAGE_RECEIPT;
}

if (typeof window !== 'undefined') {
  window.CYCLUS_MOUNT_HEX_PLAY_CANVAS_PAGE = mountHexPlayCanvasPage;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', mountHexPlayCanvasPage);
  } else {
    mountHexPlayCanvasPage();
  }
}

// CB-06 pause contract note: runNyarAutomaticTurn(reason) is intentionally resumed only after explicit Resume.

/* CB-06-VIS-R3 - live adaptive grain dominance refresh.
   Reuses the accepted G06G3 center-out mosaic grain spread, but binds it to
   the live match score used by the HUD. URL params remain only an initial
   fallback. Signature-guarded to avoid redraws on timer ticks or unchanged scores. */
function writeCb06VisR3LiveAdaptiveGrainReceipt(dominance, tokens, metrics, details = {}) {
  if (typeof window === "undefined") return null;
  const receipt = Object.freeze({
    phaseId: CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_PHASE_ID,
    playerScore: dominance.playerScore,
    nyarScore: dominance.nyarScore,
    scoreGap: dominance.scoreGap,
    side: dominance.side,
    source: dominance.source,
    greenMeans: dominance.greenMeans,
    blackMeans: dominance.blackMeans,
    canvasLightDirection: tokens.canvasLightDirection,
    visualLevel: metrics.visualLevel,
    dominanceLevel: metrics.dominanceLevel,
    gapLevel: metrics.gapLevel,
    leaderLevel: metrics.leaderLevel,
    radiusFactor: metrics.radiusFactor,
    coverageFraction: metrics.coverageFraction,
    minSpacing: metrics.minSpacing,
    warnings: dominance.warnings || [],
    timestamp: new Date().toISOString(),
    ...details
  });
  window.CYCLUS_G06_FLOOR_DOMINANCE_RECEIPT = receipt;
  window.CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_RECEIPT = receipt;
  // Compatibility while VIS-R2 is being superseded by VIS-R3.
  window.CYCLUS_VIS_R2_FLOOR_DOMINANCE_RECEIPT = receipt;
  return receipt;
}

function applyCb06VisR3DominanceTokensToRoot(dominance, tokens, metrics) {
  const root = document.documentElement;

  root.dataset.cyclusG06GapDominance = "1";
  root.dataset.cyclusG06GapDominanceMode = dominance.side;
  root.dataset.cyclusVisR3LiveAdaptiveGrain = "1";
  root.dataset.cyclusVisR3LiveAdaptiveGrainSide = dominance.side;
  root.dataset.cyclusVisR3GreenMeans = dominance.greenMeans;
  root.dataset.cyclusVisR3BlackMeans = dominance.blackMeans;

  // Compatibility with older VIS-R2 diagnostics; VIS-R3 is the active phase.
  root.dataset.cyclusVisR2FloorDominance = "superseded-by-vis-r3";
  root.dataset.cyclusVisR2FloorDominanceSide = dominance.side;
  root.dataset.cyclusVisR2FloorGreenMeans = dominance.greenMeans;
  root.dataset.cyclusVisR2FloorBlackMeans = dominance.blackMeans;

  root.style.setProperty("--cyclus-g06-gap-stroke", tokens.gapStroke);
  root.style.setProperty("--cyclus-g06-gap-width", tokens.gapWidth);
  root.style.setProperty("--cyclus-g06-gap-opacity", tokens.gapOpacity);

  root.style.setProperty("--cyclus-g06-natural-canvas-core-lift", tokens.coreLift);
  root.style.setProperty("--cyclus-g06-natural-canvas-fill-lift", tokens.fillLift);
  root.style.setProperty("--cyclus-g06-natural-canvas-tint-lift", tokens.tintLift);
  root.style.setProperty("--cyclus-g06-gap-line-glow-a", tokens.glowA);
  root.style.setProperty("--cyclus-g06-gap-line-glow-b", tokens.glowB);
  root.style.setProperty("--cyclus-g06-reference-line-lift", tokens.referenceLineLift);

  root.style.setProperty("--cyclus-vis-r3-canvas-wash", tokens.canvasWash);
  root.style.setProperty("--cyclus-vis-r3-canvas-wash-radius", tokens.canvasWashRadius);
  root.style.setProperty("--cyclus-vis-r3-visual-level", String(metrics.visualLevel));
}

function refreshCb06VisR3FloorDominanceFromDominance(dominance, {
  force = false,
  rerenderFloor = true,
  reason = "live_match_score_refresh"
} = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;

  const tokens = computeCb06VisR3FloorVisualTokens(dominance);
  const metrics = computeCb06VisR3AdaptiveGrainMetrics(dominance);
  const signature = `${createCb06VisR3DominanceSignature(dominance)}:shape:${state.activeShapeId}`;

  if (!force && state.floorDominanceSignature === signature) {
    return writeCb06VisR3LiveAdaptiveGrainReceipt(dominance, tokens, metrics, {
      signature,
      refreshReason: reason,
      refreshSkipped: true,
      floorRerendered: false,
      floorRenderer: "signature-guard-no-change",
      adaptiveGrainRefreshed: false,
      performanceGuard: "score_signature_unchanged"
    });
  }

  state.floorDominanceSignature = signature;
  applyCb06VisR3DominanceTokensToRoot(dominance, tokens, metrics);

  let floorRerendered = false;
  if (rerenderFloor) {
    const floorCanvas = document.getElementById("hexPlayFloorCanvas");
    if (floorCanvas instanceof HTMLCanvasElement) {
      state.cellCount = renderHexFloor(floorCanvas);
      floorRerendered = true;
    }
  }

  const grainReceipt = applyCb06G06G3AdaptiveRadialControlGrainSpread({
    dominance,
    tokens,
    metrics,
    reason
  });

  return writeCb06VisR3LiveAdaptiveGrainReceipt(dominance, tokens, metrics, {
    signature,
    refreshReason: reason,
    refreshSkipped: false,
    floorRerendered,
    floorRenderer: floorRerendered ? "accepted-canvas" : "pending-or-not-mounted",
    adaptiveGrainRefreshed: Boolean(grainReceipt),
    adaptiveGrainSelectedCount: grainReceipt?.selectedCount ?? 0,
    radius: grainReceipt?.radius,
    targetCount: grainReceipt?.targetCount,
    selectedCount: grainReceipt?.selectedCount,
    adaptiveGrainRadius: grainReceipt?.radius,
    adaptiveGrainTargetCount: grainReceipt?.targetCount,
    performanceGuard: "score_signature_changed"
  });
}

function refreshCb06VisR3FloorDominanceFromLiveMatchScore({
  force = false,
  rerenderFloor = true,
  reason = "live_match_score_refresh"
} = {}) {
  const displayScores = getDisplayMatchScores();
  const dominance = readCb06VisR3FloorDominanceFromScores(
    displayScores.player,
    displayScores.nyar,
    "liveMatchScore"
  );
  return refreshCb06VisR3FloorDominanceFromDominance(dominance, { force, rerenderFloor, reason });
}

function applyCb06G06GGapDominanceFromCarriedParams({
  rerenderFloor = true,
  force = true,
  reason = "initial_url_or_params"
} = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const dominance = readCb06VisR3FloorDominanceFromParams(params);
  return refreshCb06VisR3FloorDominanceFromDominance(dominance, { force, rerenderFloor, reason });
}

function refreshCb06VisR2FloorDominanceFromCurrentUrl() {
  return applyCb06G06GGapDominanceFromCarriedParams({
    rerenderFloor: true,
    force: true,
    reason: "legacy_url_refresh_alias"
  });
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  const runInitialVisR3Dominance = () => applyCb06G06GGapDominanceFromCarriedParams({
    rerenderFloor: true,
    force: true,
    reason: "initial_url_or_params"
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runInitialVisR3Dominance, { once: true });
  } else {
    runInitialVisR3Dominance();
  }
}

/* CB-06-G-06G3 - Adaptive radial control grain spread.
   Visual-only. Reads carried match score params and paints capped scattered grains
   from the play center outward. No score, turn, unlock, storage, network, or AI law changes. */
function applyCb06G06G3AdaptiveRadialControlGrainSpread({ dominance = null, tokens = null, metrics = null, reason = 'adaptive_grain_refresh' } = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const root = document.documentElement;
  const layerId = "cyclus-g06-adaptive-grain-layer";
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const hash01 = (n) => {
    const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453123;
    return x - Math.floor(x);
  };

  const params = new URLSearchParams(window.location.search);
  const displayScores = getDisplayMatchScores();
  const resolvedDominance = dominance || readCb06VisR3FloorDominanceFromScores(
    displayScores.player,
    displayScores.nyar,
    'liveMatchScore'
  );
  const resolvedTokens = tokens || computeCb06VisR3FloorVisualTokens(resolvedDominance);
  const resolvedMetrics = metrics || computeCb06VisR3AdaptiveGrainMetrics(resolvedDominance);
  const playerScore = resolvedDominance.playerScore;
  const nyarScore = resolvedDominance.nyarScore;
  const previousWinner = String(params.get("previousWinner") || params.get("winner") || "").toLowerCase();

  const scoreGap = resolvedDominance.scoreGap;
  const side = resolvedDominance.side;

  let layer = document.getElementById(layerId);
  if (!layer) {
    layer = document.createElement("div");
    layer.id = layerId;
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
  }
  layer.replaceChildren();

  const getHudExclusionRects = () => {
    const selectors = [
      ".cyclus-hex-play-score-card",
      ".cyclus-hex-play-time-card",
      "#hexPlayPauseInlineButton",
      "#hexPlaySoundInlineButton",
      "#hexPlayMenuButton",
      ".cyclus-hex-play-menu-card:not([hidden])",
      "nav.cyclus-hex-play-elements.cyclus-recovered-element-buttons",
      "#hexPlayMinuteTips.cyclus-hex-play-minute-tips:not([hidden])"
    ];

    const seen = new Set();
    return selectors.flatMap((selector) => Array.from(document.querySelectorAll(selector)))
      .filter((node) => {
        if (!node || seen.has(node)) return false;
        seen.add(node);
        if (node.id === "hexPlayAdviceText" || node.closest("#hexPlayAdviceText")) return false;
        if (node.hidden) return false;
        const style = window.getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const rect = node.getBoundingClientRect();
        return rect.width > 2 && rect.height > 2;
      })
      .map((node) => {
        const rect = node.getBoundingClientRect();
        let pad = 9;
        if (node.matches("nav.cyclus-hex-play-elements")) pad = 14;
        if (node.id === "hexPlayMinuteTips") pad = 12;
        if (node.matches(".cyclus-hex-play-menu-card")) pad = 12;
        return {
          left: rect.left - pad,
          top: rect.top - pad,
          right: rect.right + pad,
          bottom: rect.bottom + pad
        };
      });
  };

  const hudExclusionRects = getHudExclusionRects();
  const isInsideHudExclusion = (x, y) => hudExclusionRects.some((rect) =>
    x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
  );

  root.dataset.cyclusG08dGrainHudExclusionRects = String(hudExclusionRects.length);

  root.dataset.cyclusG06AdaptiveGrain = "1";
  root.dataset.cyclusG06AdaptiveGrainSide = side;

  if (side === "neutral") {
    window.CYCLUS_G06_ADAPTIVE_GRAIN_SPREAD_RECEIPT = Object.freeze({
      phaseId: CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_PHASE_ID,
      side,
      playerScore,
      nyarScore,
      scoreGap,
      visualLevel: resolvedMetrics.visualLevel,
      selectedCount: 0,
      targetCount: 0,
      source: resolvedDominance.source,
      reason,
      neutralRetreat: true,
      timestamp: new Date().toISOString()
    });
    return window.CYCLUS_G06_ADAPTIVE_GRAIN_SPREAD_RECEIPT;
  }

  const floorGeometry = window.__CYCLUS_ACCEPTED_FLOOR_GEOMETRY__;
  const virtualCells = Array.isArray(floorGeometry?.virtualHexCells) ? floorGeometry.virtualHexCells : [];
  const domCells = [...document.querySelectorAll(".cyclus-hex-play-cell")];
  const cells = virtualCells.length
    ? virtualCells.map((cell) => ({
        index: cell.index,
        rect: {
          left: cell.left,
          top: cell.top,
          right: cell.right,
          bottom: cell.bottom,
          width: cell.width,
          height: cell.height
        }
      }))
    : domCells.map((cell, index) => ({ index, rect: cell.getBoundingClientRect() }));

  const stage =
    document.querySelector(".cyclus-hex-play-shape-stage") ||
    document.querySelector(".shape-surface") ||
    document.querySelector("#hexPlayCanvasApp");

  if (!cells.length || !stage) return;

  window.CYCLUS_G06_ADAPTIVE_GRAIN_GEOMETRY_RECEIPT = {
    phaseId: "CB-06-PERF-01-accepted-floor-canvas-runtime",
    source: virtualCells.length ? "virtual-accepted-floor-geometry" : "dom-hex-cells",
    virtualCellCount: virtualCells.length,
    domHexCellCount: domCells.length,
    timestamp: new Date().toISOString()
  };

  const previousBoost =
    side === "player" && previousWinner === "player" ? 0.035 :
    side === "nyar" && previousWinner === "nyar" ? 0.035 :
    0;

  const gapLevel = resolvedMetrics.gapLevel;
  const leaderLevel = resolvedMetrics.leaderLevel;

  // Capped visual level. Reuses the accepted G06G3 center-out behavior;
  // VIS-R3 only feeds it live match scores and stronger light tokens.
  const visualLevel = clamp(resolvedMetrics.visualLevel + previousBoost, 0, 1);

  const stageRect = stage.getBoundingClientRect();
  const centerX = stageRect.left + stageRect.width / 2;
  const centerY = stageRect.top + stageRect.height / 2;

  const radius =
    Math.max(stageRect.width, stageRect.height) *
    resolvedMetrics.radiusFactor;

  const pool = cells
    .map((cell, index) => {
      const rect = cell.rect;
      if (!rect.width || !rect.height) return null;

      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const distance = Math.hypot(x - centerX, y - centerY);
      const norm = distance / radius;

      if (norm > 1) return null;
      if (isInsideHudExclusion(x, y)) return null;

      const radial = clamp(1 - norm, 0, 1);
      const scatter = hash01(index + (side === "player" ? 5101 : 6101));
      const ring = hash01(index + 131);

      // Lower sort value appears earlier. This keeps center-origin growth
      // while allowing scattered mosaic grains.
      const orderScore = norm * 0.62 + (1 - scatter) * 0.26 + (1 - ring) * 0.12;

      return {
        index,
        rect,
        x,
        y,
        distance,
        norm,
        radial,
        scatter,
        orderScore
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.orderScore - b.orderScore);

  if (!pool.length) return;

  // The cap is intentionally moderate: the accepted final reference, not full cover.
  const coverageFraction = resolvedMetrics.coverageFraction;

  const targetCount = Math.max(3, Math.round(pool.length * coverageFraction));

  // Wide spacing early, smaller spacing near the visual cap.
  const minSpacing = resolvedMetrics.minSpacing;

  const selected = [];
  for (const item of pool) {
    const tooClose = selected.some((picked) => {
      const distance = Math.hypot(item.x - picked.x, item.y - picked.y);
      return distance < minSpacing;
    });

    if (!tooClose) selected.push(item);
    if (selected.length >= targetCount) break;
  }

  selected.forEach((item, orderIndex) => {
    const grain = document.createElement("div");
    grain.className = "cyclus-g06-adaptive-grain";

    const centerBias = 1 - item.norm;
    const order = 1 - orderIndex / Math.max(1, selected.length - 1);
    const strength = clamp(
      0.28 + visualLevel * 0.34 + leaderLevel * 0.12 + centerBias * 0.10 + order * 0.05,
      0,
      1
    );

    const sizeScale = 0.68 + hash01(item.index + 89) * 0.16;
    const width = item.rect.width * sizeScale;
    const height = item.rect.height * sizeScale;

    grain.style.setProperty("--cyclus-g06-grain-x", `${item.x}px`);
    grain.style.setProperty("--cyclus-g06-grain-y", `${item.y}px`);
    grain.style.setProperty("--cyclus-g06-grain-w", `${width}px`);
    grain.style.setProperty("--cyclus-g06-grain-h", `${height}px`);
    grain.style.setProperty("--cyclus-g06-grain-scale", `${0.98 + hash01(item.index + 503) * 0.04}`);

    if (side === "player") {
      grain.style.setProperty("--cyclus-g06-grain-fill", resolvedTokens.grainFill);
      grain.style.setProperty("--cyclus-g06-grain-edge", resolvedTokens.grainEdge);
      grain.style.setProperty("--cyclus-g06-grain-core", resolvedTokens.grainCore);
      grain.style.setProperty("--cyclus-g06-grain-glow", resolvedTokens.grainGlow);
      grain.style.setProperty("--cyclus-g06-grain-blend", resolvedTokens.grainBlend);
      grain.style.setProperty(
        "--cyclus-g06-grain-opacity",
        String(0.070 + visualLevel * 0.180 + leaderLevel * 0.040 + strength * 0.060)
      );
    } else {
      grain.style.setProperty("--cyclus-g06-grain-fill", resolvedTokens.grainFill);
      grain.style.setProperty("--cyclus-g06-grain-edge", resolvedTokens.grainEdge);
      grain.style.setProperty("--cyclus-g06-grain-core", resolvedTokens.grainCore);
      grain.style.setProperty("--cyclus-g06-grain-glow", resolvedTokens.grainGlow);
      grain.style.setProperty("--cyclus-g06-grain-blend", resolvedTokens.grainBlend);
      grain.style.setProperty(
        "--cyclus-g06-grain-opacity",
        String(clamp(0.140 + visualLevel * 0.680 + gapLevel * 0.100 + strength * 0.100, 0.16, 0.72))
      );
    }

    layer.appendChild(grain);
  });

  window.CYCLUS_G06_ADAPTIVE_GRAIN_SPREAD_RECEIPT = Object.freeze({
    phaseId: CYCLUS_VIS_R3_LIVE_ADAPTIVE_GRAIN_PHASE_ID,
    side,
    playerScore,
    nyarScore,
    scoreGap,
    source: resolvedDominance.source,
    reason,
    gapLevel,
    leaderLevel,
    visualLevel,
    dominanceLevel: resolvedMetrics.dominanceLevel,
    radius,
    coverageFraction,
    targetCount,
    selectedCount: selected.length,
    minSpacing,
    virtualCellCount: virtualCells.length,
    domHexCellCount: domCells.length,
    centerOutMosaic: true,
    timestamp: new Date().toISOString()
  });

  return window.CYCLUS_G06_ADAPTIVE_GRAIN_SPREAD_RECEIPT;
}

function scheduleCb06G06G3AdaptiveRadialControlGrainSpread() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const run = (reason = 'scheduled_adaptive_grain_refresh') => {
    window.requestAnimationFrame(() => {
      refreshCb06VisR3FloorDominanceFromLiveMatchScore({
        force: true,
        rerenderFloor: true,
        reason
      });
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => run('dom_content_loaded_adaptive_grain_refresh'), { once: true });
  } else {
    run('immediate_adaptive_grain_refresh');
  }

  window.addEventListener("pageshow", () => run('pageshow_adaptive_grain_refresh'));
  window.addEventListener("resize", () => run('resize_adaptive_grain_refresh'));
  window.CYCLUS_G06_REFRESH_ADAPTIVE_GRAIN_SPREAD = run;
}

scheduleCb06G06G3AdaptiveRadialControlGrainSpread();
