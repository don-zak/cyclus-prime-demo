export const CYCLUS_SLOT_OCCUPANCY_RUNTIME_PHASE_ID =
  "CB_06_F_04A_SLOT_OCCUPANCY_RUNTIME";

export const SLOT_OWNER_NONE = "none";
export const SLOT_OWNER_PLAYER = "player";
export const SLOT_OWNER_NYAR = "nyar";

export function normalizeOccupancyShape(shapeValue = 3) {
  const shape = Number.parseInt(String(shapeValue), 10);

  if (!Number.isInteger(shape) || shape < 3 || shape > 10) {
    throw new Error(`Unsupported occupancy shape: ${shapeValue}`);
  }

  return shape;
}

export function normalizeOccupancySlotIndex(shapeValue, slotIndexValue) {
  const shape = normalizeOccupancyShape(shapeValue);
  const slotIndex = Number.parseInt(String(slotIndexValue), 10);

  if (!Number.isInteger(slotIndex) || slotIndex < 1 || slotIndex > shape) {
    throw new Error(`Unsupported occupancy slot index: ${slotIndexValue}`);
  }

  return slotIndex;
}

export function normalizeOccupancyOwner(ownerValue = SLOT_OWNER_NONE) {
  const normalized = String(ownerValue ?? SLOT_OWNER_NONE)
    .trim()
    .toLowerCase()
    .replace("’", "'");

  if (["player", "guest", "human"].includes(normalized)) {
    return SLOT_OWNER_PLAYER;
  }

  if (["nyar", "n'yar", "system", "ai"].includes(normalized)) {
    return SLOT_OWNER_NYAR;
  }

  if (["none", "empty", "neutral", ""].includes(normalized)) {
    return SLOT_OWNER_NONE;
  }

  throw new Error(`Unsupported occupancy owner: ${ownerValue}`);
}

export function normalizeOccupancyElement(elementValue = null) {
  if (elementValue === null || elementValue === undefined || elementValue === "") {
    return null;
  }

  if (typeof elementValue === "object") {
    return normalizeOccupancyElement(elementValue.key ?? elementValue.name);
  }

  return String(elementValue).trim();
}

function createEmptySlot(slotIndex) {
  return {
    slotIndex,
    owner: SLOT_OWNER_NONE,
    elementKey: null,
    activationId: null,
    locked: false,
  };
}

function cloneSlot(slot) {
  return {
    slotIndex: slot.slotIndex,
    owner: slot.owner,
    elementKey: slot.elementKey,
    activationId: slot.activationId,
    locked: slot.locked,
  };
}

export function createInitialOccupancySlots(shapeValue = 3) {
  const shape = normalizeOccupancyShape(shapeValue);

  return Array.from({ length: shape }, (_, index) => createEmptySlot(index + 1));
}

