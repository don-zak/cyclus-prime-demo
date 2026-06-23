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
  pendingNyarRemainingMs: null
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
  const matchWin = parameters.get('matchWin') === '1';
  const unlockSegmented = parameters.get('unlockSegmented') === '1';
  const player = readNumberParam(parameters, ['playerMatchScore', 'playerScore', 'score'], 50);
  const nyar = readNumberParam(parameters, ['nyarMatchScore', 'nyarScore'], 50);

  return matchWin && unlockSegmented && (player >= 100 || nyar <= 0);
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

function hasPlayerWonFullMatch() {
  const displayScores = getDisplayMatchScores();
  const player = Number(displayScores.player);
  const nyar = Number(displayScores.nyar);

  return Number.isFinite(player) && Number.isFinite(nyar) && (player >= 100 || nyar <= 0);
}

function hasNyarWonFullMatch() {
  const displayScores = getDisplayMatchScores();
  const player = Number(displayScores.player);
  const nyar = Number(displayScores.nyar);

  return Number.isFinite(player) && Number.isFinite(nyar) && (nyar >= 100 || player <= 0);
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
  return {
    player: state.matchScore?.playerMatchScore ?? state.playerScore,
    nyar: state.matchScore?.nyarMatchScore ?? state.nyarScore
  };
}

