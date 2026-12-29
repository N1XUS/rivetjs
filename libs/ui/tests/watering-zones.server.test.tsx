// Server suite: `WateringZones` at rest: the whole evening can be read before any code runs.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { runWatering, startWatering } from "@rivetjs/cdk/watering";
import { useWateringZone, WateringZones, type WateringZone } from "../src/components/watering-zones/index.ts";
import { HOME } from "../../cdk/tests/home-fixture.ts";

const plain = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replaceAll("\u202f", " ")
    .replaceAll("\u00a0", " ");
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const AT = Date.UTC(2026, 6, 24, 19);
const ZONES: WateringZone[] = [
  { id: "back", name: "Back lawn", minutes: 12, pressure: 1.9 },
  { id: "beds", name: "Beds", minutes: 6, pressure: 2.7 },
  { id: "orchard", name: "Orchard", minutes: 14, portion: 5, soak: 10, pressure: 1.2 },
  { id: "front", name: "Front lawn", minutes: 0, pressure: 1.9 },
];
const SETTINGS = { gap: 1, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } };

test("watering zones SSR: the map with its zones, lanes as sliders, the pump, times of the garden", async () => {
  const html = plain(
    await renderToString(() => (
      <WateringZones class="mine" aria-label="Garden" plan={HOME} zones={ZONES} settings={SETTINGS} startsAt={AT} timeZone="Europe/Kyiv" onStart={() => {}} />
    )),
  );
  assert.match(html, /<div[^>]*role="group"[^>]*class="watering-zones mine"|<div[^>]*class="watering-zones mine"[^>]*role="group"/);
  assert.equal(count(html, /<button[^>]*data-home-map-part="/g), 4);
  assert.match(html, /<svg[^>]*class="home-map__picture"/);
  assert.equal(count(html, /<div[^>]*role="slider"/g), 4);
  assert.match(html, /aria-label="Orchard, minutes"/);
  assert.match(html, /aria-valuetext="12 min"/);
  assert.match(html, /aria-valuetext="Off"/);
  // The orchard gets its water in three parts, the front lawn none.
  const lane = (id: string) =>
    html
      .split(`data-watering-row="${id}"`)[1]!
      .split("data-watering-row")[0]!
      .match(/data-watering-pieces[^>]*>(.*?)<\/g>/)![1]!;
  assert.equal(count(lane("orchard"), /<rect/g), 3);
  assert.equal(count(lane("front"), /<rect/g), 0);
  assert.match(html, /10:00 PM to \d+:\d\d PM/);
  assert.match(html, /<path[^>]*data-watering-curve/);
  assert.equal(count(html, /<span[^>]*role="slider"/g), 2);
  assert.match(html, /aria-valuetext="2\.2 bar"/);
  // Every picture that is used is there.
  for (const [, id] of html.matchAll(/(?:href="|url\()#([^")]+)/g)) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, />Water now</);
  assert.doesNotMatch(html, /NaN|undefined|data-live|data-locked|data-skipped/);
});

test("watering zones SSR: an evening that runs, without a pump and without a map", async () => {
  const settings = { gap: 2, season: 1 };
  const progress = runWatering({ zones: ZONES, settings, progress: startWatering({ zones: ZONES, settings }) }, 5);
  const html = plain(
    await renderToString(() => (
      <WateringZones zones={ZONES} settings={settings} progress={progress} startsAt={AT} locale="de" timeZone="Europe/Berlin" onStop={() => {}} />
    )),
  );
  assert.match(html, /data-live/);
  assert.match(html, /data-locked/);
  assert.match(html, /Back lawn, 7 Min\. left\. Done at \d\d:\d\d/);
  assert.match(html, /data-watering-clock[^>]*>21:05</);
  assert.match(html, />Stop</);
  assert.doesNotMatch(html, /data-watering-curve|data-home-map-canvas|bar</);
});

test("watering zones SSR: a skipped evening says why", async () => {
  const html = plain(
    await renderToString(() => (
      <WateringZones
        zones={ZONES}
        settings={SETTINGS}
        startsAt={AT}
        skip={{ text: "8 mm of rain by noon", isRain: true }}
        labels={{ anyway: "Trotzdem" }}
        onWaterAnyway={() => {}}
      />
    )),
  );
  assert.match(html, /role="status"[^>]*>8 mm of rain by noon</);
  assert.match(html, /data-skipped/);
  assert.match(html, />Trotzdem</);
});

test("watering zones SSR: a layout of parts, and the words of an app", async () => {
  const html = plain(
    await renderToString(() => (
      <WateringZones
        zones={ZONES}
        settings={SETTINGS}
        startsAt={AT}
        formatPressure={(bar, part) => `${Math.round(bar * 14.5)}${part === "full" ? " psi" : ""}`}
      >
        <WateringZones.Timeline />
        <WateringZones.Actions>
          <WateringZones.StartButton>{(state) => <b>{state.text()}, please</b>}</WateringZones.StartButton>
        </WateringZones.Actions>
      </WateringZones>
    )),
  );
  assert.match(html, /<b>Water now, please<\/b>/);
  assert.match(html, /aria-valuetext="32 psi"[^>]*>32</);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, /watering-zones__(stage|line|gear)|undefined/);
});

const Left = () => <i>{useWateringZone().text()}</i>;
test("watering zones SSR: a component of the app beside a lane knows its zone", async () => {
  const html = plain(
    await renderToString(() => (
      <WateringZones zones={ZONES} settings={SETTINGS} startsAt={AT}>
        <WateringZones.Timeline>
          <WateringZones.Zones>{(zone) => <WateringZones.Zone zone={zone()} actions={() => <Left />} />}</WateringZones.Zones>
        </WateringZones.Timeline>
      </WateringZones>
    )),
  );
  assert.deepEqual(html.match(/<i>.*?<\/i>/g), ["<i>12 min</i>", "<i>6 min</i>", "<i>14 min</i>", "<i>Off</i>"]);
});
