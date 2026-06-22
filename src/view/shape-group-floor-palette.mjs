export const CYCLUS_HEX_CANVAS_FLOOR_PHASE_ID = 'CB_05_B_HEX_CANVAS_FLOOR_GROUP_COLOR_BINDING';

export const CYCLUS_FLOOR_SHAPE_IDS = Object.freeze([3, 4, 5, 6, 7, 8, 9, 10]);

export const CYCLUS_SHAPE_FLOOR_GROUPS = Object.freeze({
  group_1: Object.freeze({
    id: 'group_1',
    label: 'Shape 3 + Shape 10',
    shapeIds: Object.freeze([3, 10]),
    paletteKey: 'light_phosphor_violet'
  }),

  group_2: Object.freeze({
    id: 'group_2',
    label: 'Shape 4 + Shape 9',
    shapeIds: Object.freeze([4, 9]),
    paletteKey: 'phosphor_sky_blue'
  }),

  group_3: Object.freeze({
    id: 'group_3',
    label: 'Shape 5 + Shape 8',
    shapeIds: Object.freeze([5, 8]),
    paletteKey: 'phosphor_silver'
  }),

  group_4: Object.freeze({
    id: 'group_4',
    label: 'Shape 6 + Shape 7',
    shapeIds: Object.freeze([6, 7]),
    paletteKey: 'parchment'
  })
});

export const CYCLUS_FLOOR_PALETTES = Object.freeze({
  light_phosphor_violet: Object.freeze({
    key: 'light_phosphor_violet',
    name: 'Light Phosphor Violet',
    base: '#17111f',
    cellFill: 'rgba(122, 86, 185, .30)',
    cellStroke: 'rgba(190, 162, 255, .24)',
    surfaceTint: 'rgba(184, 149, 255, .16)'
  }),

  phosphor_sky_blue: Object.freeze({
    key: 'phosphor_sky_blue',
    name: 'Phosphor Sky Blue',
    base: '#0f1b23',
    cellFill: 'rgba(86, 178, 220, .28)',
    cellStroke: 'rgba(143, 220, 255, .24)',
    surfaceTint: 'rgba(143, 220, 255, .14)'
  }),

  phosphor_silver: Object.freeze({
    key: 'phosphor_silver',
    name: 'Phosphor Silver',
    base: '#171a1d',
    cellFill: 'rgba(195, 205, 212, .24)',
    cellStroke: 'rgba(224, 232, 238, .22)',
    surfaceTint: 'rgba(224, 232, 238, .13)'
  }),

  parchment: Object.freeze({
    key: 'parchment',
    name: 'Parchment',
    base: '#201a12',
    cellFill: 'rgba(190, 164, 113, .26)',
    cellStroke: 'rgba(226, 205, 163, .22)',
    surfaceTint: 'rgba(216, 194, 154, .13)'
  })
});

export function normalizeFloorShapeId(shapeId) {
  const normalized = Number.parseInt(String(shapeId).trim(), 10);
  return Number.isFinite(normalized) ? normalized : null;
}

export function isSupportedFloorShapeId(shapeId) {
  const normalized = normalizeFloorShapeId(shapeId);
  return CYCLUS_FLOOR_SHAPE_IDS.includes(normalized);
}

export function getShapeFloorGroup(shapeId) {
  const normalized = normalizeFloorShapeId(shapeId);

  if (!isSupportedFloorShapeId(normalized)) {
    return null;
  }

  for (const group of Object.values(CYCLUS_SHAPE_FLOOR_GROUPS)) {
    if (group.shapeIds.includes(normalized)) {
      return group;
    }
  }

  return null;
}

export function assertShapeFloorGroup(shapeId) {
  const group = getShapeFloorGroup(shapeId);

  if (!group) {
    throw new Error(`Unsupported CYCLUS floor shape id: ${shapeId}`);
  }

  return group;
}

export function getFloorPaletteByShape(shapeId) {
  const group = assertShapeFloorGroup(shapeId);
  const palette = CYCLUS_FLOOR_PALETTES[group.paletteKey];

  if (!palette) {
    throw new Error(`Missing CYCLUS floor palette for group: ${group.id}`);
  }

  return palette;
}

export function getFloorCssVarsByShape(shapeId) {
  const group = assertShapeFloorGroup(shapeId);
  const palette = getFloorPaletteByShape(shapeId);

  return Object.freeze({
    '--cyclus-floor-base': palette.base,
    '--cyclus-floor-cell-fill': palette.cellFill,
    '--cyclus-floor-cell-stroke': palette.cellStroke,
    '--cyclus-floor-surface-tint': palette.surfaceTint,
    '--cyclus-floor-group-id': group.id,
    '--cyclus-floor-palette-key': palette.key
  });
}

export function getHexCanvasFloorPaletteContract() {
  return Object.freeze({
    phaseId: CYCLUS_HEX_CANVAS_FLOOR_PHASE_ID,
    shapeIds: CYCLUS_FLOOR_SHAPE_IDS,
    groupShapeMap: Object.fromEntries(
      Object.values(CYCLUS_SHAPE_FLOOR_GROUPS).map((group) => [group.id, [...group.shapeIds]])
    ),
    shapeGroupMap: Object.fromEntries(
      CYCLUS_FLOOR_SHAPE_IDS.map((shapeId) => [shapeId, assertShapeFloorGroup(shapeId).id])
    ),
    paletteKeys: Object.keys(CYCLUS_FLOOR_PALETTES),
    canvasIsShapeBound: true,
    noCanvasWithoutShape: true,
    seamLightDeferred: true,
    localOnly: true,
    noStorage: true,
    noNetwork: true
  });
}
