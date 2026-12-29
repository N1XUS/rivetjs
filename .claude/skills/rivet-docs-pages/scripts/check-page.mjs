#!/usr/bin/env node
// Measures component pages of apps/ui-docs: node check-page.mjs <component…> | --all | --all-new (not in git yet) [--rows]
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const pages = root + "apps/ui-docs/content/components/";
const examples = root + "apps/ui-docs/examples/";
/** `::api{symbol="…"}` draws its table from here. Our own options have a description, inherited HTML ones have none. */
const symbols = new Map(JSON.parse(readFileSync(root + "apps/ui-docs/src/generated/api.json", "utf8")).symbols.map((s) => [s.key, s]));
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
let names = args.filter((a) => !a.startsWith("--"));
if (flags.has("--all") || flags.has("--all-new")) {
  const known = new Set(execFileSync("git", ["-C", root, "ls-files", pages], { encoding: "utf8" }).split("\n").map((f) => f.split("/").pop()));
  names = readdirSync(pages).filter((f) => f.endsWith(".md") && f !== "overview.md" && (flags.has("--all") || !known.has(f))).map((f) => f.slice(0, -3));
}
if (!names.length) {
  console.error("Name a component, or pass --all / --all-new.");
  process.exit(2);
}

/** Props every component has: no example of their own. */
const COMMON = new Set(["class", "children", "style", "ref", "render", "id", "key", "slot", "labels"]);
/** Described too, but they belong to every button and field: shown on the pages of those. */
const INHERITED = /^(r:|aria-|on(Press|Key|Focus|Blur|Click|Hover)|autoFocus$|excludeFromTabOrder$|preventFocusOnPress$)/;
const section = (text, title) => text.split(`\n## ${title}`)[1]?.split("\n## ")[0] ?? "";

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(dir + e.name + "/") : [dir + e.name]));
}

const found = names.map((name) => {
  if (!existsSync(pages + name + ".md")) return { name, missing: ["no page"], unseen: [], kinds: [], long: [] };
  const page = readFileSync(pages + name + ".md", "utf8");
  const ids = [...new Set([...page.matchAll(/::example\{id="?([\w-]+)/g)].map((m) => m[1]))];
  const long = [];
  let source = "";
  for (const id of ids) {
    if (!existsSync(examples + id)) continue;
    let lines = 0;
    for (const file of files(examples + id + "/")) {
      if (!/\.tsx?$/.test(file) || file.endsWith("/example.ts")) continue;
      const text = readFileSync(file, "utf8");
      source += text;
      lines += text.split("\n").length;
    }
    if (lines > 120) long.push(`${id} ${lines}`);
  }
  // Tables with the head "Prop": labels, function child state and controller tables have another one.
  const api = [...section(page, "API Reference").matchAll(/^\| (?:Props?|Options?) .*\n(?:\|.*\n?)+/gm)].map((m) => m[0]).join("\n");
  const drawn = [...section(page, "API Reference").matchAll(/::api\{symbol="([^"]+Props)"/g)].flatMap((m) => (symbols.get(m[1])?.members ?? []).filter((member) => member.doc && member.kind === "property" && !INHERITED.test(member.name)).map((member) => member.name));
  const props = [...new Set([...api.matchAll(/^\| (`[^|]+?) +\|/gm)].flatMap((m) => [...m[1].matchAll(/`([a-z][A-Za-z]*)`/g)].map((p) => p[1])).concat(drawn))].filter((p) => !COMMON.has(p));
  const unseen = props.filter((p) => !new RegExp(`[\\s{.]${p}[\\s=:,}/>]`).test(source));
  const has = (pattern) => ids.some((id) => pattern.test(id.slice(name.length)));
  const kinds = [];
  if (props.includes("isDisabled") && !/isDisabled/.test(source)) kinds.push("disabled");
  // `defaultValue` has a `value`: held by the app when an example passes a name to it (`value={day}`).
  const held = props.filter((p) => /^default[A-Z]/.test(p)).flatMap((p) => [p[7].toLowerCase() + p.slice(8), `is${p.slice(7)}`]);
  if (held.length && !has(/controlled/) && !held.some((p) => new RegExp(`\\s${p}=\\{[a-z]\\w*(\\(\\))?\\}`).test(source))) kinds.push("controlled");
  if (!has(/custom-(?!styles)|render/)) kinds.push("custom piece");
  if (!has(/custom-styles/)) kinds.push("custom styles");
  const missing = [];
  if (!/^import /m.test(section(page, "Usage"))) missing.push("import in Usage");
  for (const title of ["Anatomy", "Examples", "Customization", "Styling Reference", "API Reference", "Accessibility", "Related Components"]) if (!page.includes(`\n## ${title}`)) missing.push(title);
  if (page.includes("\n## With other components")) missing.push("one link list, not two");
  return { name, examples: ids.length, props: props.length, missing, unseen, kinds, long };
});

found.sort((a, b) => b.kinds.length + b.unseen.length - (a.kinds.length + a.unseen.length));
if (flags.has("--rows")) {
  console.log("| Component | Examples | Kinds missing | Options never shown | Page | Long |\n| --- | --- | --- | --- | --- | --- |");
  for (const r of found) console.log(`| ${[r.name, r.examples, r.kinds.join(", "), r.unseen.map((p) => `\`${p}\``).join(" "), r.missing.join(", "), r.long.join(", ")].map((c) => c || "-").join(" | ")} |`);
} else {
  for (const r of found) {
    console.log(`${r.name}: ${r.examples ?? 0} examples, ${(r.props ?? 0) - r.unseen.length} of ${r.props ?? 0} options shown`);
    for (const [label, list] of [["kinds missing", r.kinds], ["never shown", r.unseen], ["page", r.missing], ["long", r.long]]) if (list.length) console.log(`  ${label}: ${list.join(", ")}`);
  }
}
