export const SUPPORTED_SHAPES = Object.freeze([3, 4, 5, 6, 7, 8, 9, 10]);

export function normalizeShape(value) {
  const shape = Number.parseInt(String(value), 10);
  if (!SUPPORTED_SHAPES.includes(shape)) {
    throw new Error(`Unsupported CYCLUS shape: ${value}`);
  }
  return shape;
}

export function getShapeFamily(value) {
  const shape = normalizeShape(value);
  return shape <= 6 ? 'star_cluster_family' : 'segmented_star_family';
}

export function getShapeModel(value) {
  const shape = normalizeShape(value);
  const shapeFamily = getShapeFamily(shape);
  return {
    shape,
    shapeFamily,
    slotCount: shape,
    centerPlayable: false,
    activationMode: shapeFamily === 'star_cluster_family' ? 'cluster_star_slots' : 'radial_lozenge_slots',
  };
}

export function listShapes() {
  return SUPPORTED_SHAPES.map(getShapeModel);
}