function updateScores() {
  const playerNode = document.getElementById('hexPlayPlayerScoreValue');
  const nyarNode = document.getElementById('hexPlayNyarScoreValue');
  const displayScores = getDisplayMatchScores();
  if (playerNode) playerNode.textContent = formatScore(displayScores.player);
  if (nyarNode) nyarNode.textContent = formatScore(displayScores.nyar);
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
const params = new URLSearchParams(window.location.search);
  const roundValue = Number(params.get('round') || params.get('matchRound') || '1');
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

function getRecentPlayerElementKeysForCgtNyar() {
  if (!Array.isArray(state.githubLawActivations)) return [];

  return state.githubLawActivations
    .filter((activation) => String(activation.owner ?? '').toLowerCase() === 'player')
    .map((activation) => activation.elementKey ?? activation.element ?? activation.key)
    .filter(Boolean)
    .slice(-6);
}
const CYCLUS_CGT_NYAR_RUNTIME_RECEIPT = 'CB-06-MATH-02C-default-cgt-nyar-bridge';

function writeCgtNyarRuntimeReceipt(details = {}) {
  try {
    const receipt = {
      phaseId: CYCLUS_CGT_NYAR_RUNTIME_RECEIPT,
      enabled: isCgtNyarRuntimeFlagEnabled(),
      href: window.location.href,
      timestamp: new Date().toISOString(),
      ...details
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

    writeCgtNyarRuntimeReceipt({
      candidateCount: candidates.length,
      topElement: topCandidate?.elementKey ?? null,
      topSlot: topCandidate?.slotIndex ?? null,
      aiScore: Number.isFinite(topCandidate?.aiScore) ? topCandidate.aiScore : null,
      predictiveScore: Number.isFinite(topCandidate?.predictiveScore) ? topCandidate.predictiveScore : null,
      cgtNyarPredictive: Boolean(topCandidate?.cgtNyar),
      cgtNyarTacticalSource: topCandidate?.cgtNyar ? 'cgt_nyar_predictive_adapter' : null,
      candidateOrder: candidates.slice(0, 5).map((candidate) => ({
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
        cgtNyarPredictive: Boolean(candidate.cgtNyar)
      }))
    });

    return createNyarTacticalMoveFromCandidate(topCandidate, noteKey);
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

    updateScores();

    return state.matchScore;
  } catch (error) {
    console.warn('[CB-06-F-08C MATCH SCORE FREEZE FAILED]', error);
    updateScores();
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
  updateScores();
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

  updateScores();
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


function goToResults(reason = 'roundComplete') {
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
  const svg = createSvgElement('svg');
  svg.id = 'hexPlayFloorSvg';
  svg.classList.add('cyclus-hex-play-floor-svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  floor.appendChild(svg);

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

  state.cellCount = renderHexFloor(svg);
  renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  updateStatus(copy.chooseTarget);

  window.addEventListener('resize', () => {
    state.cellCount = renderHexFloor(svg);
    renderApprovedShapeSurface();
  queueSafeVisualCapUpdates();
  });
}

export function mountHexPlayCanvasPage() {
  state.lang = getLanguageKey();
  state.activeShapeId = getInitialShapeId();
  state.matchScore = createMatchScoreFromParams(new URLSearchParams(window.location.search));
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
  updateScores();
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

/* CB-06-G-06G - visual-only carried dominance baseline.
   Reads carried URL state and maps it only to the accepted hex-gap channel.
   It intentionally avoids score law, nyar law, starter law, unlock law,
   old floor-light vars, network/storage, and runtime writes. */
function applyCb06G06GGapDominanceFromCarriedParams() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const root = document.documentElement;
  const params = new URLSearchParams(window.location.search);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const readNumber = (...keys) => {
    for (const key of keys) {
      const raw = params.get(key);
      if (raw !== null && raw !== "") {
        const value = Number(raw);
        if (Number.isFinite(value)) return value;
      }
    }
    return null;
  };

  const playerScore = readNumber("playerMatchScore", "playerScore", "score") ?? 50;
  const nyarScore = readNumber("nyarMatchScore", "nyarScore") ?? 50;
  const previousWinner = String(params.get("previousWinner") || params.get("winner") || "").toLowerCase();

  const spread = clamp((nyarScore - playerScore) / 100, -1, 1);
  const nyar = clamp(spread, 0, 1);
  const player = clamp(-spread, 0, 1);

  const nyarBoost = previousWinner === "nyar" ? 0.14 : 0;
  const playerBoost = previousWinner === "player" ? 0.08 : 0;

  const darkGrip = clamp(nyar * 0.72 + nyarBoost, 0, 0.82);
  const lightLift = clamp(player * 0.42 + playerBoost, 0, 0.50);

  const mode =
    darkGrip > lightLift + 0.04 ? "nyar"
    : lightLift > darkGrip + 0.04 ? "player"
    : "neutral";

  const stroke =
    mode === "nyar"
      ? `rgba(${Math.round(96 - darkGrip * 26)}, ${Math.round(104 - darkGrip * 28)}, ${Math.round(104 - darkGrip * 28)}, ${0.82 + darkGrip * 0.12})`
      : mode === "player"
        ? `rgba(${Math.round(210 + lightLift * 30)}, ${Math.round(220 + lightLift * 24)}, ${Math.round(220 + lightLift * 20)}, ${0.74 + lightLift * 0.12})`
        : "rgba(226, 232, 230, .38)";

  const width =
    mode === "nyar"
      ? `${(0.92 + darkGrip * 0.28).toFixed(2)}px`
      : mode === "player"
        ? `${(0.80 + lightLift * 0.14).toFixed(2)}px`
        : ".76px";

  const opacity =
    mode === "nyar"
      ? (0.84 + darkGrip * 0.12).toFixed(2)
      : mode === "player"
        ? (0.76 + lightLift * 0.10).toFixed(2)
        : ".80";

  root.dataset.cyclusG06GapDominance = "1";
  root.dataset.cyclusG06GapDominanceMode = mode;

  root.style.setProperty("--cyclus-g06-gap-stroke", stroke);
  root.style.setProperty("--cyclus-g06-gap-width", width);
  root.style.setProperty("--cyclus-g06-gap-opacity", opacity);

  root.style.setProperty("--cyclus-g06-natural-canvas-core-lift", "0.068");
  root.style.setProperty("--cyclus-g06-natural-canvas-fill-lift", "rgba(190, 200, 200, .132)");
  root.style.setProperty("--cyclus-g06-natural-canvas-tint-lift", "rgba(198, 206, 206, .212)");
  root.style.setProperty("--cyclus-g06-gap-line-glow-a", "rgba(158, 226, 216, .145)");
  root.style.setProperty("--cyclus-g06-gap-line-glow-b", "rgba(184, 232, 224, .075)");
  root.style.setProperty("--cyclus-g06-reference-line-lift", "0.055");
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyCb06G06GGapDominanceFromCarriedParams, { once: true });
  } else {
    applyCb06G06GGapDominanceFromCarriedParams();
  }
}

/* CB-06-G-06G3 - Adaptive radial control grain spread.
   Visual-only. Reads carried match score params and paints capped scattered grains
   from the play center outward. No score, turn, unlock, storage, network, or AI law changes. */
function applyCb06G06G3AdaptiveRadialControlGrainSpread() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const root = document.documentElement;
  const layerId = "cyclus-g06-adaptive-grain-layer";
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const hash01 = (n) => {
    const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453123;
    return x - Math.floor(x);
  };

  const readNumber = (params, ...keys) => {
    for (const key of keys) {
      const raw = params.get(key);
      if (raw !== null && raw !== "") {
        const value = Number(raw);
        if (Number.isFinite(value)) return value;
      }
    }
    return null;
  };

  const params = new URLSearchParams(window.location.search);
  const playerScore = readNumber(params, "playerMatchScore", "playerScore", "score") ?? 50;
  const nyarScore = readNumber(params, "nyarMatchScore", "nyarScore") ?? 50;
  const previousWinner = String(params.get("previousWinner") || params.get("winner") || "").toLowerCase();

  const scoreGap = Math.abs(playerScore - nyarScore);
  const side =
    scoreGap < 3 ? "neutral"
    : playerScore > nyarScore ? "player"
    : "nyar";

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
    return;
  }

  const cells = [...document.querySelectorAll(".cyclus-hex-play-cell")];
  const stage =
    document.querySelector(".cyclus-hex-play-shape-stage") ||
    document.querySelector(".shape-surface") ||
    document.querySelector("#hexPlayCanvasApp");

  if (!cells.length || !stage) return;

  const leaderScore = Math.max(playerScore, nyarScore);
  const previousBoost =
    side === "player" && previousWinner === "player" ? 0.035 :
    side === "nyar" && previousWinner === "nyar" ? 0.035 :
    0;

  const gapLevel = clamp(scoreGap / 100, 0, 1);
  const leaderLevel = clamp((leaderScore - 50) / 50, 0, 1);

  // Capped visual level. The final cap is the accepted reference screenshot,
  // not full-field coverage.
  const visualLevel = clamp(gapLevel * 0.52 + leaderLevel * 0.44 + previousBoost, 0, 1);

  const stageRect = stage.getBoundingClientRect();
  const centerX = stageRect.left + stageRect.width / 2;
  const centerY = stageRect.top + stageRect.height / 2;

  const radius =
    Math.max(stageRect.width, stageRect.height) *
    (0.46 + visualLevel * 1.18);

  const pool = cells
    .map((cell, index) => {
      const rect = cell.getBoundingClientRect();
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
  const coverageFraction = clamp(
    0.015 + visualLevel * 0.265 + leaderLevel * 0.075,
    0.025,
    0.345
  );

  const targetCount = Math.max(3, Math.round(pool.length * coverageFraction));

  // Wide spacing early, smaller spacing near the visual cap.
  const minSpacing = Math.max(6, 25 - visualLevel * 13 - leaderLevel * 4);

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
      grain.style.setProperty("--cyclus-g06-grain-fill", "rgba(76, 175, 80, .84)");
      grain.style.setProperty("--cyclus-g06-grain-edge", "rgba(212, 248, 212, .60)");
      grain.style.setProperty("--cyclus-g06-grain-core", "rgba(144, 230, 152, .24)");
      grain.style.setProperty("--cyclus-g06-grain-glow", "rgba(186, 242, 190, .09)");
      grain.style.setProperty("--cyclus-g06-grain-blend", "screen");
      grain.style.setProperty(
        "--cyclus-g06-grain-opacity",
        String(0.10 + visualLevel * 0.22 + leaderLevel * 0.06 + strength * 0.08)
      );
    } else {
      grain.style.setProperty("--cyclus-g06-grain-fill", "rgba(5, 7, 8, .94)");
      grain.style.setProperty("--cyclus-g06-grain-edge", "rgba(122, 130, 132, .46)");
      grain.style.setProperty("--cyclus-g06-grain-core", "rgba(28, 34, 36, .26)");
      grain.style.setProperty("--cyclus-g06-grain-glow", "rgba(70, 78, 80, .09)");
      grain.style.setProperty("--cyclus-g06-grain-blend", "multiply");
      grain.style.setProperty(
        "--cyclus-g06-grain-opacity",
        String(0.12 + visualLevel * 0.24 + leaderLevel * 0.08 + strength * 0.08)
      );
    }

    layer.appendChild(grain);
  });
}

function scheduleCb06G06G3AdaptiveRadialControlGrainSpread() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const run = () => {
    window.requestAnimationFrame(() => {
      applyCb06G06G3AdaptiveRadialControlGrainSpread();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  } else {
    run();
  }

  window.addEventListener("pageshow", run);
  window.addEventListener("resize", run);
  window.CYCLUS_G06_REFRESH_ADAPTIVE_GRAIN_SPREAD = run;
}

scheduleCb06G06G3AdaptiveRadialControlGrainSpread();