export function createSlotOccupancyRuntime({
  shape = 3,
  activations = [],
} = {}) {
  const normalizedShape = normalizeOccupancyShape(shape);
  const slots = createInitialOccupancySlots(normalizedShape);
  let activationCounter = 0;

  function getSlot(slotIndexValue) {
    const slotIndex = normalizeOccupancySlotIndex(normalizedShape, slotIndexValue);
    return slots[slotIndex - 1];
  }

  function isSlotOccupied(slotIndexValue) {
    return getSlot(slotIndexValue).owner !== SLOT_OWNER_NONE;
  }

  function isPlayerSlot(slotIndexValue) {
    return getSlot(slotIndexValue).owner === SLOT_OWNER_PLAYER;
  }

  function isNyarSlot(slotIndexValue) {
    return getSlot(slotIndexValue).owner === SLOT_OWNER_NYAR;
  }

  function getAvailableSlots() {
    return slots
      .filter((slot) => slot.owner === SLOT_OWNER_NONE && slot.elementKey === null)
      .map((slot) => slot.slotIndex);
  }

  function reserveSlot({
    slotIndex,
    owner,
    elementKey,
    activationId = null,
  } = {}) {
    const slot = getSlot(slotIndex);

    if (slot.owner !== SLOT_OWNER_NONE || slot.elementKey !== null || slot.locked) {
      throw new Error(`Slot already occupied: ${slot.slotIndex}`);
    }

    const normalizedOwner = normalizeOccupancyOwner(owner);

    if (normalizedOwner === SLOT_OWNER_NONE) {
      throw new Error("Cannot reserve slot for none owner.");
    }

    const normalizedElement = normalizeOccupancyElement(elementKey);

    if (!normalizedElement) {
      throw new Error("Cannot reserve slot without element.");
    }

    activationCounter += 1;

    slot.owner = normalizedOwner;
    slot.elementKey = normalizedElement;
    slot.activationId =
      activationId ?? `${CYCLUS_SLOT_OCCUPANCY_RUNTIME_PHASE_ID}_${activationCounter}`;
    slot.locked = true;

    return Object.freeze(cloneSlot(slot));
  }

  function reservePlayerSlot(slotIndex, elementKey, options = {}) {
    return reserveSlot({
      slotIndex,
      elementKey,
      owner: SLOT_OWNER_PLAYER,
      activationId: options.activationId,
    });
  }

  function reserveNyarSlot(slotIndex, elementKey, options = {}) {
    return reserveSlot({
      slotIndex,
      elementKey,
      owner: SLOT_OWNER_NYAR,
      activationId: options.activationId,
    });
  }

  function getNyarLegalSlots({
    avoidPlayerSlots = true,
    preferredSlots = null,
  } = {}) {
    const preferredSet = Array.isArray(preferredSlots)
      ? new Set(
          preferredSlots.map((slotIndex) =>
            normalizeOccupancySlotIndex(normalizedShape, slotIndex),
          ),
        )
      : null;

    const emptySlots = getAvailableSlots().filter((slotIndex) => {
      if (!preferredSet) {
        return true;
      }

      return preferredSet.has(slotIndex);
    });

    if (!avoidPlayerSlots) {
      return emptySlots;
    }

    const nonPlayerSlots = emptySlots.filter((slotIndex) => !isPlayerSlot(slotIndex));

    return nonPlayerSlots.length > 0 ? nonPlayerSlots : emptySlots;
  }

  function hasAvailableSlot() {
    return getAvailableSlots().length > 0;
  }

  function getPublicOccupancySnapshot() {
    return Object.freeze({
      phaseId: CYCLUS_SLOT_OCCUPANCY_RUNTIME_PHASE_ID,
      shape: normalizedShape,
      occupiedCount: slots.filter((slot) => slot.owner !== SLOT_OWNER_NONE).length,
      availableSlots: getAvailableSlots(),
      playerSlots: slots
        .filter((slot) => slot.owner === SLOT_OWNER_PLAYER)
        .map((slot) => slot.slotIndex),
      nyarSlots: slots
        .filter((slot) => slot.owner === SLOT_OWNER_NYAR)
        .map((slot) => slot.slotIndex),
      slots: slots.map((slot) => Object.freeze(cloneSlot(slot))),
    });
  }

  const api = Object.freeze({
    phaseId: CYCLUS_SLOT_OCCUPANCY_RUNTIME_PHASE_ID,
    shape: normalizedShape,
    getSlot: (slotIndex) => Object.freeze(cloneSlot(getSlot(slotIndex))),
    isSlotOccupied,
    isPlayerSlot,
    isNyarSlot,
    getAvailableSlots,
    getNyarLegalSlots,
    hasAvailableSlot,
    reservePlayerSlot,
    reserveNyarSlot,
    getPublicOccupancySnapshot,
  });

  for (const activation of activations) {
    reserveSlot({
      slotIndex: activation.slotIndex ?? activation.slot ?? activation.index,
      owner: activation.owner,
      elementKey: activation.elementKey ?? activation.element ?? activation.name,
      activationId: activation.activationId ?? null,
    });
  }

  return api;
}
