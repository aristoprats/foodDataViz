import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const logPath = "test-results/regression.log";
const suites = [
  { name: "typecheck", script: "typecheck" },
  { name: "lint", script: "lint" },
  { name: "test", script: "test", report: "test-results/test.json" },
  {
    name: "test:db",
    script: "test:db",
    report: "test-results/test-db.json",
    requires: "tests/db",
  },
];

function readReport(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

function failingNames(report) {
  return report.testResults.flatMap((file) => {
    const failed = file.assertionResults.filter((test) => test.status === "failed");
    if (failed.length > 0) return failed.map((test) => test.fullName);
    return file.status === "failed" ? [file.name] : [];
  });
}

mkdirSync("test-results", { recursive: true });
const log = [];
let anyFailed = false;

for (const suite of suites) {
  if (suite.requires && !existsSync(suite.requires)) {
    console.log(`SKIP ${suite.name}`);
    continue;
  }
  if (suite.report) rmSync(suite.report, { force: true });
  const args = suite.report
    ? ` -- --reporter=default --reporter=json --outputFile.json=${suite.report}`
    : "";
  const start = performance.now();
  const result = spawnSync(`npm run ${suite.script}${args}`, { shell: true, encoding: "utf8" });
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  const report = suite.report ? readReport(suite.report) : undefined;
  const failed = result.status !== 0 || report === null;
  anyFailed ||= failed;
  const status = failed ? "FAIL" : "PASS";
  log.push(`===== ${suite.name} (exit ${result.status}) =====\n${result.stdout}${result.stderr}`);

  if (!suite.report) {
    console.log(`${status} ${suite.name} ${seconds} s`);
  } else if (report === null) {
    console.log(`${status} ${suite.name} 0 tests ${seconds} s`);
    console.log("  (no test report, see test-results/regression.log)");
  } else {
    console.log(`${status} ${suite.name} ${report.numTotalTests} tests ${seconds} s`);
    if (failed) for (const name of failingNames(report)) console.log(`  ${name}`);
  }
}

writeFileSync(logPath, log.join("\n"));
process.exitCode = anyFailed ? 1 : 0;
