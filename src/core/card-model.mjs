import { normalizeElement, getElement } from './element-model.mjs';
import { normalizeShape, getShapeFamily } from './shape-model.mjs';

let cardCounter = 0;

export function createCard({ cardId, element, shape, label, status = 'ready' } = {}) {
  const normalizedElement = normalizeElement(element ?? 'Harmony');
  const normalizedShape = normalizeShape(shape ?? 3);
  cardCounter += 1;
  return Object.freeze({
    cardId: cardId ?? `cyclus-card-${String(cardCounter).padStart(4, '0')}`,
    element: normalizedElement,
    elementColor: getElement(normalizedElement).color,
    shape: normalizedShape,
    shapeFamily: getShapeFamily(normalizedShape),
    label: label ?? `${normalizedElement} / ${normalizedShape}`,
    status,
  });
}

export function validateCard(card) {
  if (!card || typeof card !== 'object') return false;
  try {
    normalizeElement(card.element);
    normalizeShape(card.shape);
    return Boolean(card.cardId && card.status);
  } catch {
    return false;
  }
}
