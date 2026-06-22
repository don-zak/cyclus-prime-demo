const PHASE_ID = "CB_06_G_05R_04B_URL_FLAG_PERSISTENCE_SHELL";

function urlHasG05LayoutFlag(urlText) {
  try {
    return new URL(urlText, window.location.href).searchParams.get("g05_layout_r2") === "1";
  } catch {
    return false;
  }
}

const currentUrl = new URL(window.location.href);
const currentHasFlag = currentUrl.searchParams.get("g05_layout_r2") === "1";
const referrerHasFlag =
  typeof document.referrer === "string" &&
  document.referrer !== "" &&
  urlHasG05LayoutFlag(document.referrer);

const enabled = currentHasFlag || referrerHasFlag;

if (enabled && !currentHasFlag) {
  currentUrl.searchParams.set("g05_layout_r2", "1");
  window.history.replaceState(window.history.state, "", currentUrl.toString());
}

if (enabled) {
  document.documentElement.dataset.cyclusG05LayoutR2 = "1";
}

window.CYCLUS_CB06G05_LAYOUT_R2_URL_PERSIST_RECEIPT = Object.freeze({
  phaseId: PHASE_ID,
  mounted: true,
  enabled,
  currentHasFlag,
  referrerHasFlag,
  restoredFromReferrer: enabled && !currentHasFlag,
  htmlFlag: document.documentElement.dataset.cyclusG05LayoutR2 || "",
  noStorage: true,
  noNetwork: true,
  usesMutationObserver: false
});
