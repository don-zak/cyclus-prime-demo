import {
  evaluateLegacyHoverPreview,
  getLegacyHoverPreviewModelContract
} from './legacy-hover-score-preview-model.mjs';

export const CYCLUS_HEX_PLAY_HOVER_PREVIEW_LAYER_PHASE_ID =
  'CB_05_C_HEX_PLAY_TINY_HOVER_SCORE_PREVIEW_LAYER';

const ROOT_ID = 'cyclus-hex-play-hover-preview';

let advicePreviousText = null;

function createNode(tagName, className, textContent) {
  const node = document.createElement(tagName);

  if (className) {
    node.className = className;
  }

  if (typeof textContent === 'string') {
    node.textContent = textContent;
  }

  return node;
}

function getShapeIdFromPage() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = Number.parseInt(params.get('shape') || '', 10);
  const fromBody = Number.parseInt(document.body.dataset.hexPlayShapeId || '', 10);

  if ([3, 4, 5, 6, 7, 8, 9, 10].includes(fromUrl)) {
    return fromUrl;
  }

  if ([3, 4, 5, 6, 7, 8, 9, 10].includes(fromBody)) {
    return fromBody;
  }

  return 3;
}

function getSlotIndexFromPage() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = Number.parseInt(params.get('slot') || '', 10);

  if (Number.isFinite(fromUrl) && fromUrl > 0) {
    return fromUrl;
  }

  return 1;
}

function getRoot() {
  let root = document.getElementById(ROOT_ID);

  if (!root) {
    root = createNode('aside', 'cyclus-hex-play-hover-preview');
    root.id = ROOT_ID;
    root.hidden = true;
    document.body.appendChild(root);
  }

  return root;
}

function formatSigned(value) {
  return value >= 0 ? `+${value.toFixed(2)}` : value.toFixed(2);
}

function shortProjected(projectedWinner) {
  if (projectedWinner === 'player') {
    return 'Player';
  }

  if (projectedWinner === 'system_pressure') {
    return 'Pressure';
  }

  return 'Hybrid';
}

function positionPreview(root, button) {
  const rect = button.getBoundingClientRect();
  const isG05LayoutR2 =
    document.documentElement.dataset.cyclusG05LayoutR2 === "1";

  if (isG05LayoutR2) {
    root.dataset.cyclusG05LayoutR2 = "1";
    root.style.left = `${rect.right + Math.min(18, Math.max(10, rect.width * 0.16))}px`;
    root.style.top = `${rect.top + rect.height / 2}px`;
    root.style.width = `${Math.max(58, Math.min(82, rect.width + 6))}px`;
    return;
  }

  delete root.dataset.cyclusG05LayoutR2;
  root.style.left = `${rect.left + rect.width / 2}px`;
  root.style.top = `${Math.max(8, rect.top - 8)}px`;
  root.style.width = `${Math.max(58, Math.min(82, rect.width + 6))}px`;
}

function renderPreview(preview, button) {
  const root = getRoot();

  root.hidden = false;
  root.dataset.level = preview.level;
  root.style.setProperty('--preview-element-color', preview.elementColor);

  root.innerHTML = '';

  root.appendChild(createNode('strong', null, formatSigned(preview.deltaMargin)));
  root.appendChild(createNode('span', null, preview.label));
  root.appendChild(createNode('small', null, shortProjected(preview.projectedWinner)));

  positionPreview(root, button);

  const adviceText = document.getElementById('hexPlayAdviceText');
  const preserveAdviceText =
    document.documentElement.dataset.cyclusG05LayoutR2 === '1';

  if (adviceText && !preserveAdviceText) {
    if (advicePreviousText === null) {
      advicePreviousText = adviceText.textContent;
    }

    adviceText.textContent = preview.advice;
  }

  window.CYCLUS_HEX_PLAY_HOVER_PREVIEW_RECEIPT = Object.freeze({
    phaseId: CYCLUS_HEX_PLAY_HOVER_PREVIEW_LAYER_PHASE_ID,
    mounted: true,
    visible: true,
    tinyCardAboveElementButton: true,
    mostlyTransparentCard: true,
    adviceBelowTimer: !preserveAdviceText,
    adviceTextPreserved: preserveAdviceText,
    preview,
    recoveredLegacyPreview: true,
    hoverPreview: true,
    noStorage: true,
    noNetwork: true,
    localOnly: true
  });
}

