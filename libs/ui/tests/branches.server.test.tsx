// Server suite of Branches: the first picture is complete without a script, and content is text.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Branches } from "../src/components/branches/index.ts";

const html = async (view: () => unknown) => (await renderToString(view as never)).replace(/<!--.*?-->/g, "");
const COMMITS = [
  { id: "x", title: "Merge <b>photos</b>", branch: "main", parents: ["m1", "p1"] },
  { id: "p1", title: "Add photos", branch: "photos", parents: ["m1"] },
  { id: "m1", title: "First version", branch: "main", parents: [] },
];
const BRANCHES = [
  { name: "main", tip: "x" },
  { name: "photos", tip: "p1", color: "teal" },
];

test("branches SSR: lines, dots, the ring, names and sizes are there", async () => {
  const page = await html(() => <Branches branches={BRANCHES} class="mine" commits={COMMITS} current="main" opened="m1" repository="ferry-times" />);
  assert.match(page, /class="[^"]*branches mine"/);
  assert.equal(page.match(/data-branches-edge/g)!.length, 3);
  assert.equal(page.match(/data-branches-dot/g)!.length, 3);
  assert.match(page, /viewBox="0 -\d+ 60 \d+"/);
  assert.match(page, /--branches-color:\s?teal/);
  assert.match(page, /--branches-size:\s?1\.95/);
  assert.match(page, /Merge &lt;b>photos|Merge &lt;b&gt;photos/);
  assert.equal(page.match(/tabindex="0"/gi)!.length, 1);
  assert.match(page, /Everything is merged/);
  assert.doesNotMatch(page, /innerHTML|undefined|NaN/);
});

test("branches SSR: what is folded has no row, its lines are hidden", async () => {
  const page = await html(() => <Branches branches={BRANCHES} commits={COMMITS} current="main" defaultFolded={["photos"]} />);
  assert.equal(page.match(/data-branches-row="/g)!.length, 2);
  assert.equal(page.match(/visibility:\s?hidden/g)!.length, 3);
  assert.match(page, /aria-label="Unfold 1 commit of photos"/);
});
