const PHASE_ID = "CB_06_G_05R_01_NODE_ONLY_FLAG_SHELL";

const params = new URLSearchParams(window.location.search);
const enabled = params.get("g05_layout_r2") === "1";

if (enabled) {
  document.documentElement.dataset.cyclusG05LayoutR2 = "1";
} else {
  delete document.documentElement.dataset.cyclusG05LayoutR2;
}

window.CYCLUS_CB06G05_LAYOUT_R2_RECEIPT = Object.freeze({
  phaseId: PHASE_ID,
  mounted: true,
  enabled,
  htmlFlag: document.documentElement.dataset.cyclusG05LayoutR2 || "",
  touchesScoreLaw: false,
  touchesUnlockLaw: false,
  touchesSoundButton: false,
  createsReplacementHoverCard: false,
  usesMutationObserver: false
});
