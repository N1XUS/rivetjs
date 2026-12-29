// Server suite: a HomePlan with floors, layers and zoom at rest: complete and readable before any code runs.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { HOUSE } from "../../cdk/tests/house-fixture.ts";
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { HomeMap } from "../src/components/home-plan/home-map.tsx";
import { HomePlan } from "../src/components/home-plan/index.ts";
import type { HomePlanLayer } from "../src/components/home-plan/index.ts";

/** Without the markers of the resume format. */
const plain = (html: string): string => html.replace(/<!--.*?-->/g, "");
const count = (html: string, part: RegExp): number => html.match(new RegExp(part, "g"))?.length ?? 0;
const tagOf = (html: string, part: string): string => html.match(new RegExp(`<[^>]*${part}[^>]*>`))?.[0] ?? "";
type Line = [number, number, number, number];
const ON = { one: { value: 0.6 }, three: { value: 0.4 } };

test("house SSR: the lowest floor with its name, its lights and a rail with the highest floor on top", async () => {
  const html = plain(await renderToString(() => <HomePlan plan={HOUSE} states={ON} />));
  assert.match(html, /data-floors="2"/);
  assert.match(html, /home-plan__name[^>]*>(<[^>]*>)*Downstairs/);
  assert.match(html, /home-plan__note[^>]*>(<[^>]*>)*1 light on/);
  const picks = [...html.matchAll(/data-home-plan-pick="(\w+)"/g)].map((match) => match[1]);
  assert.deepEqual(picks, ["up", "down"]);
  assert.match(tagOf(html, 'data-home-plan-pick="down"'), /aria-checked="true"/);
  assert.match(tagOf(html, 'data-home-plan-pick="up"'), /aria-label="Upstairs, 1 light on"/);
  // One picture: there is nothing below the lowest floor.
  assert.equal(count(html, /data-home-plan-picture/), 1);
  // Its rooms can be pressed, those of the other floor cannot.
  assert.doesNotMatch(tagOf(html, 'data-home-plan-room="a"'), / hidden/);
  assert.match(tagOf(html, 'data-home-plan-room="c"'), / hidden/);
  assert.match(tagOf(html, 'data-slot="home-plan-stairs"'), /data-away="true"/);
  assert.doesNotMatch(tagOf(html, 'data-slot="home-plan-zoom"'), /data-shown/);
});

test("house SSR: an upper floor lies over a pale one, all floors lie apart", async () => {
  const up = plain(await renderToString(() => <HomePlan plan={HOUSE} defaultFloor="up" />));
  assert.equal(count(up, /data-home-plan-picture/), 2);
  assert.equal(count(up, /data-place="below"/), 1);
  const whole = plain(await renderToString(() => <HomePlan plan={HOUSE} defaultWhole states={ON} />));
  assert.equal(count(whole, /data-place="apart"/), 2);
  assert.match(whole, /home-plan__name[^>]*>(<[^>]*>)*Whole house/);
  assert.match(whole, /home-plan__note[^>]*>(<[^>]*>)*2 lights on/);
  assert.doesNotMatch(tagOf(whole, 'data-home-plan-floor="up"'), / hidden/);
  assert.match(tagOf(whole, 'data-home-plan-room="a"'), / hidden/);
});

test("house SSR: an open room brings its floor", async () => {
  const html = plain(await renderToString(() => <HomePlan plan={HOUSE} defaultRoom="d" />));
  assert.match(tagOf(html, 'data-home-plan-pick="up"'), /aria-checked="true"/);
  assert.match(html, /home-plan__name[^>]*>(<[^>]*>)*D</);
  assert.match(html, /home-plan__note[^>]*>(<[^>]*>)*Upstairs/);
  assert.doesNotMatch(tagOf(html, 'data-home-plan-stairs="d b"'), /data-away="true"/);
  assert.match(tagOf(html, 'data-home-plan-stairs="b d"'), /data-away="true"/);
});

test("layers SSR: things with onPress are named buttons, pins are there, neither for a hidden layer", async () => {
  const layer = (isShown: boolean): HomePlanLayer => ({
    isShown: () => isShown,
    things: [
      { box: [10, 10, 20, 20], room: "a", label: () => "Router", onPress() {}, draw() {} },
      { box: [30, 10, 40, 20], draw() {} },
    ],
    pins: [{ at: [15, 15], height: 20, text: () => "640 Mbps" }],
  });
  const html = plain(await renderToString(() => <HomePlan plan={HOUSE.floors[0]!} layers={[layer(true)]} />));
  assert.equal(count(html, /data-home-plan-thing=/), 1);
  assert.match(tagOf(html, "data-home-plan-thing="), /aria-label="Router"/);
  assert.doesNotMatch(tagOf(html, "data-home-plan-thing="), / hidden/);
  assert.match(html, /home-plan-pin[^>]*>(<[^>]*>)*640 Mbps/);
  const hidden = plain(await renderToString(() => <HomePlan plan={HOUSE.floors[0]!} layers={[layer(false)]} />));
  assert.match(tagOf(hidden, "data-home-plan-thing="), / hidden/);
  assert.match(tagOf(hidden, 'data-slot="home-plan-pin"'), /data-away="true"/);
});

test("map SSR: a door on the line of a wall, but beyond its end, leaves the wall as long as it is", async () => {
  const wall = [100, 100, 200, 100] as const;
  const drawn = async (line: Line): Promise<string[]> => {
    const plan = { ...HOUSE.floors[0]!, walls: [wall], doors: [{ id: "far", name: "Far", line }] } as HomePlanShape;
    const html = await renderToString(() => <HomeMap plan={plan} aspect={1.5} place="home" colors={undefined} />);
    return [...plain(html).matchAll(/<path[^>]*home-map__wall[^>]*>/g)].map(([tag]) => /\sd="([^"]*)"/.exec(tag)![1]!);
  };
  const whole = await drawn([100, 300, 130, 300]);
  assert.ok(whole.length > 0);
  assert.deepEqual(await drawn([240, 100, 270, 100]), whole);
  assert.notDeepEqual(await drawn([130, 100, 160, 100]), whole);
});

test("one plan SSR: nothing of a house in it", async () => {
  const html = plain(await renderToString(() => <HomePlan plan={HOUSE.floors[0]!} states={ON} onDevicePress={() => {}} />));
  assert.doesNotMatch(html, /home-plan__(title|rail|floor|zoom|stairs|thing)|data-large|data-floors|data-place|data-whole/);
});
