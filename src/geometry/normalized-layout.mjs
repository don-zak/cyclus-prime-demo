export function createNormalizedLayout({ width = 1000, height = 1000, margin = 0.08 } = {}) {
  const size = Math.min(width, height);
  const radius = size * (0.5 - margin);
  return Object.freeze({
    width,
    height,
    centerX: width / 2,
    centerY: height / 2,
    radius,
    innerRadius: radius * 0.46,
    safeRadius: radius * 0.92,
  });
}

export function pointAt({ centerX, centerY, radius, angle }) {
  return Object.freeze({ x: centerX + radius * Math.cos(angle), y: centerY + radius * Math.sin(angle) });
}

export function polygonPoints(points) {
  return points.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');
}
