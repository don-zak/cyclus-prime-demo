export const CYCLUS_RECOVERED_ELEMENT_BUTTONS_PHASE_ID =
  'CB_05_C_RECOVERED_ELEMENT_BUTTONS';

export const CYCLUS_RECOVERED_ELEMENT_DEFS = Object.freeze([
  {
    key: 'H',
    name: 'Harmony',
    role: 'stabilizes friendly patterns',
    color: '#00d4aa',
    cssName: 'harmony'
  },
  {
    key: 'F',
    name: 'Frequency',
    role: 'amplifies tempo and pressure',
    color: '#ffd700',
    cssName: 'frequency'
  },
  {
    key: 'S',
    name: 'Structure',
    role: 'anchors resilient control',
    color: '#6c63ff',
    cssName: 'structure'
  },
  {
    key: 'C',
    name: 'Chaos',
    role: 'disrupts enemies with risk',
    color: '#ff4466',
    cssName: 'chaos'
  },
  {
    key: 'B',
    name: 'Bridge',
    role: 'connects weak matches safely',
    color: '#00d4ff',
    cssName: 'bridge'
  }
]);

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

export function createRecoveredElementButtons({ root, onSelect, selectedKey = null } = {}) {
  if (!root) {
    throw new Error('createRecoveredElementButtons requires a root node');
  }

  root.innerHTML = '';
  root.classList.add('cyclus-recovered-element-buttons');

  const buttons = new Map();

  CYCLUS_RECOVERED_ELEMENT_DEFS.forEach((element, index) => {
    const button = createNode('button', 'cyclus-recovered-element-btn');
    button.type = 'button';
    button.dataset.elementKey = element.key;
    button.dataset.elementName = element.name;
    button.dataset.elementRole = element.role;
    button.dataset.elementColorName = element.cssName;
    button.style.setProperty('--elem-color', element.color);
    button.style.animationDelay = `${index * 0.06}s`;
    button.title = `${element.name}: ${element.role}`;

    if (element.key === selectedKey) {
      button.dataset.active = 'true';
    }

    const halo = createNode('span', 'cyclus-recovered-element-halo');
    const key = createNode('span', 'cyclus-recovered-element-key', element.key);
    const name = createNode('span', 'cyclus-recovered-element-name', element.name);

    halo.appendChild(key);
    button.appendChild(halo);
    button.appendChild(name);

    button.addEventListener('click', () => {
      for (const otherButton of buttons.values()) {
        otherButton.removeAttribute('data-active');
      }

      button.dataset.active = 'true';

      const detail = {
        key: element.key,
        name: element.name,
        role: element.role,
        color: element.color
      };

      root.dispatchEvent(
        new CustomEvent('cyclus:element-button-selected', {
          bubbles: true,
          detail
        })
      );

      if (typeof onSelect === 'function') {
        onSelect(detail);
      }
    });

    root.appendChild(button);
    buttons.set(element.key, button);
  });

  return {
    phaseId: CYCLUS_RECOVERED_ELEMENT_BUTTONS_PHASE_ID,
    count: CYCLUS_RECOVERED_ELEMENT_DEFS.length,
    keys: CYCLUS_RECOVERED_ELEMENT_DEFS.map((element) => element.key),
    buttons
  };
}

export function getRecoveredElementButtonsContract() {
  return Object.freeze({
    phaseId: CYCLUS_RECOVERED_ELEMENT_BUTTONS_PHASE_ID,
    source: 'recovered_from_old_cyclus_ui',
    sourceFunction: 'createElementButtons',
    sourceClasses: ['elem-btn', 'elem-circle', 'elem-label', 'elem-name', 'rank-badge'],
    adaptedClasses: [
      'cyclus-recovered-element-btn',
      'cyclus-recovered-element-halo',
      'cyclus-recovered-element-key',
      'cyclus-recovered-element-name'
    ],
    elements: CYCLUS_RECOVERED_ELEMENT_DEFS.map((element) => ({
      key: element.key,
      name: element.name,
      color: element.color
    })),
    localOnly: true,
    noStorage: true,
    noNetwork: true
  });
}
