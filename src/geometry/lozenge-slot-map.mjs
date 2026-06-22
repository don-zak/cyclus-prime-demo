import { pointAt } from './normalized-layout.mjs';

function lerpPoint(a, b, t) {
  return Object.freeze({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
}

function getLozengeProfile(vertices) {
  switch (vertices) {
    case 7:
      return Object.freeze({
        innerTipRatio: 0.023,
        shoulderT: 0.052,
      });

    case 8:
      return Object.freeze({
        innerTipRatio: 0.039,
        shoulderT: 0.059,
      });

    case 9:
      return Object.freeze({
        innerTipRatio: 0.036,
        shoulderT: 0.060,
      });

    case 10:
      return Object.freeze({
        innerTipRatio: 0.057,
        shoulderT: 0.068,
      });

    default:
      throw new Error('Lozenge slots are reserved for segmented stars 7–10.');
  }
}

function getFallbackShoulderBaseRatio(vertices) {
  switch (vertices) {
    case 7:
      return 0.39;
    case 8:
      return 0.42;
    case 9:
      return 0.45;
    case 10:
      return 0.48;
    default:
      throw new Error('Lozenge slots are reserved for segmented stars 7–10.');
  }
}

export function createLozengeSlotMap({
  vertices = 7,
  centerX = 500,
  centerY = 500,
  radius = 340,
  innerRadius = null,
  startAngle = -Math.PI / 2,
  insetPx = 1.25,
} = {}) {
  if (vertices < 7 || vertices > 10) {
    throw new Error('Lozenge slots are reserved for segmented stars 7–10.');
  }

  const slots = [];
  const step = (Math.PI * 2) / vertices;
  const outerR = Math.max(1, radius - insetPx);
  const profile = getLozengeProfile(vertices);

  const shoulderBaseR = Math.min(
    outerR - 2,
    innerRadius ?? (radius * getFallbackShoulderBaseRatio(vertices))
  );

  const innerTipR = Math.max(
    1,
    Math.min(shoulderBaseR - 2, radius * profile.innerTipRatio)
  );

  for (let i = 0; i < vertices; i += 1) {
    const angle = startAngle + i * step;

    const outerTip = pointAt({
      centerX,
      centerY,
      radius: outerR,
      angle,
    });

    const innerTip = pointAt({
      centerX,
      centerY,
      radius: innerTipR,
      angle,
    });

    const leftArmBase = pointAt({
      centerX,
      centerY,
      radius: shoulderBaseR,
      angle: angle - step / 2,
    });

    const rightArmBase = pointAt({
      centerX,
      centerY,
      radius: shoulderBaseR,
      angle: angle + step / 2,
    });

    /*
      Strong inward extension:
      - the inner tip moves close to the center along the same radial arm
      - shoulders stay on the arm borders
      - no activation area exists outside the visible lozenge
      - coloring fills this same polygon only
    */
    const leftShoulder = lerpPoint(leftArmBase, outerTip, profile.shoulderT);
    const rightShoulder = lerpPoint(rightArmBase, outerTip, profile.shoulderT);

    const points = Object.freeze([
      innerTip,
      rightShoulder,
      outerTip,
      leftShoulder,
    ]);

    slots.push(Object.freeze({
      slotIndex: i + 1,
      kind: 'outward_lozenge',
      visualRole: 'segmented_star_arm_inscribed_full_lozenge_activation',
      angle,
      innerRadius: innerTipR,
      shoulderBaseRadius: shoulderBaseR,
      outerRadius: outerR,
      shoulderT: profile.shoulderT,
      interactionPriority: 'activation_is_bounded_by_the_lozenge_shape',
      points,
    }));
  }

  return Object.freeze(slots);
}





















