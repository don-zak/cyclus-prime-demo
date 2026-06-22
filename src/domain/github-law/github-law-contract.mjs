export const GITHUB_LAW_DOMAIN_CONTRACT_ID =
  "CB_06_F_02B_GITHUB_LAW_DOMAIN_CONTRACT";

export const GITHUB_LAW_REQUIRED_EXPORTS = Object.freeze([
  "ELEMENT_DEFS",
  "COMPAT_MATRIX",
  "VERTEX_TRAITS",
  "scoreOne",
  "evaluateLayerScores",
  "previewPlacement",
  "evaluateAIMove",
]);

export const GITHUB_LAW_LAYER_SCORE_FIELDS = Object.freeze([
  "playerScore",
  "systemScore",
  "margin",
  "winner",
  "coherence",
]);

export const GITHUB_LAW_NOT_MATCH_SCORE_FIELDS = Object.freeze([
  "playerMatchScore",
  "nyarMatchScore",
  "roundSwingApplied",
  "resultFrozen",
]);

export function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function assertGithubLawExports(engineModule) {
  if (!engineModule || typeof engineModule !== "object") {
    throw new TypeError("GitHub law engine module is required.");
  }

  const missingExports = GITHUB_LAW_REQUIRED_EXPORTS.filter(
    (name) => !(name in engineModule),
  );

  if (missingExports.length > 0) {
    throw new Error(
      `Missing GitHub law domain exports: ${missingExports.join(", ")}`,
    );
  }

  for (const functionName of [
    "scoreOne",
    "evaluateLayerScores",
    "previewPlacement",
    "evaluateAIMove",
  ]) {
    if (typeof engineModule[functionName] !== "function") {
      throw new TypeError(`${functionName} must be a function.`);
    }
  }

  return true;
}

export function assertLayerScoreResult(result) {
  if (!result || typeof result !== "object") {
    throw new TypeError("Layer score result must be an object.");
  }

  for (const fieldName of GITHUB_LAW_LAYER_SCORE_FIELDS) {
    if (!(fieldName in result)) {
      throw new Error(`Layer score result missing field: ${fieldName}`);
    }
  }

  for (const numericField of ["playerScore", "systemScore", "margin", "coherence"]) {
    if (!isFiniteNumber(result[numericField])) {
      throw new TypeError(`${numericField} must be a finite number.`);
    }
  }

  if (!["player", "system", "hybrid"].includes(result.winner)) {
    throw new Error(`Invalid GitHub law winner: ${result.winner}`);
  }

  for (const forbiddenField of GITHUB_LAW_NOT_MATCH_SCORE_FIELDS) {
    if (forbiddenField in result) {
      throw new Error(
        `GitHub law layer result must not expose match field: ${forbiddenField}`,
      );
    }
  }

  return true;
}

export function createGithubLawDomainReceipt({
  engineModule,
  emptyLayerScore,
} = {}) {
  assertGithubLawExports(engineModule);
  assertLayerScoreResult(emptyLayerScore);

  return Object.freeze({
    phaseId: GITHUB_LAW_DOMAIN_CONTRACT_ID,
    domainOnly: true,
    visualReplacement: false,
    matchScoreAuthority: false,
    layerScoreAuthority: true,
    startsLayerScoreAtZero:
      emptyLayerScore.playerScore === 0 && emptyLayerScore.systemScore === 0,
    requiredExportsPresent: true,
    requiredLayerFieldsPresent: true,
  });
}
