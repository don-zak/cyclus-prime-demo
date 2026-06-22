import { createNormalizedLayout, pointAt } from './normalized-layout.mjs';
import { createStarPoints } from './star-points.mjs';
import { createLozengeSlotMap } from './lozenge-slot-map.mjs';
import { getShapeFamily, normalizeShape } from '../core/shape-model.mjs';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createBoundaryPartitionLines({ vertices, centerX, centerY, radius, startAngle = -Math.PI / 2 }) {
  const lines = [];
  const step = (Math.PI * 2) / vertices;

  for (let i = 0; i < vertices; i += 1) {
    const boundaryAngle = startAngle + (i + 0.5) * step;

    lines.push(Object.freeze({
      index: i + 1,
      role: 'center_convergent_segment_boundary',
      from: Object.freeze({ x: centerX, y: centerY }),
      to: pointAt({ centerX, centerY, radius, angle: boundaryAngle }),
    }));
  }

  return Object.freeze(lines);
}

function getGenericClusterProfile(shape) {
  switch (shape) {
    case 3:
      return Object.freeze({
        orbitRatio: 0.194,
        outerRatio: 0.194,
        innerRatio: 0.27,
        centerVisualRatio: 0.082,
        visualReference: 'approved_capture_connected_cluster_3_tightened',
      });

    case 5:
      return Object.freeze({
        orbitRatio: 0.232,
        outerRatio: 0.142,
        innerRatio: 0.43,
        centerVisualRatio: 0.108,
        visualReference: 'approved_capture_connected_cluster_5_compact_non_overlap',
      });

    case 6:
      return Object.freeze({
        orbitRatio: 0.236,
        outerRatio: 0.118,
        innerRatio: 0.45,
        centerVisualRatio: 0.114,
        visualReference: 'approved_capture_connected_cluster_6_compact_non_overlap',
      });

    default:
      throw new Error(`Unsupported generic cluster shape: ${shape}`);
  }
}

function createGenericClusterSlots({ shape, layout }) {
  const centerX = layout.centerX;
  const centerY = layout.centerY;
  const baseRadius = layout.radius;
  const profile = getGenericClusterProfile(shape);
  const step = (Math.PI * 2) / shape;
  const orbitRadius = baseRadius * profile.orbitRatio;
  const outerRadius = baseRadius * profile.outerRatio;
  const innerRadius = outerRadius * profile.innerRatio;

  const slots = [];

  for (let i = 0; i < shape; i += 1) {
    const angle = -Math.PI / 2 + i * step;
    const center = pointAt({ centerX, centerY, radius: orbitRadius, angle });

    slots.push(Object.freeze({
      slotIndex: i + 1,
      kind: 'cluster_star',
      visualRole: 'connected_cluster_star_tip_to_tip_contact',
      connectionRule: 'connected_cluster_compact_without_visual_overlap',
      angle,
      center,
      orbitRadius,
      outerRadius,
      innerRadius,
      points: Object.freeze(createStarPoints({
        vertices: shape,
        centerX: center.x,
        centerY: center.y,
        outerRadius,
        innerRadius,
        startAngle: angle,
      })),
    }));
  }

  return Object.freeze({
    profile,
    slots: Object.freeze(slots),
  });
}

function createShapeFourConnectedSlots({ layout }) {
  const centerX = layout.centerX;
  const centerY = layout.centerY;
  const baseRadius = layout.radius;

  /*
    Shape 4 approved rule:
    four 4-point stars around an empty center.
    Each star has one arm connecting to its right neighbor
    and one arm connecting to its left neighbor.
    We rotate every 4-point star by 45 degrees so the diagonal arms
    touch neighbor arms instead of pointing only up/down/left/right.
  */
  const orbitRadius = baseRadius * 0.21;
  const outerRadius = baseRadius * 0.1485;
  const innerRadius = outerRadius * 0.34;
  const step = Math.PI / 2;

  const slots = [];

  for (let i = 0; i < 4; i += 1) {
    const angle = -Math.PI / 2 + i * step;
    const center = pointAt({ centerX, centerY, radius: orbitRadius, angle });

    slots.push(Object.freeze({
      slotIndex: i + 1,
      kind: 'cluster_star',
      visualRole: 'shape_4_neighbor_arm_connected_cluster',
      connectionRule: 'each_star_connects_to_left_and_right_neighbors_by_arms',
      angle,
      center,
      orbitRadius,
      outerRadius,
      innerRadius,
      points: Object.freeze(createStarPoints({
        vertices: 4,
        centerX: center.x,
        centerY: center.y,
        outerRadius,
        innerRadius,
        startAngle: angle + Math.PI / 4,
      })),
    }));
  }

  return Object.freeze({
    visualReference: 'approved_capture_connected_cluster_4_neighbor_arm_connection',
    centerVisualRatio: 0.078,
    slots: Object.freeze(slots),
  });
}

export function createShapeSlotMap(shapeValue, layoutInput = {}) {
  const shape = normalizeShape(shapeValue);
  const layout = createNormalizedLayout(layoutInput);
  const family = getShapeFamily(shape);

  if (family === 'segmented_star_family') {
    const outerRadius = layout.radius * clamp(0.87 - (shape - 7) * 0.015, 0.825, 0.87);
    const innerRatio = clamp(0.39 + (shape - 7) * 0.027, 0.39, 0.48);
    const innerRadius = outerRadius * innerRatio;
    const centerVisualRadius = innerRadius * clamp(0.77 + (shape - 7) * 0.018, 0.77, 0.825);

    return Object.freeze({
      shape,
      shapeFamily: family,
      visualReference: 'approved_capture_segmented_star_7_10_full_lozenge_fill',
      center: Object.freeze({ x: layout.centerX, y: layout.centerY }),
      centerVisualRadius,
      shell: Object.freeze(createStarPoints({
        vertices: shape,
        centerX: layout.centerX,
        centerY: layout.centerY,
        outerRadius,
        innerRadius,
      })),
      partitions: createBoundaryPartitionLines({
        vertices: shape,
        centerX: layout.centerX,
        centerY: layout.centerY,
        radius: innerRadius * 1.10,
      }),
      slots: createLozengeSlotMap({
        vertices: shape,
        centerX: layout.centerX,
        centerY: layout.centerY,
        radius: outerRadius,
        innerRadius,
        insetPx: 1.25,
      }),
    });
  }

  if (shape === 4) {
    const connected = createShapeFourConnectedSlots({ layout });

    return Object.freeze({
      shape,
      shapeFamily: family,
      visualReference: connected.visualReference,
      center: Object.freeze({ x: layout.centerX, y: layout.centerY }),
      centerVisualRadius: layout.radius * connected.centerVisualRatio,
      shell: Object.freeze([]),
      partitions: Object.freeze([]),
      slots: connected.slots,
    });
  }

  const cluster = createGenericClusterSlots({ shape, layout });

  return Object.freeze({
    shape,
    shapeFamily: family,
    visualReference: cluster.profile.visualReference,
    center: Object.freeze({ x: layout.centerX, y: layout.centerY }),
    centerVisualRadius: layout.radius * cluster.profile.centerVisualRatio,
    shell: Object.freeze([]),
    partitions: Object.freeze([]),
    slots: cluster.slots,
  });
}

