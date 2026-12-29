// Server suite: `RoverMap` before any code runs: rooms as buttons at their places, the robot, its track, the sentence.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { RoverMap, type RoverRobot } from "../src/components/rover-map/index.ts";
import { HOME } from "../../cdk/tests/home-fixture.ts";

const plain = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replaceAll("\u202f", " ")
    .replaceAll("\u00a0", " ");
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const VACUUM: RoverRobot = { id: "v", name: "Vacuum", state: "idle", dock: [168, 218], order: ["hall", "living"], left: 13.2 };
const MOWER: RoverRobot = { id: "m", name: "Mower", place: "garden", state: "idle", dock: [-34, 320], order: [] };

test("rover map SSR: rooms in their order, a robot at its dock, what it will take", async () => {
  const html = plain(await renderToString(() => <RoverMap class="mine" aria-label="Robots" plan={HOME} robots={[VACUUM]} />));
  assert.match(html, /class="rover-map mine"/);
  assert.equal(count(html, /<button[^>]*data-home-map-part="/g), 5);
  assert.match(html, /<button[^>]*aria-label="Hall, number 1"[^>]*aria-pressed="true"|<button[^>]*aria-pressed="true"[^>]*aria-label="Hall, number 1"/);
  assert.match(html, /aria-label="Kitchen"/);
  assert.equal(count(html, /class="rover-map__pick"/g), 2);
  assert.equal(count(html, /class="rover-map__body"/g), 1);
  assert.match(html, /2 rooms, about 14 min/);
  assert.match(html, />Start</);
  // One robot needs no switch.
  assert.doesNotMatch(html, /rover-map__robots|class="rover-map__track"|NaN|undefined/);
});

test("rover map SSR: two robots; the garden is away while the home is looked at", async () => {
  const html = plain(await renderToString(() => <RoverMap plan={HOME} robots={[VACUUM, MOWER]} />));
  const button = (id: string) => html.match(new RegExp(`<button[^>]*data-home-map-part="${id}"[^>]*>`))![0];
  assert.match(button("front"), /data-away/);
  assert.doesNotMatch(button("hall"), /data-away/);
  // A bed is nothing for a mower.
  assert.doesNotMatch(html, /data-home-map-part="beds"/);
  assert.match(html, />Mower</);
  assert.equal(count(html, /class="rover-map__dock"/g), 1);
  assert.equal(count(html, /class="rover-map__body"/g), 1);
  const garden = plain(await renderToString(() => <RoverMap plan={HOME} robots={[VACUUM, MOWER]} robot="m" />));
  assert.equal(count(garden, /class="rover-map__body"/g), 2);
  assert.match(garden, /Tap the lawns to mow/);
});

test("rover map SSR: caught, with its track", async () => {
  const robot: RoverRobot = {
    ...VACUUM,
    state: "caught",
    problem: "Caught on a cable",
    part: "hall",
    at: [200, 180],
    track: [
      [168, 218],
      [168, 180, false, "hall"],
      [200, 180, true, "hall"],
    ],
  };
  const html = plain(await renderToString(() => <RoverMap plan={HOME} robots={[robot]} />));
  assert.match(html, /role="status"[^>]*>Caught on a cable: Hall</);
  assert.match(html, /<g[^>]*data-caught/);
  assert.match(html, /<path[^>]*d="M168 180L200 180"/);
  assert.match(html, /<path[^>]*d="M168 218L168 180"/);
  assert.match(html, />Go on</);
});
