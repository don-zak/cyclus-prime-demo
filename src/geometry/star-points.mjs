import { pointAt } from './normalized-layout.mjs';

export function createStarPoints({ vertices = 5, centerX = 500, centerY = 500, outerRadius = 300, innerRadius = 140, startAngle = -Math.PI / 2 } = {}) {
  if (vertices < 3) throw new Error('A CYCLUS star needs at least 3 vertices.');
  const points = [];
  const total = vertices * 2;
  const step = Math.PI / vertices;
  for (let i = 0; i < total; i += 1) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    points.push(pointAt({ centerX, centerY, radius, angle: startAngle + i * step }));
  }
  return points;
}

export function createRadialPartitionLines({ vertices = 7, centerX = 500, centerY = 500, radius = 340, startAngle = -Math.PI / 2 } = {}) {
  const lines = [];
  const step = (Math.PI * 2) / vertices;
  for (let i = 0; i < vertices; i += 1) {
    lines.push({
      from: { x: centerX, y: centerY },
      to: pointAt({ centerX, centerY, radius, angle: startAngle + i * step }),
    });
  }
  return lines;
}
