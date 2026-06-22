const LEGACY_OVERLAY_ID = "cyclus-g08b-hud-opaque-cap";

const GENERATED_STYLE_IDS = [
  "cyclus-g08c-hud-internal-cap-style",
  "cyclus-g08c-canvas-occlusion-style",
  "cyclus-g08c-svg-canvas-shield-style"
];

function cleanupG08VisualExperiments() {
  const overlay = document.getElementById(LEGACY_OVERLAY_ID);
  if (overlay) overlay.remove();

  for (const id of GENERATED_STYLE_IDS) {
    const style = document.getElementById(id);
    if (style) style.remove();
  }

  for (const cap of Array.from(document.querySelectorAll(".cyclus-g08c-hud-cap-fill"))) {
    cap.remove();
  }

  for (const node of Array.from(document.querySelectorAll(".cyclus-g08c-hud-cap-target"))) {
    node.classList.remove("cyclus-g08c-hud-cap-target");
    delete node.dataset.cyclusG08cHudCap;
    node.style.removeProperty("--cyclus-g08c-cap-bg");
    node.style.removeProperty("--cyclus-g08c-cap-border");
    node.style.removeProperty("--cyclus-g08c-cap-shadow");
  }

  delete document.documentElement.dataset.cyclusG08cHudCapFills;
  delete document.documentElement.dataset.cyclusG08cCanvasOcclusionRects;
  delete document.documentElement.dataset.cyclusG08cCanvasShieldRects;
}

export function queueCb06G08bHudOpaqueCapUpdate() {
  cleanupG08VisualExperiments();
}

export function installCb06G08bHudOpaqueCap() {
  cleanupG08VisualExperiments();
}
