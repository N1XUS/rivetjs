// Diagnostic explanations (explain.json): one per registered code, and every Avoid / Prefer pair does what it says.
import { describe, expect, it } from "vitest";
import { compile, hasDerivedModel } from "@rivetjs/compiler";
import { CODES } from "@rivetjs/compiler/codes";
import { explainCode, explainedCodes, explanationMarkdown } from "../explain.ts";
import table from "../explain.json" with { type: "json" };

/** Codes whose pair needs compile options (resume module, server exports, scoped styles). */
const RESUME = new Set(["RV2001", "RV3009"]);
/** Codes of the derived resume model (M2): the pair compiles with `resume: { module }`; skipped on a wasm build without it. */
const DERIVED = new Set(["RV2103", "RV2104"]);
const SERVER_EXPORTS = new Set(["RV3007", "RV3008", "RV3009", "RV3010"]);
const STYLES = new Set(["RV5001", "RV5002"]);
/** Not reproducible by a single-file compile: i18n catalogs (RV4xxx), options / panics, project checks, RV2144 (server: a framework island failed to render), RV2145 / RV2146 / RV2148 (Vite build: bridge ownership, framework exports in browser code, Rivet runtime in a framework module), RV2149 (browser: framework island hydration recovery), RV2150 (server: Preact useId mask probe), RV2107 (server render: derived route data the resume table cannot encode), RV2108 (Vite build: a refused build-time evaluation, `tests/comptime.test.ts`), RV1017 (language service, type-aware: `tests/self-write.test.ts`), RV1020 / RV1021 (same, `tests/list-rows.test.ts`). */
const SKIP = /^RV4|^RV(7001|7101|7102|9001|2144|2145|2146|2148|2149|2150|2107|2108|3011|3101|1017|1020|1021)$/;

describe("explain", () => {
  it("covers every registered code, nothing else", () => {
    expect(table.codes.map((entry) => entry.code).sort()).toEqual(CODES.map((info) => info.code).sort());
    for (const explanation of explainedCodes()) {
      expect(explanation.fix.length, explanation.code).toBeGreaterThan(10);
      expect(explanation.messages.length, explanation.code).toBeGreaterThan(0);
    }
  });
  it("normalizes the code and renders Markdown", () => {
    expect(explainCode("rv1016")?.code).toBe("RV1016");
    expect(explainCode("1016")?.code).toBe("RV1016");
    expect(explainCode("RV0000")).toBeUndefined();
    const md = explanationMarkdown(explainCode("RV1016")!);
    expect(md).toContain("## RV1016:");
    expect(md).toContain("Fix: ");
  });
  it("Avoid triggers the code, Prefer compiles clean (both targets)", () => {
    const wrong: string[] = [];
    for (const explanation of explainedCodes()) {
      if (SKIP.test(explanation.code) || explanation.retired) continue;
      if (DERIVED.has(explanation.code) && !hasDerivedModel()) continue;
      const options = {
        filename: "src/a.tsx",
        ...(RESUME.has(explanation.code) ? { resume: { module: "src/a.tsx" } } : {}),
        ...(DERIVED.has(explanation.code) ? { resume: { module: "src/a.tsx" } } : {}),
        ...(SERVER_EXPORTS.has(explanation.code) ? { serverExports: true } : {}),
        ...(STYLES.has(explanation.code) ? { styles: { scope: "a" } } : {}),
      };
      const codes = (source: string) =>
        new Set(
          (["server", "dom"] as const).flatMap((target) => {
            // Compile warnings (RV2104, T10 fix 2) count too: `warnings`, the code is still emitted.
            const result = compile(source, { ...options, target } as never);
            return [...result.diagnostics, ...(result.warnings ?? [])].map((d) => d.code);
          }),
        );
      if (explanation.avoid && !codes(explanation.avoid).has(explanation.code)) wrong.push(`${explanation.code} avoid does not trigger it`);
      if (explanation.prefer && codes(explanation.prefer).size) wrong.push(`${explanation.code} prefer: ${[...codes(explanation.prefer)].join(", ")}`);
    }
    expect(wrong).toEqual([]);
  });
});
