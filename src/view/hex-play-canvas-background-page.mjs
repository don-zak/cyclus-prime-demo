import { createRecoveredElementButtons } from "./recovered-element-buttons.mjs";
import { renderHexFloor } from "./hex-play-canvas-visual-floor-core.mjs";

export const CYCLUS_HEX_PLAY_CANVAS_BACKGROUND_PAGE_PHASE_ID = "CB-06-H-06D-3C-accepted-parallel-light-background";

const NYAR = "n" + String.fromCharCode(0x2019) + "yar";

const COPY = Object.freeze({
  player: "اللاعب",
  time: "الوقت",
  pause: "إيقاف",
  sound: "الصوت",
  menu: "القائمة",
  results: "النتائج",
  closeMenu: "إغلاق",
  endSession: "إنهاء الجلسة",
  firstMinuteTitle: "نصائح الدقيقة الأولى",
  firstMinuteBody: "ابدأ من التوازن. اختر الموضع أولًا، ثم احسمه بعنصر. السيطرة لا تُحسم من نقلة واحدة.",
  advice: "",
  nyar: NYAR
});

function createNode(tagName, className, textContent) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (textContent !== undefined && textContent !== null) node.textContent = textContent;
  return node;
}

function createSvgElement(tagName) {
  return document.createElementNS("http://www.w3.org/2000/svg", tagName);
}

function applyStaticPalette() {
  document.documentElement.style.setProperty("--hex-play-base", "#090d0f");
  document.documentElement.style.setProperty("--hex-play-fill", "rgba(184, 194, 194, .105)");
  document.documentElement.style.setProperty("--hex-play-stroke", "rgba(226, 232, 230, .34)");
  document.documentElement.style.setProperty("--hex-play-tint", "rgba(196, 204, 204, .18)");
  document.body.dataset.hexPlayShapeId = "3";
  document.body.dataset.hexPlayGroup = "group_1";
  document.body.dataset.hexPlayPalette = "chromium-lab-metal";
  document.body.dataset.hexPlayLanguage = document.documentElement.lang || "ar";
}

function ensureBackgroundFrameRuntimeStyle() {
  const styleId = "cyclus-h06d3c-background-frame-runtime-safety";
  if (document.getElementById(styleId)) return;
  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = "html[data-cyclus-h02-runtime-frozen=\"1\"], body[data-cyclus-h02-runtime-frozen=\"1\"] { pointer-events: none !important; user-select: none !important; }";
  document.head.appendChild(style);
}

function applyBackgroundFrameFlags() {
  document.documentElement.dataset.cyclusG05LayoutR2 = "1";
  document.body.dataset.cyclusG05LayoutR2 = "1";
  document.documentElement.dataset.cyclusH02RuntimeFrozen = "1";
  document.body.dataset.cyclusH02RuntimeFrozen = "1";
  document.documentElement.dataset.cyclusH02FullCanvasFrame = "1";
  document.body.dataset.cyclusH02FullCanvasFrame = "1";
  document.documentElement.dataset.cyclusH02ShapeSurfaceSkipped = "1";
  document.body.dataset.cyclusH02ShapeSurfaceSkipped = "1";
  document.documentElement.dataset.cyclusH02VisualCapsSkipped = "1";
  document.body.dataset.cyclusH02VisualCapsSkipped = "1";
  document.documentElement.dataset.cyclusH02AdaptiveGrainScheduleSkipped = "1";
  document.body.dataset.cyclusH02AdaptiveGrainScheduleSkipped = "1";
  document.documentElement.dataset.cyclusH06dParallelBackgroundRoute = "1";
  document.body.dataset.cyclusH06dParallelBackgroundRoute = "1";
  document.documentElement.dataset.cyclusH02FrameShapeHidden = "1";
  ensureBackgroundFrameRuntimeStyle();
}
function buildScoreCard(id, className, label, value) {
  const card = createNode("article", "cyclus-hex-play-glass-card cyclus-hex-play-score-card " + className);
  card.appendChild(createNode("span", null, label));
  const valueNode = createNode("strong", null, value);
  valueNode.id = id;
  card.appendChild(valueNode);
  return card;
}

