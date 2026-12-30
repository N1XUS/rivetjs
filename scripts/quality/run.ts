/** Copies, complex functions and code that is hard to hold in the head: `node scripts/quality/run.ts [--check | --update] [--only <path part>]`. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { copyGroups, findingsOf, newFindings, toBaseline, type Finding } from "./findings.ts";
import { readSources } from "./sources.ts";

const ROOT = new URL("../../", import.meta.url).pathname.replace(/\/$/, "");
const BASELINE = `${ROOT}/scripts/quality/baseline.json`;
const SHOWN = 25;

const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : "";

function printReport(findings: readonly Finding[]): void {
  const kinds = Map.groupBy(findings, ({ key }) => key.split(" ")[0]);
  for (const [kind, found] of kinds) {
    console.log(`\n${kind}: ${found.length}`);
    const worst = found.toSorted((one, two) => two.value - one.value).slice(0, SHOWN);
    for (const { text } of worst) console.log(`  ${text}`);
  }
  if (only) return;
  console.log("\ngroups of copies");
  for (const group of copyGroups(sources).slice(0, SHOWN)) console.log(`  ${group.length} × ${group[0].name}: ${group.map(({ at }) => at).join(", ")}`);
}

/** Red only for what this change adds or makes worse; what was there before stays a known debt. */
function check(findings: readonly Finding[]): void {
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : {};
  const added = newFindings(findings, baseline);
  for (const { text } of added) console.log(text);
  const now = toBaseline(findings);
  const gone = Object.keys(baseline).filter((key) => !(key in now)).length;
  console.log(`quality: ${added.length} new, ${Object.keys(now).length} known, ${gone} gone${gone ? " (run --update to keep them out)" : ""}`);
  if (added.length) process.exitCode = 1;
}

const sources = readSources(ROOT);
const findings = findingsOf(sources).filter(({ text }) => text.includes(only));
if (args.includes("--update") && only) throw new Error("--update writes the whole baseline: leave --only out");
if (args.includes("--update")) writeFileSync(BASELINE, `${JSON.stringify(toBaseline(findings), null, 2)}\n`);
else if (args.includes("--check")) check(findings);
else printReport(findings);
