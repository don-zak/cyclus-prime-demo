export const ELEMENTS = Object.freeze([
  Object.freeze({ name: 'Harmony', color: '#4CAF50', pressureBias: -1, scoreBias: 2, meaning: 'stabilizes the field' }),
  Object.freeze({ name: 'Frequency', color: '#42A5F5', pressureBias: 0, scoreBias: 1, meaning: 'reads rhythm and repetition' }),
  Object.freeze({ name: 'Structure', color: '#B0BEC5', pressureBias: -1, scoreBias: 2, meaning: 'anchors pattern and form' }),
  Object.freeze({ name: 'Chaos', color: '#EF5350', pressureBias: 1, scoreBias: -1, meaning: 'tests volatility and risk' }),
  Object.freeze({ name: 'Bridge', color: '#AB47BC', pressureBias: -2, scoreBias: 1, meaning: 'connects recovery paths' }),
]);

const ELEMENT_BY_NAME = new Map(ELEMENTS.map((element) => [element.name.toLowerCase(), element]));

export function normalizeElement(value) {
  const key = String(value ?? '').trim().toLowerCase();
  const element = ELEMENT_BY_NAME.get(key);
  if (!element) {
    throw new Error(`Unsupported CYCLUS element: ${value}`);
  }
  return element.name;
}

export function getElement(value) {
  const name = normalizeElement(value);
  return ELEMENT_BY_NAME.get(name.toLowerCase());
}

export function listElements() {
  return ELEMENTS.map((element) => ({ ...element }));
}
