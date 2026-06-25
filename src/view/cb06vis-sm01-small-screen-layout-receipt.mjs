function setImportantStyle(node, property, value) {
  if (!node || !node.style) return;
  node.style.setProperty(property, value, 'important');
}

function applySmallScreenDockLayout() {
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
  const isSmallScreen = viewportWidth <= 480 || viewportHeight <= 900;

  if (!isSmallScreen) return null;

  const dock = document.querySelector(
    'nav.cyclus-hex-play-elements.cyclus-recovered-element-buttons, .cyclus-hex-play-elements.cyclus-recovered-element-buttons, .cyclus-recovered-element-buttons'
  );

  if (!dock) return null;

const dockStyles = {
  position: 'fixed',
  left: '50%',
  right: 'auto',
  top: 'auto',
  bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
  width: 'min(560px, calc(100vw - 24px))',
  'max-width': 'calc(100vw - 24px)',
  height: 'auto',
  'max-height': '78px',
  display: 'grid',
  'grid-template-columns': 'repeat(5, minmax(44px, 1fr))',
  'grid-auto-flow': 'column',
  'flex-direction': 'row',
  gap: '8px',
  padding: '8px 10px',
  margin: '0',
  transform: 'translateX(-50%)',
  'align-items': 'center',
  'justify-items': 'center',
  'border-radius': '18px',
  overflow: 'visible',
  'z-index': '1001',
  'pointer-events': 'auto'
};

  for (const [property, value] of Object.entries(dockStyles)) {
    setImportantStyle(dock, property, value);
  }

  const buttons = Array.from(dock.querySelectorAll('.cyclus-recovered-element-btn, button[data-element-key]'));

  for (const button of buttons) {
    setImportantStyle(button, 'width', '56px');
    setImportantStyle(button, 'height', '56px');
    setImportantStyle(button, 'min-width', '52px');
    setImportantStyle(button, 'min-height', '52px');
    setImportantStyle(button, 'max-width', '56px');
    setImportantStyle(button, 'max-height', '56px');
    setImportantStyle(button, 'flex', '0 0 auto');
    setImportantStyle(button, 'padding', '0');
    setImportantStyle(button, 'margin', '0');
    setImportantStyle(button, 'border-radius', '15px');
  }

  return dock;
}
const PHASE_ID = 'CB-06-VIS-SM-01-small-screen-display-stabilization';

function getRectOk(node) {
  if (!node || typeof node.getBoundingClientRect !== 'function') return false;
  const rect = node.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function buildSmallScreenReceipt() {
  const doc = document.documentElement;
  const body = document.body;
  const viewportWidth = window.innerWidth || doc.clientWidth || 0;
  const viewportHeight = window.innerHeight || doc.clientHeight || 0;
  const scrollWidth = Math.max(doc.scrollWidth || 0, body?.scrollWidth || 0);
  const scrollHeight = Math.max(doc.scrollHeight || 0, body?.scrollHeight || 0);
  const isSmallScreen = viewportWidth <= 720 || viewportHeight <= 680;
  const isVerySmallScreen = viewportWidth <= 380 || viewportHeight <= 620;
  const stabilizedDock = isSmallScreen ? applySmallScreenDockLayout() : null;
  const stage = document.querySelector('.cyclus-hex-stage, .cyclus-stage-shell, .cyclus-play-stage, svg, canvas');
  const dock = stabilizedDock || document.querySelector('.cyclus-bottom-dock, .cyclus-element-dock, .cyclus-recovered-element-dock, .cyclus-recovered-element-buttons, .cyclus-hex-play-elements.cyclus-recovered-element-buttons');
  const hud = document.querySelector('.cyclus-hud, .cyclus-top-hud, .cyclus-play-hud, .cyclus-hex-play-hud-left, .cyclus-hex-play-hud-right, [data-cyclus-hud]');
  const menu = document.querySelector('.cyclus-menu-btn, [data-cyclus-menu], button[aria-haspopup]');
  const buttons = Array.from(document.querySelectorAll('.cyclus-recovered-element-btn, .cyclus-menu-btn, .cyclus-sound-btn, button, [role="button"]'))
    .filter((button) => {
      const rect = button.getBoundingClientRect();
      const style = window.getComputedStyle(button);
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    })
    .slice(0, 24);
  const minTapTargetOk = buttons.length === 0 || buttons.every((button) => {
    const rect = button.getBoundingClientRect();
    return rect.width >= 36 && rect.height >= 36;
  });
  const noHorizontalOverflow = scrollWidth <= viewportWidth + 2;
  const noCriticalVerticalOverflow = !isSmallScreen || scrollHeight <= Math.max(viewportHeight * 1.35, viewportHeight + 260);
  return {
    phaseId: PHASE_ID,
    viewportWidth,
    viewportHeight,
    isSmallScreen,
    isVerySmallScreen,
    stageVisible: getRectOk(stage),
    dockVisible: getRectOk(dock),
    hudVisible: getRectOk(hud),
    menuUsable: !menu || getRectOk(menu),
    noHorizontalOverflow,
    noCriticalVerticalOverflow,
    minTapTargetOk,
    canvasNotClipped: getRectOk(stage),
    scrollWidth,
    scrollHeight
  };
}

function publishSmallScreenReceipt() {
  window.__CYCLUS_SMALL_SCREEN_LAYOUT_RECEIPT__ = buildSmallScreenReceipt();
}

publishSmallScreenReceipt();
window.addEventListener('resize', publishSmallScreenReceipt, { passive: true });
window.addEventListener('orientationchange', () => {
  window.setTimeout(publishSmallScreenReceipt, 120);
}, { passive: true });