function clearPreview() {
  const root = getRoot();
  root.hidden = true;
  root.innerHTML = '';

  const adviceText = document.getElementById('hexPlayAdviceText');

  if (adviceText && advicePreviousText !== null) {
    adviceText.textContent = advicePreviousText;
  }

  advicePreviousText = null;

  window.CYCLUS_HEX_PLAY_HOVER_PREVIEW_RECEIPT = Object.freeze({
    phaseId: CYCLUS_HEX_PLAY_HOVER_PREVIEW_LAYER_PHASE_ID,
    mounted: true,
    visible: false,
    tinyCardAboveElementButton: true,
    mostlyTransparentCard: true,
    adviceBelowTimer: true,
    recoveredLegacyPreview: true,
    hoverPreview: true,
    noStorage: true,
    noNetwork: true,
    localOnly: true
  });
}

function previewFromButton(button) {
  const elementKey = button?.dataset?.elementKey;

  if (!elementKey) {
    return;
  }

  const preview = evaluateLegacyHoverPreview({
    shapeId: getShapeIdFromPage(),
    slotIndex: getSlotIndexFromPage(),
    elementKey
  });

  if (preview) {
    renderPreview(preview, button);
  }
}

function bindPreviewEvents() {
  document.addEventListener('mouseover', (event) => {
    const button = event.target?.closest?.('.cyclus-recovered-element-btn');

    if (button) {
      previewFromButton(button);
    }
  });

  document.addEventListener('focusin', (event) => {
    const button = event.target?.closest?.('.cyclus-recovered-element-btn');

    if (button) {
      previewFromButton(button);
    }
  });

  document.addEventListener('mouseout', (event) => {
    const button = event.target?.closest?.('.cyclus-recovered-element-btn');

    if (button && !button.contains(event.relatedTarget)) {
      clearPreview();
    }
  });

  document.addEventListener('focusout', (event) => {
    const button = event.target?.closest?.('.cyclus-recovered-element-btn');

    if (button && !button.contains(event.relatedTarget)) {
      clearPreview();
    }
  });

  window.addEventListener('resize', clearPreview);
}

export function mountHexPlayHoverPreviewLayer() {
  if (typeof document === 'undefined') {
    return null;
  }

  getRoot();
  bindPreviewEvents();

  window.CYCLUS_EVALUATE_LEGACY_HOVER_PREVIEW = evaluateLegacyHoverPreview;
  window.CYCLUS_CLEAR_HEX_PLAY_HOVER_PREVIEW = clearPreview;

  window.CYCLUS_HEX_PLAY_HOVER_PREVIEW_RECEIPT = Object.freeze({
    phaseId: CYCLUS_HEX_PLAY_HOVER_PREVIEW_LAYER_PHASE_ID,
    mounted: true,
    visible: false,
    tinyCardAboveElementButton: true,
    mostlyTransparentCard: true,
    adviceBelowTimer: true,
    recoveredLegacyPreview: true,
    model: getLegacyHoverPreviewModelContract(),
    noStorage: true,
    noNetwork: true,
    localOnly: true
  });

  return window.CYCLUS_HEX_PLAY_HOVER_PREVIEW_RECEIPT;
}

if (typeof window !== 'undefined') {
  window.CYCLUS_MOUNT_HEX_PLAY_HOVER_PREVIEW_LAYER = mountHexPlayHoverPreviewLayer;

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', mountHexPlayHoverPreviewLayer);
  } else {
    mountHexPlayHoverPreviewLayer();
  }
}
