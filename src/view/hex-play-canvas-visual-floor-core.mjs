export const CYCLUS_HEX_PLAY_CANVAS_VISUAL_FLOOR_CORE_PHASE_ID = "CB-06-PERF-01-accepted-floor-canvas-runtime";

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgElement(tagName) {
  return document.createElementNS(SVG_NS, tagName);
}

function getViewportSize() {
  return {
    width: Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0, 320),
    height: Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0, 320)
  };
}

function getHexRadius(width) {
  if (width <= 520) return 5;
  if (width <= 920) return 6;
  if (width <= 1400) return 7;
  return 8;
}

function createHexPointList(cx, cy, radius) {
  const points = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = (Math.PI / 180) * (30 + index * 60);
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push({ x, y });
  }
  return points;
}

function createHexPoints(cx, cy, radius) {
  return createHexPointList(cx, cy, radius)
    .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(" ");
}

function parseCssPixelValue(value, fallback) {
  const parsed = Number.parseFloat(String(value || "").replace("px", ""));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readCssValue(node, name, fallback) {
  const value = window.getComputedStyle(node).getPropertyValue(name).trim();
  return value || fallback;
}

function getFloorStyle(target) {
  const root = document.documentElement;
  const computed = window.getComputedStyle(target);
  const rootComputed = window.getComputedStyle(root);
  const hasGapDominance = root.dataset.cyclusG06GapDominance === "1";
  const mode = root.dataset.cyclusG06GapDominanceMode || "neutral";

  const fill = computed.getPropertyValue("--cyclus-g06-natural-canvas-fill-lift").trim() ||
    computed.getPropertyValue("--hex-play-fill").trim() ||
    "rgba(190, 200, 200, .132)";

  const stroke = hasGapDominance
    ? readCssValue(root, "--cyclus-g06-gap-stroke", "rgba(226, 232, 230, .38)")
    : computed.getPropertyValue("--hex-play-stroke").trim() || "rgba(226, 232, 230, .34)";

  const strokeWidth = hasGapDominance
    ? parseCssPixelValue(rootComputed.getPropertyValue("--cyclus-g06-gap-width"), 0.76)
    : 0.72;

  const strokeOpacity = hasGapDominance
    ? parseCssPixelValue(rootComputed.getPropertyValue("--cyclus-g06-gap-opacity"), 0.80)
    : 1;

  const glowA = hasGapDominance
    ? readCssValue(root, "--cyclus-g06-gap-line-glow-a", mode === "player" ? "rgba(190, 246, 236, .185)" : "rgba(158, 226, 216, .145)")
    : "rgba(158, 226, 216, .100)";
  const glowB = hasGapDominance
    ? readCssValue(root, "--cyclus-g06-gap-line-glow-b", mode === "player" ? "rgba(210, 246, 240, .095)" : "rgba(184, 232, 224, .075)")
    : "rgba(184, 232, 224, .045)";

  return { fill, stroke, strokeWidth, strokeOpacity, glowA, glowB, mode, hasGapDominance };
}

function ensureCanvas(target) {
  if (target instanceof HTMLCanvasElement) return target;

  const parent = target.parentElement;
  if (!parent) return null;

  const canvas = document.createElement("canvas");
  canvas.id = target.id || "hexPlayFloorCanvas";
  canvas.className = target.className || "cyclus-hex-play-floor-svg";
  canvas.setAttribute("aria-hidden", "true");
  canvas.setAttribute("data-cyclus-accepted-floor-canvas", "1");
  parent.replaceChild(canvas, target);
  return canvas;
}

function buildVirtualHexCells(width, height, radius) {
  const hexWidth = Math.sqrt(3) * radius;
  const verticalStep = radius * 1.5;
  const columns = Math.ceil(width / hexWidth) + 8;
  const rows = Math.ceil(height / verticalStep) + 8;
  const cells = [];

  for (let row = -4; row < rows; row += 1) {
    const cy = row * verticalStep;
    const rowOffset = row % 2 === 0 ? 0 : hexWidth / 2;
    for (let column = -4; column < columns; column += 1) {
      const cx = column * hexWidth + rowOffset;
      cells.push({
        index: cells.length,
        cx,
        cy,
        width: hexWidth,
        height: radius * 2,
        left: cx - hexWidth / 2,
        top: cy - radius,
        right: cx + hexWidth / 2,
        bottom: cy + radius
      });
    }
  }

  return { cells, columns, rows, hexWidth, verticalStep };
}

function drawHexPath(ctx, cx, cy, radius) {
  const points = createHexPointList(cx, cy, radius);
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
}

function exposePerfReceipt(values) {
  if (typeof window === "undefined") return;
  const previous = window.CYCLUS_PERF_RECEIPT || {};
  window.CYCLUS_PERF_RECEIPT = {
    ...previous,
    phaseId: CYCLUS_HEX_PLAY_CANVAS_VISUAL_FLOOR_CORE_PHASE_ID,
    route: window.location.pathname,
    timestamp: new Date().toISOString(),
    ...values
  };
  window.CYCLUS_ACCEPTED_FLOOR_RUNTIME_RECEIPT = {
    phaseId: CYCLUS_HEX_PLAY_CANVAS_VISUAL_FLOOR_CORE_PHASE_ID,
    acceptedFloorPreserved: true,
    renderer: values.floorRenderer,
    mainDomHexCells: values.mainDomHexCells,
    virtualHexCells: values.virtualHexCells,
    floorRenderMs: values.floorRenderMs,
    adaptiveGrainGeometryExposed: true,
    timestamp: new Date().toISOString()
  };
}

export function renderHexFloor(target) {
  const startedAt = performance.now();
  const canvas = ensureCanvas(target);
  if (!canvas) return 0;

  const { width, height } = getViewportSize();
  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  const radius = getHexRadius(width);
  const layout = buildVirtualHexCells(width, height, radius);

  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.setAttribute("width", String(canvas.width));
  canvas.setAttribute("height", String(canvas.height));
  canvas.setAttribute("data-cyclus-floor-renderer", "accepted-canvas");

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return 0;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(dpr, dpr);

  const style = getFloorStyle(canvas);
  const drawCells = (strokeStyle, lineWidth, alpha, shadowBlur = 0, shadowColor = "transparent", fill = false) => {
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.globalAlpha = alpha;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowColor = shadowColor;
    ctx.fillStyle = style.fill;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const cell of layout.cells) {
      drawHexPath(ctx, cell.cx, cell.cy, radius);
      if (fill) ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  drawCells(style.glowB, Math.max(1.05, style.strokeWidth * 1.95), 0.42, 0, "transparent", false);
  drawCells(style.glowA, Math.max(0.92, style.strokeWidth * 1.38), 0.48, 0, "transparent", false);
  drawCells(style.stroke, style.strokeWidth, style.strokeOpacity, 0, "transparent", true);

  ctx.restore();

  const floorRect = canvas.getBoundingClientRect();
  const cellsForRuntime = layout.cells.map((cell) => ({
    index: cell.index,
    left: floorRect.left + cell.left,
    top: floorRect.top + cell.top,
    right: floorRect.left + cell.right,
    bottom: floorRect.top + cell.bottom,
    width: cell.width,
    height: cell.height,
    x: floorRect.left + cell.cx,
    y: floorRect.top + cell.cy,
    cx: cell.cx,
    cy: cell.cy
  }));

  window.__CYCLUS_ACCEPTED_FLOOR_GEOMETRY__ = {
    phaseId: CYCLUS_HEX_PLAY_CANVAS_VISUAL_FLOOR_CORE_PHASE_ID,
    renderer: "accepted-canvas",
    viewportWidth: width,
    viewportHeight: height,
    devicePixelRatio: dpr,
    radius,
    virtualHexCells: cellsForRuntime,
    virtualHexCellCount: cellsForRuntime.length,
    generatedAt: new Date().toISOString()
  };

  exposePerfReceipt({
    floorRenderer: "accepted-canvas",
    acceptedFloorPreserved: true,
    mainDomHexCells: document.querySelectorAll(".cyclus-hex-play-cell").length,
    virtualHexCells: cellsForRuntime.length,
    floorRenderMs: Number((performance.now() - startedAt).toFixed(2)),
    floorViewport: `${width}x${height}`,
    floorDevicePixelRatio: dpr
  });

  return cellsForRuntime.length;
}

export const __CYCLUS_PERF01_TEST_ONLY__ = {
  createHexPoints,
  buildVirtualHexCells,
  getHexRadius
};
