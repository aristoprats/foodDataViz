import { describe, expect, it } from "vitest";
import { classify, decide } from "./merge-gate.mjs";

const modified = (path: string) => [{ status: "M" as const, path }];

describe("classify", () => {
  it("guides only is low", () => {
    expect(classify(modified("docs/guides/laptop-setup.md"), []).risk).toBe("low");
  });

  it("tests only is low", () => {
    const changes = [
      { status: "A" as const, path: "tests/db/x.test.ts" },
      { status: "M" as const, path: "src/lib/rating.test.ts" },
    ];
    expect(classify(changes, []).risk).toBe("low");
  });

  it("deleting a test is high", () => {
    const result = classify([{ status: "D", path: "tests/db/x.test.ts" }], []);
    expect(result.risk).toBe("high");
    expect(result.reasons.join("\n")).toContain("tests/db/x.test.ts");
  });

  it.each([
    "src/App.tsx",
    "worker/index.ts",
    "supabase/migrations/0004_x.sql",
    "data/sample/places.json",
    ".github/workflows/checks.yml",
    ".claude/agents/reviewer.md",
    "CLAUDE.md",
    "package.json",
    "scripts/merge-gate.mjs",
    "docs/decisions/0005-x.md",
    "docs/plans/phase-0-foundations.md",
    "docs/development-process.md",
  ])("code is high: %s", (path) => {
    expect(classify(modified(path), []).risk).toBe("high");
  });

  it("one high file makes the whole pull request high", () => {
    const changes = [...modified("docs/guides/a.md"), ...modified("src/App.tsx")];
    const result = classify(changes, []);
    expect(result.risk).toBe("high");
    expect(result.reasons.join("\n")).toContain("src/App.tsx");
  });

  it("removing an owner-verified assumption is high", () => {
    const changes = modified("docs/assumptions.md");
    expect(classify(changes, ["| A-012 | text | used by | Owner |"]).risk).toBe("high");
    expect(classify(changes, ["| A-012 | text | used by | Test: P0-T8 |"]).risk).toBe("low");
  });
});

describe("decide", () => {
  it("low passes", () => expect(decide("low", [])).toBe("pass"));
  it("high fails without the label", () => expect(decide("high", [])).toBe("fail"));
  it("high passes with owner-approved", () =>
    expect(decide("high", ["owner-approved"])).toBe("pass"));
});