function buildHudLeft() {
  const left = createNode("section", "cyclus-hex-play-hud-left");
  left.appendChild(buildScoreCard("hexPlayPlayerScoreValue", "cyclus-hex-play-player-score", COPY.player, "050"));
  left.appendChild(buildScoreCard("hexPlayNyarScoreValue", "cyclus-hex-play-nyar-score", COPY.nyar, "050"));
  return left;
}

function buildHudRight() {
  const right = createNode("section", "cyclus-hex-play-hud-right");
  const row = createNode("div", "cyclus-hex-play-status-row");

  const timeCard = createNode("article", "cyclus-hex-play-glass-card cyclus-hex-play-time-card");
  timeCard.appendChild(createNode("span", null, COPY.time));
  const timeValue = createNode("strong", null, "0:00");
  timeValue.id = "hexPlayTimerValue";
  timeCard.appendChild(timeValue);

  const inlinePause = createNode("button", "cyclus-hex-play-inline-control", COPY.pause);
  inlinePause.id = "hexPlayPauseInlineButton";
  inlinePause.type = "button";
  inlinePause.disabled = true;

  const inlineSound = createNode("button", "cyclus-hex-play-inline-control cyclus-hex-play-sound-icon-button", "🔇");
  inlineSound.id = "hexPlaySoundInlineButton";
  inlineSound.type = "button";
  inlineSound.disabled = true;

  const menuWrap = createNode("div", "cyclus-hex-play-menu-wrap");
  const menuButton = createNode("button", "cyclus-hex-play-menu-button", "☰");
  menuButton.id = "hexPlayMenuButton";
  menuButton.type = "button";
  menuButton.disabled = true;
  const menuCard = createNode("div", "cyclus-hex-play-menu-card");
  menuCard.id = "hexPlayMenuCard";
  menuCard.hidden = true;
  menuWrap.appendChild(menuButton);
  menuWrap.appendChild(menuCard);

  row.appendChild(timeCard);
  row.appendChild(inlinePause);
  row.appendChild(inlineSound);
  row.appendChild(menuWrap);
  right.appendChild(row);

  const advice = createNode("p", "cyclus-hex-play-advice", COPY.advice);
  advice.id = "hexPlayAdviceText";
  right.appendChild(advice);

  return right;
}

function buildFirstMinuteTips() {
  const card = createNode("aside", "cyclus-hex-play-minute-tips");
  card.id = "hexPlayMinuteTips";
  const header = createNode("div", "cyclus-hex-play-minute-tips-header");
  header.appendChild(createNode("strong", null, COPY.firstMinuteTitle));
  const close = createNode("button", "cyclus-hex-play-minute-tips-close", "×");
  close.type = "button";
  close.disabled = true;
  header.appendChild(close);
  card.appendChild(header);
  card.appendChild(createNode("p", null, COPY.firstMinuteBody));
  return card;
}

function buildElementDock() {
  const dock = createNode("nav", "cyclus-hex-play-elements cyclus-recovered-element-buttons");
  dock.setAttribute("aria-label", "Element buttons");
  createRecoveredElementButtons({ root: dock, onSelect: () => {} });
  dock.querySelectorAll("button").forEach((button) => {
    button.disabled = true;
    button.tabIndex = -1;
  });
  return dock;
}

