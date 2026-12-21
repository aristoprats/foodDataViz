import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const APPROVAL_LABEL = "owner-approved";
const LOW_EXACT = ["docs/testing.md", "docs/performance.md", "docs/assumptions.md", "README.md"];
const LOW_DOC_PREFIX = "docs/guides/";
const TEST_PREFIXES = ["tests/", "scripts/import_excel/tests/"];
const TEST_SUFFIXES = [".test.ts", ".spec.ts"];

/** @typedef {{ status: "A" | "M" | "D" | "R", path: string }} Change */

/** @param {string} path */
const isTestFile = (path) =>
  TEST_PREFIXES.some((prefix) => path.startsWith(prefix)) ||
  TEST_SUFFIXES.some((suffix) => path.endsWith(suffix));

/** @param {string} path */
const isLowRiskPath = (path) =>
  LOW_EXACT.includes(path) || path.startsWith(LOW_DOC_PREFIX) || isTestFile(path);

/** @param {string} row */
const verifyByCell = (row) => row.trim().replace(/\|$/, "").split("|").pop()?.trim() ?? "";

/**
 * @param {Change[]} changes
 * @param {string[]} removedAssumptionRows
 * @returns {{ risk: "low" | "high", reasons: string[] }}
 */
export function classify(changes, removedAssumptionRows) {
  /** @type {string[]} */
  const reasons = [];
  for (const { status, path } of changes) {
    if (!isLowRiskPath(path)) reasons.push(`${path}: not a low-risk path`);
    else if (status === "D" && isTestFile(path)) reasons.push(`${path}: deleted test file`);
  }
  for (const row of removedAssumptionRows) {
    if (verifyByCell(row).startsWith("Owner")) {
      reasons.push(`docs/assumptions.md: removed owner-verified row: ${row.trim()}`);
    }
  }
  return { risk: reasons.length ? "high" : "low", reasons };
}

/**
 * @param {"low" | "high"} risk
 * @param {string[]} labels
 * @returns {"pass" | "fail"}
 */
export function decide(risk, labels) {
  return risk === "low" || labels.includes(APPROVAL_LABEL) ? "pass" : "fail";
}

/**
 * @param {string} command
 * @param {string[]} args
 */
const run = (command, args) => execFileSync(command, args, { encoding: "utf8" });

function main() {
  const { PR_NUMBER, BASE_SHA, HEAD_SHA } = process.env;
  if (!PR_NUMBER || !BASE_SHA || !HEAD_SHA) {
    throw new Error("PR_NUMBER, BASE_SHA and HEAD_SHA must be set");
  }
  const range = `${BASE_SHA}...${HEAD_SHA}`;

  const changes = run("git", ["diff", "--no-renames", "--name-status", range])
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [status, path] = line.split("\t");
      return { status: /** @type {Change["status"]} */ (status), path };
    });
  const removedRows = run("git", ["diff", range, "--", "docs/assumptions.md"])
    .split("\n")
    .filter((line) => line.startsWith("-| A-"))
    .map((line) => line.slice(1));
  const labels = JSON.parse(run("gh", ["pr", "view", PR_NUMBER, "--json", "labels"])).labels.map(
    (/** @type {{ name: string }} */ label) => label.name,
  );

  const { risk, reasons } = classify(changes, removedRows);
  const verdict = decide(risk, labels);
  const headline =
    risk === "low"
      ? "merge-gate: LOW"
      : verdict === "pass"
        ? "merge-gate: HIGH, owner-approved"
        : "merge-gate: HIGH, needs owner-approved";
  console.log([headline, ...reasons].join("\n"));
  process.exitCode = verdict === "pass" ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
