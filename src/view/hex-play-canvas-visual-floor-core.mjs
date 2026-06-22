export const CYCLUS_HEX_PLAY_CANVAS_VISUAL_FLOOR_CORE_PHASE_ID = "CB-06-H-06D-1-visual-floor-core";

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

function createHexPoints(cx, cy, radius) {
  const points = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = (Math.PI / 180) * (30 + index * 60);
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return points.join(" ");
}

export function renderHexFloor(svg) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const { width, height } = getViewportSize();
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));

  const layer = createSvgElement("g");
  layer.classList.add("cyclus-hex-play-grid-layer");
  const radius = getHexRadius(width);
  const hexWidth = Math.sqrt(3) * radius;
  const verticalStep = radius * 1.5;
  const columns = Math.ceil(width / hexWidth) + 8;
  const rows = Math.ceil(height / verticalStep) + 8;
  let count = 0;

  for (let row = -4; row < rows; row += 1) {
    const cy = row * verticalStep;
    const rowOffset = row % 2 === 0 ? 0 : hexWidth / 2;
    for (let column = -4; column < columns; column += 1) {
      const cx = column * hexWidth + rowOffset;
      const cell = createSvgElement("polygon");
      cell.setAttribute("class", "cyclus-hex-play-cell");
      cell.setAttribute("points", createHexPoints(cx, cy, radius));
      layer.appendChild(cell);
      count += 1;
    }
  }

  svg.appendChild(layer);
  return count;
}