function buildHiddenShapeStage() {
  const shapeStage = createNode("section", "cyclus-hex-play-shape-stage");
  shapeStage.id = "hexPlayShapeStage";

  const shapeSurfaceHost = createNode("div", "cyclus-hex-play-shape-surface-host");
  shapeSurfaceHost.id = "hexPlayShapeSurfaceHost";
  shapeSurfaceHost.dataset.cyclusH02ShapeSurfaceSkipped = "1";
  shapeStage.dataset.cyclusH02ShapeSurfaceSkipped = "1";

  const controlGrass = createNode("section", "cyclus-control-grass");
  const controlLeak = createNode("section", "cyclus-control-leak");
  const controlDark = createNode("section", "cyclus-control-dark");
  const controlCracks = createNode("section", "cyclus-control-cracks");
  for (const node of [controlGrass, controlLeak, controlDark, controlCracks]) {
    node.setAttribute("aria-hidden", "true");
    shapeStage.appendChild(node);
  }

  shapeStage.appendChild(shapeSurfaceHost);
  return shapeStage;
}

function buildBackgroundPage() {
  applyBackgroundFrameFlags();
  const app = document.getElementById("hexPlayCanvasApp");
  if (!app) throw new Error("Missing #hexPlayCanvasApp");
  while (app.firstChild) app.removeChild(app.firstChild);

  const floor = createNode("section", "cyclus-hex-play-floor");
  const svg = createSvgElement("svg");
  svg.id = "hexPlayFloorSvg";
  svg.classList.add("cyclus-hex-play-floor-svg");
  floor.appendChild(svg);

  const floorLight = createNode("section", "cyclus-control-floor-light");
  floorLight.setAttribute("aria-hidden", "true");

  app.appendChild(floor);
  app.appendChild(floorLight);
  app.appendChild(buildHiddenShapeStage());
  app.appendChild(buildHudLeft());
  app.appendChild(buildHudRight());
  app.appendChild(buildFirstMinuteTips());
  app.appendChild(buildElementDock());

  const cellCount = renderHexFloor(svg);
  window.addEventListener("resize", () => {
    window.CYCLUS_HEX_PLAY_CANVAS_BACKGROUND_PAGE_RECEIPT = Object.freeze({
      ...window.CYCLUS_HEX_PLAY_CANVAS_BACKGROUND_PAGE_RECEIPT,
      cellCount: renderHexFloor(svg),
      resized: true
    });
  });

  document.documentElement.dataset.cyclusH02RuntimeFrozen = "1";
  document.documentElement.dataset.cyclusH02ShapeSurfaceSkipped = "1";
  document.documentElement.dataset.cyclusH02VisualCapsSkipped = "1";
  document.documentElement.dataset.cyclusH02AdaptiveGrainScheduleSkipped = "1";
  document.documentElement.dataset.cyclusH06dParallelBackgroundRoute = "1";
  document.documentElement.dataset.cyclusH02FrameShapeHidden = "1";

  document.body.dataset.cyclusH02RuntimeFrozen = "1";
  document.body.dataset.cyclusH02ShapeSurfaceSkipped = "1";
  document.body.dataset.cyclusH02VisualCapsSkipped = "1";
  document.body.dataset.cyclusH02AdaptiveGrainScheduleSkipped = "1";
  document.body.dataset.cyclusH06dParallelBackgroundRoute = "1";

  window.CYCLUS_HEX_PLAY_CANVAS_BACKGROUND_PAGE_RECEIPT = Object.freeze({
    phaseId: CYCLUS_HEX_PLAY_CANVAS_BACKGROUND_PAGE_PHASE_ID,
    mounted: true,
    parallelRouteOnly: true,
    visualChrome: true,
    exactFloorCore: true,
    noFullRuntimePage: true,
    noBackendRuntime: true,
    noLawRuntime: true,
    noAudioRuntime: true,
    noShapeSurfaceRuntime: true,
    runtimeFrozen: true,
    shapeSurfaceSkipped: true,
    visualCapsSkipped: true,
    adaptiveGrainScheduleSkipped: true,
    elementButtons: document.querySelectorAll(".cyclus-recovered-element-btn").length,
    cellCount
  });
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  applyStaticPalette();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildBackgroundPage, { once: true });
  } else {
    buildBackgroundPage();
  }
}



