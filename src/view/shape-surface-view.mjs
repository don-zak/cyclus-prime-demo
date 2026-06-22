import { createShapeSlotMap } from '../geometry/shape-slot-map.mjs';
import { polygonPoints } from '../geometry/normalized-layout.mjs';

function clampScale(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 1;
  return Math.max(0.65, Math.min(3.25, parsed));
}

function appendTo(group, node) {
  group.append(node);
  return node;
}

function collectPointBounds(points, bounds) {
  for (const point of points || []) {
    if (!point) continue;
    const x = Number(point.x);
    const y = Number(point.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    bounds.minX = Math.min(bounds.minX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.maxY = Math.max(bounds.maxY, y);
  }
}

function getMapVisualBounds(map) {
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

  collectPointBounds(map.shell, bounds);

  for (const line of map.partitions || []) {
    collectPointBounds([line.from, line.to], bounds);
  }

  for (const slot of map.slots || []) {
    collectPointBounds(slot.points, bounds);
  }

  if (!Number.isFinite(bounds.minX) || !Number.isFinite(bounds.minY) || !Number.isFinite(bounds.maxX) || !Number.isFinite(bounds.maxY)) {
    return Object.freeze({ x: 0, y: 0, width: 1000, height: 1000, cx: 500, cy: 500, size: 1000 });
  }

  const rawWidth = Math.max(1, bounds.maxX - bounds.minX);
  const rawHeight = Math.max(1, bounds.maxY - bounds.minY);
  const rawSize = Math.max(rawWidth, rawHeight);
  const pad = Math.max(28, rawSize * 0.13);
  const width = rawWidth + pad * 2;
  const height = rawHeight + pad * 2;

  return Object.freeze({
    x: bounds.minX - pad,
    y: bounds.minY - pad,
    width,
    height,
    cx: (bounds.minX + bounds.maxX) / 2,
    cy: (bounds.minY + bounds.maxY) / 2,
    size: Math.max(width, height)
  });
}

export function renderShapeSurface(
  container,
  {
    shape = 3,
    selectedSlot = null,
    confirmedSlot = null,
    nyarSlot = null,
    playerActivations = [],
    nyarActivations = [],
    frozen = false,
    elementColor = '#4CAF50',
    nyarElementColor = 'rgba(255, 92, 118, .92)',
    surfaceScale = 1,
    onSlotSelect = () => {}
  } = {}
) {
  const map = createShapeSlotMap(shape, { width: 1000, height: 1000 });
  const safeScale = clampScale(surfaceScale);
  const bounds = getMapVisualBounds(map);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'shape-surface');
  svg.setAttribute('viewBox', `${bounds.x.toFixed(2)} ${bounds.y.toFixed(2)} ${bounds.width.toFixed(2)} ${bounds.height.toFixed(2)}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${map.shapeFamily} shape ${shape}`);
  svg.style.setProperty('--active-element-color', elementColor);
  svg.style.setProperty('--nyar-element-color', nyarElementColor);

  const playerActivationMap = new Map(
    (Array.isArray(playerActivations) ? playerActivations : [])
      .filter((activation) => activation && Number.isFinite(Number(activation.slotIndex)))
      .map((activation) => [Number(activation.slotIndex), activation])
  );
  const nyarActivationMap = new Map(
    (Array.isArray(nyarActivations) ? nyarActivations : [])
      .filter((activation) => activation && Number.isFinite(Number(activation.slotIndex)))
      .map((activation) => [Number(activation.slotIndex), activation])
  );

  svg.dataset.shape = String(shape);
  svg.dataset.shapeFamily = map.shapeFamily;
  svg.dataset.visualReference = map.visualReference;
  svg.dataset.frozen = String(frozen);
  svg.dataset.surfaceScale = safeScale.toFixed(2);
  svg.dataset.cyclusCb06ViewboxFit = 'true';
  svg.dataset.cyclusCb06CenteredSurface = 'true';

  const bg = document.createElementNS(svg.namespaceURI, 'ellipse');
  bg.setAttribute('class', 'surface-bg');
  bg.setAttribute('cx', bounds.cx.toFixed(2));
  bg.setAttribute('cy', bounds.cy.toFixed(2));
  bg.setAttribute('rx', (bounds.width * 0.52).toFixed(2));
  bg.setAttribute('ry', (bounds.height * 0.52).toFixed(2));
  svg.append(bg);

  const content = document.createElementNS(svg.namespaceURI, 'g');
  content.setAttribute('class', 'shape-surface-content');
  content.setAttribute('data-cyclus-cb06-no-runtime-transform', 'true');
  svg.append(content);

  if (map.shell.length) {
    const shell = document.createElementNS(svg.namespaceURI, 'polygon');
    shell.setAttribute('class', 'star-shell');
    shell.setAttribute('points', polygonPoints(map.shell));
    appendTo(content, shell);
  }

  for (const line of map.partitions) {
    const path = document.createElementNS(svg.namespaceURI, 'line');
    path.setAttribute('class', 'partition-line');
    path.setAttribute('x1', line.from.x.toFixed(2));
    path.setAttribute('y1', line.from.y.toFixed(2));
    path.setAttribute('x2', line.to.x.toFixed(2));
    path.setAttribute('y2', line.to.y.toFixed(2));
    appendTo(content, path);
  }

  for (const slot of map.slots) {
    const isSelected = slot.slotIndex === selectedSlot;
    const playerActivation = playerActivationMap.get(slot.slotIndex);
    const nyarActivation = nyarActivationMap.get(slot.slotIndex);
    const isConfirmed = Boolean(playerActivation) || slot.slotIndex === confirmedSlot;
    const isNyarConfirmed = Boolean(nyarActivation) || slot.slotIndex === nyarSlot;
    const polygon = document.createElementNS(svg.namespaceURI, 'polygon');
    polygon.setAttribute('class', 'slot');
    polygon.setAttribute('tabindex', frozen ? '-1' : '0');
    polygon.setAttribute('role', 'button');
    polygon.setAttribute('data-slot', String(slot.slotIndex));
    polygon.setAttribute('data-slot-index', String(slot.slotIndex));
    polygon.setAttribute('data-kind', slot.kind);
    polygon.setAttribute('data-visual-role', slot.visualRole ?? slot.kind);
    polygon.setAttribute('data-confirmed', String(isConfirmed));
    polygon.setAttribute('data-player-activated', String(Boolean(playerActivation)));
    polygon.setAttribute('data-nyar-confirmed', String(isNyarConfirmed));
    polygon.setAttribute('data-nyar-activated', String(Boolean(nyarActivation)));
    if (playerActivation?.color) polygon.style.setProperty('--slot-element-color', playerActivation.color);
    if (nyarActivation?.color) polygon.style.setProperty('--slot-nyar-color', nyarActivation.color);
    polygon.setAttribute('aria-label', `slot ${slot.slotIndex}`);
    polygon.setAttribute('aria-selected', String(isSelected));
    polygon.setAttribute('aria-disabled', String(frozen));
    polygon.setAttribute('points', polygonPoints(slot.points));
    polygon.addEventListener('click', () => {
      if (!frozen) onSlotSelect(slot.slotIndex);
    });
    polygon.addEventListener('keydown', (event) => {
      if (!frozen && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        onSlotSelect(slot.slotIndex);
      }
    });
    appendTo(content, polygon);
  }

  const center = document.createElementNS(svg.namespaceURI, 'circle');
  center.setAttribute('class', 'star-core');
  center.setAttribute('cx', String(map.center?.x ?? bounds.cx));
  center.setAttribute('cy', String(map.center?.y ?? bounds.cy));
  center.setAttribute('r', String(map.centerVisualRadius ?? (shape >= 7 ? 76 + shape * 4 : 48)));
  appendTo(content, center);

  container.replaceChildren(svg);
  return { svg, map, bounds };
}
