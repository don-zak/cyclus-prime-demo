export const CYCLUS_SHARED_FULL_PLAY_CANVAS_BACKGROUND_PHASE_ID = "CB_06_H_06D_4_SHARED_LIGHT_BACKGROUND_IFRAME";

const ROOT_ID = "cyclus-shared-full-play-canvas-background";
const STYLE_ID = "cyclus-shared-full-play-canvas-background-style";

const SUPPORTED_BACKGROUND_LANGUAGES = Object.freeze(["ar", "en", "fr", "zh"]);

function normalizeBackgroundLang(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return null;

  for (const lang of SUPPORTED_BACKGROUND_LANGUAGES) {
    if (raw === lang || raw.startsWith(lang + "-") || raw.startsWith(lang + "_")) {
      return lang;
    }
  }

  return null;
}

function getLang() {
  const params = new URLSearchParams(window.location.search);
  return normalizeBackgroundLang(params.get("lang")) ||
    normalizeBackgroundLang(document.documentElement.lang) ||
    "ar";
}

function getPlayCanvasUrl() {
  const url = new URL("hex-play-canvas-background.html", window.location.href);
  url.searchParams.set("lang", getLang());
  url.searchParams.set("shape", "3");
  return url.pathname + url.search;
}

function ensureStyle() {
  let style = document.getElementById(STYLE_ID);
  if (style) return;

  style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = [
    "#cyclus-shared-full-play-canvas-background {",
    "  position: fixed !important;",
    "  inset: 0 !important;",
    "  z-index: 0 !important;",
    "  overflow: hidden !important;",
    "  pointer-events: none !important;",
    "  background: #05080d !important;",
    "  isolation: isolate !important;",
    "}",
    "#cyclus-shared-full-play-canvas-background iframe {",
    "  position: absolute !important;",
    "  inset: 0 !important;",
    "  width: 100vw !important;",
    "  height: 100vh !important;",
    "  border: 0 !important;",
    "  margin: 0 !important;",
    "  padding: 0 !important;",
    "  display: block !important;",
    "  pointer-events: none !important;",
    "  background: #05080d !important;",
    "}",
    "html[data-cyclus-h02-full-play-canvas='1'],",
    "body[data-cyclus-h02-full-play-canvas='1'] {",
    "  background: #05080d !important;",
    "}",
    "body[data-cyclus-h02-full-play-canvas='1'] > :not(#cyclus-shared-full-play-canvas-background):not(script):not(style) {",
    "  position: relative !important;",
    "  z-index: 2 !important;",
    "}"
  ].join("\n");

  document.head.appendChild(style);
}

function hideFramePlayShape(frame) {
  try {
    const doc = frame.contentDocument || frame.contentWindow?.document;
    if (!doc || !doc.documentElement || !doc.body) return;

    const selectors = [
      ".shape-surface",
      ".shape-surface-view",
      ".cyclus-approved-shape-surface",
      "[data-cyclus-shape-surface]",
      "[data-shape-surface]"
    ];

    for (const selector of selectors) {
      for (const node of Array.from(doc.querySelectorAll(selector))) {
        node.style.setProperty("display", "none", "important");
        node.style.setProperty("visibility", "hidden", "important");
        node.style.setProperty("opacity", "0", "important");
      }
    }

    doc.documentElement.dataset.cyclusH02FrameShapeHidden = "1";
  } catch {
  }
}

function injectFrameSafety(frame) {
  try {
    const doc = frame.contentDocument || frame.contentWindow?.document;
    if (!doc || !doc.documentElement || !doc.body) return;

    doc.documentElement.dataset.cyclusH02FullCanvasFrame = "1";
    doc.body.dataset.cyclusH02FullCanvasFrame = "1";

    hideFramePlayShape(frame);
    window.setTimeout(() => hideFramePlayShape(frame), 80);
    window.setTimeout(() => hideFramePlayShape(frame), 240);
    window.setTimeout(() => hideFramePlayShape(frame), 640);
    window.setTimeout(() => hideFramePlayShape(frame), 1200);

    let style = doc.getElementById("cyclus-h02-full-canvas-frame-safety");
    if (!style) {
      style = doc.createElement("style");
      style.id = "cyclus-h02-full-canvas-frame-safety";
      style.textContent = [
        "html, body {",
        "  pointer-events: none !important;",
        "  user-select: none !important;",
        "}",
        "a, button, input, select, textarea {",
        "  pointer-events: none !important;",
        "}",
        ".shape-surface,",
        ".shape-surface-view,",
        ".cyclus-approved-shape-surface,",
        "[data-cyclus-shape-surface],",
        "[data-shape-surface] {",
        "  display: none !important;",
        "  visibility: hidden !important;",
        "  opacity: 0 !important;",
        "}"
      ].join("\n");
      doc.head.appendChild(style);
    }
  } catch {
  }
}

export function mountCyclusSharedFullPlayCanvasBackground(options = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;

  ensureStyle();

  document.documentElement.dataset.cyclusH02FullPlayCanvas = "1";
  document.body.dataset.cyclusH02FullPlayCanvas = "1";

  let root = document.getElementById(ROOT_ID);
  if (!root) {
    root = document.createElement("section");
    root.id = ROOT_ID;
    root.setAttribute("aria-hidden", "true");
    root.dataset.cyclusH02FullCanvasBackground = "1";

    const frame = document.createElement("iframe");
    frame.title = "CYCLUS lightweight play canvas background";
    frame.tabIndex = -1;
    frame.loading = "eager";
    frame.src = options.src || getPlayCanvasUrl();
    frame.addEventListener("load", () => injectFrameSafety(frame));
    frame.addEventListener("error", () => {
      root.dataset.cyclusH02FullCanvasFallback = "1";
    });

    root.appendChild(frame);
    document.body.prepend(root);
  }

  const frame = root.querySelector("iframe");
  if (frame) {
    injectFrameSafety(frame);
  }

  return root;
}

export function unmountCyclusSharedFullPlayCanvasBackground() {
  document.getElementById(ROOT_ID)?.remove();
  document.documentElement.removeAttribute("data-cyclus-h02-full-play-canvas");
  document.body.removeAttribute("data-cyclus-h02-full-play-canvas");
}
