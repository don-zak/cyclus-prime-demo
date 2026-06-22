
/* CB-06-G-06G5 - Opaque paint cap for activated slots.
   Accepted browser-preview direction: viewport-level paint cap.
   Visual-only: no score, turn, unlock, n\u2019yar, storage, network, or audio changes. */

const OVERLAY_ID = "cyclus-g06g5-viewport-paint-cap";
let pending = false;

function solidifyPaintColor(value) {
  const text = String(value || "");
  const srgb = text.match(/color\(srgb\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)(?:\s*\/\s*[0-9.]+)?\)/i);
  if (srgb) {
    return "rgb(" + Math.round(Number(srgb[1]) * 255) + ", " + Math.round(Number(srgb[2]) * 255) + ", " + Math.round(Number(srgb[3]) * 255) + ")";
  }
  const rgba = text.match(/rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:[,\s/]+[0-9.]+)?\s*\)/i);
  if (rgba) {
    return "rgb(" + Math.round(Number(rgba[1])) + ", " + Math.round(Number(rgba[2])) + ", " + Math.round(Number(rgba[3])) + ")";
  }
  return text || "rgb(42, 158, 96)";
}

function viewportPointsFromPolygon(polygon) {
  const matrix = polygon.getScreenCTM?.();
  if (!matrix || typeof DOMPoint === "undefined") return "";
  const points = String(polygon.getAttribute("points") || "")
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(",").map(Number))
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));

  return points.map(([x, y]) => {
    const point = new DOMPoint(x, y).matrixTransform(matrix);
    return point.x.toFixed(2) + "," + point.y.toFixed(2);
  }).join(" ");
}

function appendPaintPolygon(layer, points, fill, stroke, strokeWidth, role) {
  const namespace = "http://www.w3.org/2000/svg";
  const polygon = document.createElementNS(namespace, "polygon");
  polygon.setAttribute("points", points);
  polygon.setAttribute("data-cyclus-g06g5-paint-role", role);
  polygon.setAttribute("fill", fill);
  polygon.setAttribute("fill-opacity", role === "outline" ? "0" : "1");
  polygon.setAttribute("stroke", stroke);
  polygon.setAttribute("stroke-width", String(strokeWidth));
  polygon.setAttribute("stroke-linejoin", "round");
  polygon.setAttribute("stroke-opacity", "1");
  polygon.setAttribute("opacity", "1");
  polygon.style.pointerEvents = "none";
  polygon.style.mixBlendMode = "normal";
  polygon.style.filter = "none";
  layer.appendChild(polygon);
}

function findActivatedSlots() {
  return Array.from(document.querySelectorAll([
    ".cyclus-hex-play-shape-stage polygon.slot[data-player-activated=\"true\"]",
    ".cyclus-hex-play-shape-stage polygon.slot[data-nyar-activated=\"true\"]",
    ".cyclus-hex-play-shape-stage polygon.slot[data-confirmed=\"true\"]",
    ".cyclus-hex-play-shape-stage polygon.slot[data-nyar-confirmed=\"true\"]"
  ].join(",")));
}

export function updateCb06G06G5OpaquePaintCap() {
  if (typeof window === "undefined" || typeof document === "undefined") return { painted: 0 };

  document.getElementById(OVERLAY_ID)?.remove();

  const activeSlots = findActivatedSlots();
  if (!activeSlots.length) {
    document.documentElement.removeAttribute("data-cyclus-g06g5-paint-cap");
    return { painted: 0 };
  }

  const namespace = "http://www.w3.org/2000/svg";
  const overlay = document.createElementNS(namespace, "svg");
  overlay.id = OVERLAY_ID;
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("focusable", "false");
  overlay.setAttribute("width", String(window.innerWidth));
  overlay.setAttribute("height", String(window.innerHeight));
  overlay.setAttribute("viewBox", "0 0 " + window.innerWidth + " " + window.innerHeight);
  overlay.style.position = "fixed";
  overlay.style.inset = "0";
  overlay.style.width = "100vw";
  overlay.style.height = "100vh";
  overlay.style.zIndex = "38";
  overlay.style.pointerEvents = "none";
  overlay.style.mixBlendMode = "normal";
  overlay.style.filter = "none";
  overlay.style.opacity = "1";

  let painted = 0;
  for (const slot of activeSlots) {
    const points = viewportPointsFromPolygon(slot);
    if (!points) continue;

    const computed = getComputedStyle(slot);
    const fill = solidifyPaintColor(computed.fill);
    const stroke = solidifyPaintColor(computed.stroke && computed.stroke !== "none" ? computed.stroke : fill);
    const strokeWidth = Math.max(2.6, Number.parseFloat(computed.strokeWidth || "2.6") || 2.6);

    appendPaintPolygon(overlay, points, fill, fill, strokeWidth + 2.2, "undercoat");
    appendPaintPolygon(overlay, points, fill, "none", 0, "cap");
    appendPaintPolygon(overlay, points, "none", stroke, strokeWidth, "outline");
    painted += 1;
  }

  if (painted) {
    document.body.appendChild(overlay);
    document.documentElement.dataset.cyclusG06G5PaintCap = "1";
  }

  return { painted, visualOnly: true, noGlow: true, viewportOverlay: true };
}

export function queueCb06G06G5OpaquePaintCapUpdate() {
  if (typeof window === "undefined" || pending) return;
  pending = true;
  const run = () => {
    pending = false;
    updateCb06G06G5OpaquePaintCap();
  };
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(run);
  } else {
    window.setTimeout(run, 0);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("resize", queueCb06G06G5OpaquePaintCapUpdate, { passive: true });
  window.CYCLUS_CB06G06G5_UPDATE_PAINT_CAP = updateCb06G06G5OpaquePaintCap;
}

