// Server suite: the device set (`SensorTile`, `DeviceTile`, `EnergyFlow`) at rest: complete and readable before any code runs.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { CameraTile } from "../src/components/camera-tile/index.ts";
import { DeviceTile } from "../src/components/device-tile/index.ts";
import { EnergyFlow, type EnergyMoment } from "../src/components/energy-flow/index.ts";
import { RuleSentence } from "../src/components/rule-sentence/index.ts";
import { SensorTile } from "../src/components/sensor-tile/index.ts";
import { TvRemote } from "../src/components/tv-remote/index.ts";

/** Without the markers of the resume format. */
const plain = (html: string): string => html.replace(/<!--.*?-->/g, "");
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

test("sensor tile SSR: value, worst moment, line with its colours, hours of the home", async () => {
  const html = plain(
    await renderToString(() => (
      <SensorTile.Group aria-label="Sensors" now={NOW} timeZone="Europe/Kyiv">
        <SensorTile
          class="mine"
          name="Bathroom"
          history={[
            { at: NOW - 24 * HOUR, value: 50 },
            { at: NOW - 8 * HOUR, value: 84 },
            { at: NOW, value: 52 },
          ]}
          comfort={[40, 60]}
          limits={[{ value: 75, side: "above", level: "danger", text: "too humid" }]}
          valueText={(value) => `${Math.round(Number(value))} %`}
        />
      </SensorTile.Group>
    )),
  );
  assert.match(html, /<div[^>]*class="sensor-tile-group"/);
  assert.match(html, /class="sensor-tile mine"/);
  assert.match(html, /data-sensor-value[^>]*>52 %</);
  assert.match(html, /<span[^>]*data-level="danger"[^>]*>84 % at 7:10\s?AM</);
  const [, id] = html.match(/<linearGradient[^>]* id="([^"]+)"/i) ?? [];
  assert.ok(id && html.includes(`url(#${id})`), "the line has its own gradient");
  assert.match(html, /<path d="M0 \d+l4 /);
  assert.deepEqual(
    [...html.matchAll(/sensor-tile__hour"[^>]*>(\d+)\s?[AP]M</g)].map(([, hour]) => hour),
    ["6", "12", "6", "12"],
  );
  assert.match(html, /<input[^>]*aria-label="Bathroom, history"/);
  assert.match(html, /aria-valuetext="52 %, 3:10\s?PM"/);
  assert.doesNotMatch(html, /NaN|undefined/);
  assert.doesNotMatch(html, /data-raised/);
});

test("sensor tile SSR: marks for on and off, and a home with an alarm in the first picture", async () => {
  const html = plain(
    await renderToString(() => (
      <SensorTile
        name="Sink"
        events={[{ from: NOW - 3 * HOUR, to: NOW - 2.9 * HOUR }]}
        now={NOW}
        alarm={{ kind: "water", title: "Water!", text: "Since 15:10", action: "Close the valve" }}
      />
    )),
  );
  assert.equal(count(html, /class="sensor-tile__mark"/g), 48);
  assert.equal(count(html, /class="sensor-tile__mark"[^>]*data-on/g), 1);
  assert.match(html, /data-raised/);
  assert.match(html, /data-alarm="on"/);
  assert.match(html, /data-sensor-value[^>]*>Water!</);
  assert.match(html, /role="alert"[^>]*>Sink\. Water!\. Since 15:10</);
  assert.match(html, /data-sensor-water[^>]*translateY\(0%\)/);
  assert.match(html, />Close the valve</);
  assert.doesNotMatch(html, /<button[^>]*inert/);
});

test("device tile SSR: a switch with a name, the fill, and what an open one has to show", async () => {
  const html = plain(
    await renderToString(() => (
      <DeviceTile.Group>
        <DeviceTile name="TV" value={true} status="82 W" detail="0.32 kWh today">
          <DeviceTile.History aria-label="Power today" values={[0, 2, 4]} labels={["0", "Now"]} />
          <DeviceTile.Timer label="Switches off at 16:10" options={[15, 60, 90]} value={60} />
        </DeviceTile>
        <DeviceTile name="Fan" value={false} asked={true} />
        <DeviceTile name="Washer" value={true} progress={0.4} />
        <DeviceTile name="Heater" value={false} isUnanswered />
      </DeviceTile.Group>
    )),
  );
  assert.match(html, /<button[^>]*role="switch"[^>]*aria-label="TV"[^>]*aria-checked="true"/);
  assert.match(html, /aria-label="TV, details"/);
  // Only the one with details opens.
  assert.equal(count(html, /data-device-expand/g), 1);
  assert.deepEqual(
    [...html.matchAll(/data-state="(\w+)"/g)].map(([, state]) => state),
    ["on", "asked", "on", "unanswered"],
  );
  assert.match(html, /height:\s?50%/);
  assert.match(html, /aria-pressed="true"[^>]*>1 hr</);
  assert.match(html, />1\.5 hr</);
  assert.match(html, /translateY\(60%\)/);
  assert.match(html, /role="status"[^>]*>Heater\. No answer</);
  assert.doesNotMatch(html, /data-open/);
});

test("device tile SSR: alone it does not open, in a group it can be open from the start", async () => {
  const alone = plain(
    await renderToString(() => (
      <DeviceTile name="TV" value={true}>
        Details
      </DeviceTile>
    )),
  );
  assert.doesNotMatch(alone, /data-device-expand|Details/);
  const open = plain(
    await renderToString(() => (
      <DeviceTile.Group>
        <DeviceTile defaultOpen name="TV" value={true}>
          Details
        </DeviceTile>
      </DeviceTile.Group>
    )),
  );
  assert.match(open, /data-open/);
  assert.match(open, /aria-expanded="true"/);
  assert.doesNotMatch(open, /data-opened/);
});

const MOMENTS: EnergyMoment[] = [
  { at: NOW - 12 * HOUR, home: 0.5, sun: 0, battery: -0.5, store: 0.4 },
  { at: NOW, home: 1, sun: 5, battery: 2.5, store: 0.62 },
  { at: NOW + 12 * HOUR, home: 2, sun: 0, battery: -2, store: 0.5 },
];

test("energy flow SSR: places, numbers, streams and both parts of the day", async () => {
  const html = plain(await renderToString(() => <EnergyFlow class="mine" moments={MOMENTS} now={NOW} timeZone="Europe/Kyiv" />));
  assert.match(html, /class="energy-flow mine"/);
  assert.deepEqual(
    [...html.matchAll(/data-energy-value[^>]*>([^<]*)</g)].map(([, text]) => text),
    ["5.0 kW", "2.5 kW", "1.5 kW", "1.0 kW"],
  );
  assert.match(html, />62%</);
  assert.match(html, />Battery <\/span>/);
  assert.match(html, /data-energy-time[^>]*>3:10\s?PM</);
  assert.match(html, />Battery full, the rest is sold</);
  assert.equal(count(html, /data-energy-stream=/g), 8);
  assert.match(html, /data-energy-stream="gridHome"[^>]*><path[^>]*stroke-width="0"/);
  assert.equal(count(html, /<path[^>]*d="M[^"]*Z"/g), 2);
  assert.match(html, /<input[^>]*aria-label="Time of day"/);
  assert.doesNotMatch(html, /NaN|undefined|data-away/);
});

test("energy flow SSR: a home without a sun, words in another language", async () => {
  const html = plain(
    await renderToString(() => (
      <EnergyFlow
        labels={{ grid: "Мережа", power: (value) => `${value} кВт`, gridOnly: "Енергія з мережі" }}
        locale="uk-UA"
        moments={[
          { at: 0, home: 1.25 },
          { at: 24 * HOUR, home: 1.25 },
        ]}
        now={12 * HOUR}
      />
    )),
  );
  assert.deepEqual(
    [...html.matchAll(/data-energy-place="(\w+)"/g)].map(([, place]) => place),
    ["grid", "home"],
  );
  assert.match(html, />1,3 кВт</);
  assert.match(html, />Енергія з мережі</);
  assert.match(html, />Мережа</);
});

test("camera tile SSR: the live picture, its day with marks, the slider; a moment of the app is there at once", async () => {
  const events = [{ at: NOW - 5 * HOUR, text: "A fox" }];
  const html = plain(
    await renderToString(() => (
      <CameraTile class="mine" name="Garden" now={NOW} timeZone="Europe/Kyiv" src="/garden.jpg" events={events} onTalkStart={() => {}} />
    )),
  );
  assert.match(html, /class="camera-tile mine"/);
  assert.match(html, /<img[^>]*alt="Garden"[^>]*src="\/garden.jpg"/);
  assert.match(html, /data-camera-tag[^>]*>Live</);
  assert.equal(count(html, /class="camera-tile__mark"/g), 72);
  assert.ok(count(html, /data-much/g) > 0);
  assert.match(html, />Yesterday 3:10\s?PM</);
  assert.match(html, /<input[^>]*aria-valuetext="Live"/);
  assert.match(html, /Hold to talk/);
  assert.doesNotMatch(html, /data-camera-cover=/, "no button for a cover that is not there");
  assert.doesNotMatch(html, /NaN|undefined|data-away/);
  const past = plain(await renderToString(() => <CameraTile name="Garden" now={NOW} at={NOW - 6 * HOUR} timeZone="Europe/Kyiv" src="/g.jpg" />));
  assert.match(past, /data-away/);
  assert.match(past, /data-camera-tag[^>]*>9:10\s?AM</);
  assert.match(past, /data-camera-needle[^>]*translate3d\(clamp\(2px, 75\.000%/);
});

test("camera tile SSR: covered, the picture is hidden and inert, and the lid says since when", async () => {
  const html = plain(
    await renderToString(() => (
      <CameraTile name="Garden" now={NOW} timeZone="Europe/Kyiv" src="/g.jpg" cover={{ value: true }} coveredAt={NOW - HOUR} onCoverChange={() => {}} />
    )),
  );
  const [picture] = html.match(/<div[^>]*data-camera-picture[^>]*>/) ?? [];
  assert.match(picture!, /inert/);
  assert.match(picture!, /visibility:\s?hidden/);
  assert.match(html, /<div[^>]*data-camera-cover-hides[^>]*visibility:\s?hidden/);
  assert.match(html, /Covered since 2:10\s?PM/);
  assert.match(html, /aria-pressed="true"/);
});

test("rule sentence SSR: one sentence to be read, slots as buttons in the order of the language", async () => {
  const html = plain(
    await renderToString(() => (
      <RuleSentence
        name="Evening light"
        parts={["When ", { slot: "when" }, { slot: "if", before: " and " }, ", set ", { slot: "what" }]}
        slots={[
          { id: "what", label: "Lamps", value: "all", options: [{ value: "all", text: "all lamps" }] },
          { id: "when", label: "Trigger", value: "sunset", options: [{ value: "sunset", text: "the sun sets" }] },
          { id: "if", label: "Condition", value: null, addLabel: "Add a condition", options: [{ value: "home", text: "someone is home" }] },
        ]}
        next="Next: today at 15:58"
        runs={[{ when: "Monday", text: "No answer", isFailed: true }]}
        onTry={() => []}
      />
    )),
  );
  assert.match(html, /rule-sentence__whole[^>]*>When the sun sets, set all lamps</);
  assert.deepEqual(
    [...html.matchAll(/<button[^>]*data-rule-slot="(\w+)"/g)].map(([, id]) => id),
    ["when", "if", "what"],
  );
  assert.match(html, /aria-label="Trigger: the sun sets"/);
  assert.match(html, /aria-label="Add a condition"/);
  assert.match(html, /<li[^>]*data-failed[^>]*><span[^>]*>Monday/);
  assert.match(html, /Next: today at 15:58/);
  assert.doesNotMatch(html, /role="listbox"|NaN|>undefined|null</);
});

test("tv remote SSR: with a screen its focused picture is in the middle; alone there is only the remote", async () => {
  const items = ["a", "b", "c", "d"].map((id) => ({ id, title: `Film ${id}`, src: `/${id}.jpg` }));
  const html = plain(
    await renderToString(() => (
      <TvRemote name="TV" volume={0.3} onVolumeChange={() => {}} onPowerChange={() => {}}>
        <TvRemote.Screen>
          <TvRemote.Shelves rows={[{ title: "Films", items }]} defaultFocused={{ row: 0, column: 2 }} progress={0.4} />
        </TvRemote.Screen>
        <TvRemote.Controls />
        <TvRemote.Keys />
      </TvRemote>
    )),
  );
  assert.match(html, /--tv-remote-at:\s?2/);
  assert.equal(count(html, /data-focused/g), 1);
  assert.match(html, /role="status"[^>]*>Film c</);
  assert.match(html, /data-tv-level[^>]*translateY\(70/);
  assert.match(html, /aria-valuetext="30%"/);
  assert.match(html, /aria-label="Switch off"/);
  assert.doesNotMatch(html, /aria-label="(Home|Play|Mute)"|NaN|undefined/);
  const alone = plain(await renderToString(() => <TvRemote name="TV" value={false} onPowerChange={() => {}} />));
  assert.doesNotMatch(alone, /tv-remote__screen|type="range"/);
  assert.match(alone, /data-off/);
  assert.match(alone, /aria-label="Switch on"/);
  assert.match(alone, /<button[^>]*aria-label="Back"[^>]*disabled/);
});
