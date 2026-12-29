// Server suite: the smart home set (`LightPad`, `LightTile`, `SceneButton`, `HomePlan`, `ClimateDial`, `BlindControl`, `DoorLock`) at rest: complete and readable before any code runs.
import { test } from "vitest";
import assert from "node:assert/strict";
import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { BlindControl } from "../src/components/blind-control/index.ts";
import { ClimateDial } from "../src/components/climate-dial/index.ts";
import { DoorLock } from "../src/components/door-lock/index.ts";
import { HomePlan } from "../src/components/home-plan/index.ts";
import { LightPad } from "../src/components/light-pad/index.ts";
import { LightTile } from "../src/components/light-tile/index.ts";
import { SceneButton } from "../src/components/scene-button/index.ts";

/** Without the markers of the resume format. */
const plain = (html: string): string => html.replace(/<!--.*?-->/g, "");

test("light pad SSR: name, light, kinds, dots, ready lights and brightness", async () => {
  const html = plain(
    await renderToString(() => <LightPad class="mine" label="Floor lamp" value={{ tone: { kind: "white", kelvin: 2700 }, brightness: 0.6 }} />),
  );
  assert.match(html, /<div[^>]*role="group"[^>]*aria-label="Floor lamp"|<div[^>]*aria-label="Floor lamp"[^>]*role="group"/);
  assert.match(html, /class="light-pad mine"/);
  assert.match(html, /data-kind="white"/);
  assert.match(html, /data-face="ok"/);
  assert.match(html, /light-pad-status"[^>]*><span[^>]*>Warm white</);
  assert.equal(html.match(/role="radio"/g)?.length, 3);
  assert.equal(html.match(/role="option"/g)?.length, 4);
  // One dot can be used, the two others lie under it.
  assert.equal(html.match(/data-slot="color-area-thumb"/g)?.length, 3);
  assert.equal(html.match(/data-merged/g)?.length, 2);
  // Three equal colors, so that a white can fade into a gradient.
  const tones = [...html.matchAll(/--light-pad-tone-\d:\s*(#\w+)/g)].map(([, color]) => color);
  assert.equal(tones.length, 3);
  assert.equal(new Set(tones).size, 1);
  assert.match(html, /60%/);
});

test("light pad SSR: what the lamp cannot do is off, not gone; a lamp without brightness has no slider for it", async () => {
  const html = plain(await renderToString(() => <LightPad label="Hall" modes={["white"]} value={{ tone: { kind: "white", kelvin: 3100 } }} />));
  assert.equal(html.match(/role="radio"/g)?.length, 3);
  assert.equal(html.match(/<button[^>]*role="radio"[^>]*disabled|<button[^>]*disabled[^>]*role="radio"/g)?.length, 2);
  assert.match(html, />3100 K</);
  assert.doesNotMatch(html, /light-pad-brightness/);
});

test("light pad SSR: asked is shown, no answer is said and offers another try", async () => {
  const value = { tone: { kind: "white", kelvin: 2700 }, brightness: 1 } as const;
  const asked = { tone: { kind: "color", color: "hsb(36, 85%, 100%)" }, brightness: 1 } as const;
  const waiting = plain(await renderToString(() => <LightPad label="Lamp" value={value} asked={asked} />));
  assert.match(waiting, /data-face="asked"/);
  assert.match(waiting, />Amber</);
  const lost = plain(await renderToString(() => <LightPad label="Lamp" value={value} isUnanswered onRetry={() => {}} />));
  assert.match(lost, /data-face="unanswered"/);
  assert.match(lost, /role="status"[^>]*>Lamp Didn’t answer</);
  assert.match(lost, /<button[^>]*>Try again</);
});

test("scene button SSR: name, a dot for every device, on when the home looks like it", async () => {
  const lamp = createDevice({ value: 0.35, send: async () => {} });
  const blind = createDevice({ value: 0, send: async () => {} });
  const set = createScenes({
    movie: { name: "Movie night", steps: [sceneStep("Lamp", lamp, 0.35), sceneStep("Blind", blind, 0)] },
    morning: { name: "Morning", steps: [sceneStep("Lamp", lamp, 0), sceneStep("Blind", blind, 1)] },
  });
  const html = plain(
    await renderToString(() => (
      <>
        <SceneButton.Group aria-label="Scenes">
          <SceneButton scene={set.scenes.movie} />
          <SceneButton scene={set.scenes.morning} class="mine">
            Good morning
          </SceneButton>
        </SceneButton.Group>
        <SceneButton.Status scenes={set}>All devices are online</SceneButton.Status>
      </>
    )),
  );
  const [movie, morning] = html.match(/<button[\s\S]*?<\/button>/g)!;
  assert.match(movie!, /aria-pressed="true"/);
  assert.match(movie!, /Movie night/);
  assert.equal(movie!.match(/data-state="done"/g)?.length, 2);
  assert.match(morning!, /aria-pressed="false"/);
  assert.equal(morning!.match(/data-state="rest"/g)?.length, 2);
  assert.match(morning!, /class="scene-button mine"/);
  assert.match(morning!, /Good morning/);
  assert.match(html, /role="status"[^>]*>All devices are online</);
});

const HOME: HomePlanShape = {
  rooms: [
    { id: "a", name: "Living room", box: [0, 0, 100, 100] },
    { id: "b", name: "Kitchen", box: [100, 0, 200, 100] },
  ],
  walls: [
    [0, 0, 200, 0],
    [0, 100, 200, 100],
    [0, 0, 0, 100],
    [200, 0, 200, 100],
    [100, 0, 100, 100],
  ],
  blinds: [{ id: "blind", name: "Blind", windows: [[20, 0, 60, 0]] }],
  lamps: [
    { id: "one", name: "Ceiling", at: [50, 50], reach: 90 },
    { id: "two", name: "Pendant", at: [150, 50], reach: 90 },
  ],
};

test("home plan SSR: a drawn home with its light, rooms as buttons with their text", async () => {
  const html = plain(
    await renderToString(() => <HomePlan plan={HOME} states={{ one: { value: 0.6 } }} roomText={(room) => (room.id === "a" ? "21.5°" : undefined)} />),
  );
  assert.match(html, /viewBox="-21 -21 242 142"/);
  // One lamp is on: one light. The sun comes through the window.
  assert.equal(html.match(/<radialGradient/g)?.length, 1);
  assert.equal(html.match(/<linearGradient/g)?.length, 1);
  // The lamp that is off is a ring, so nothing appears when the canvas takes over.
  assert.equal(html.match(/<circle/g)?.length, 3);
  assert.match(html, /aria-label="Living room, 21\.5°"/);
  assert.match(html, /aria-label="Kitchen"/);
  assert.match(html, /<canvas[^>]*aria-hidden="true"/);
  assert.doesNotMatch(html, /home-plan-back|home-plan-device/);
  assert.doesNotMatch(html, /NaN|undefined/);
});

test("home plan SSR: an open room fills the view, its devices are buttons that say how they are", async () => {
  const html = plain(
    await renderToString(() => (
      <HomePlan
        plan={HOME}
        room="a"
        colors={{ card: "#1c1613", floor: "#eadccf" }}
        states={{ one: { value: 0.6 }, blind: { value: 0, isUnanswered: true } }}
        onDevicePress={() => {}}
      />
    )),
  );
  assert.match(html, /viewBox="-13 -13 126 126"/);
  assert.match(html, /aria-label="Whole home"/);
  assert.match(html, /aria-label="Ceiling, 60%"/);
  assert.match(html, /aria-label="Blind, No answer"/);
  assert.doesNotMatch(html, /aria-label="Pendant/);
  assert.match(html, /data-tone="dark"/);
  assert.match(html, /data-floor-tone="light"/);
  assert.match(html, /--home-plan-card: ?#1c1613/);
});

test("light tile SSR: a slider with its name, its level in words and its light", async () => {
  const html = plain(await renderToString(() => <LightTile label="Floor lamp" value={0.6} />));
  assert.match(html, /data-shape="square"|cell-slider--square/);
  assert.match(html, /<input[^>]*type="range"/);
  assert.match(html, /aria-valuetext="60%"/);
  assert.match(html, />Floor lamp</);
  // Nobody gave it a device: there is no pale fill under the full one.
  assert.doesNotMatch(html, /cell-slider-asked/);
  assert.match(plain(await renderToString(() => <LightTile label="Floor lamp" value={0} asked={0.6} />)), /cell-slider-asked/);
  const lost = plain(await renderToString(() => <LightTile label="Floor lamp" value={0} isUnanswered onRetry={() => {}} />));
  assert.match(lost, /data-face="unanswered"/);
  assert.match(lost, /No answer/);
});

const DAY = [
  { at: 7, value: 21, name: "for the morning" },
  { at: 23, value: 18, name: "for the night" },
];

test("climate dial SSR: heating, with its room, its way to go and its words", async () => {
  const html = plain(await renderToString(() => <ClimateDial class="mine" label="Living room" value={22} room={19.5} minutesLeft={35} plan={DAY} time={12} />));
  assert.match(html, /class="climate-dial mine"/);
  assert.match(html, /data-mode="heat"/);
  assert.doesNotMatch(html, /data-resting/);
  assert.match(html, /Warming up/);
  assert.match(html, /About 35 min/);
  assert.match(html, /Room 19\.5°/);
  assert.match(html, /aria-valuetext="22°"/);
  assert.match(html, /--climate-dial-from:\s*-7\.50deg/);
  assert.match(html, /--climate-dial-to:\s*30\.00deg/);
});

test("climate dial SSR: at rest the ring is the day; without a plan or a time it stays a dial", async () => {
  const rests = plain(await renderToString(() => <ClimateDial label="Living room" value={21} room={21} plan={DAY} time={12} />));
  assert.match(rests, /data-resting="true"/);
  assert.match(rests, /21° until 23:00/);
  assert.match(rests, /Then 18° for the night/);
  assert.equal(rests.match(/class="climate-dial__hour"/g)?.length, 48);
  assert.equal(rests.match(/data-now="true"/g)?.length, 1);
  const unknown = plain(await renderToString(() => <ClimateDial label="Living room" value={21} room={21} plan={DAY} />));
  assert.doesNotMatch(unknown, /data-resting/);
  assert.match(unknown, /Just right/);
  const plainDial = plain(await renderToString(() => <ClimateDial label="Living room" hasVeil={false} value={21} />));
  assert.doesNotMatch(plainDial, /climate-dial__day|class="veil/);
  const parts = plain(
    await renderToString(() => (
      <ClimateDial
        label="Living room"
        value={71}
        room={71}
        min={50}
        max={86}
        step={1}
        plan={DAY}
        time={17.5}
        formatDegrees={(value) => `${value}°F`}
        formatHour={(hour) => `${hour % 12 || 12} ${hour % 24 < 12 ? "AM" : "PM"}`}
      >
        <ClimateDial.Dial />
        <ClimateDial.Text />
      </ClimateDial>
    )),
  );
  assert.match(parts, /71°F until 11 PM/);
  assert.match(parts, /data-place="right"[^>]*>6 PM</);
  assert.match(parts, /data-place="bottom"[^>]*>12 AM</);
  assert.match(parts, /aria-valuetext="71°F"/);
  assert.equal(parts.match(/data-dial-place/g)?.length, 2);
  assert.equal(parts.match(/role="status"/g)?.length, 1);
});

test("climate dial SSR: the marks of the day are as long in Fahrenheit as in Celsius", async () => {
  const marks = async (inUnit: (celsius: number) => number): Promise<string[]> => {
    const plan = [
      { at: 7, value: inUnit(22), name: "for the day" },
      { at: 23, value: inUnit(18), name: "for the night" },
    ];
    const html = await renderToString(() => (
      <ClimateDial label="Hall" min={inUnit(10)} max={inUnit(30)} step={1} defaultValue={inUnit(22)} room={inUnit(22)} plan={plan} time={17.5} />
    ));
    return [...html.matchAll(/--long:\s*([\d.]+)/g)].map((match) => match[1]!);
  };
  const celsius = await marks((value) => value);
  assert.equal(celsius.length, 48);
  assert.deepEqual(await marks((value) => value * 1.8 + 32), celsius);
});

test("blind control SSR: the window as it is, two sliders and the words", async () => {
  const html = plain(await renderToString(() => <BlindControl label="Blind" value={0.4} tilt={0.5} view="/a b.jpg" />));
  assert.match(html, /--blind-control-open:\s*0\.4000/);
  assert.match(html, /--blind-control-tilt:\s*0\.5000/);
  assert.match(html, /aria-label="Blind"[^>]*aria-valuetext="40% open"|aria-valuetext="40% open"[^>]*aria-label="Blind"/);
  assert.match(html, /<img[^>]*src="\/a b\.jpg"/);
  assert.match(html, /aria-label="Blind: Slats"/);
  assert.equal(html.match(/class="blind-control__slat"/g)?.length, 15);
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 3);
  const moving = plain(await renderToString(() => <BlindControl label="Blind" value={0.4} asked={1} stops={[]} />));
  assert.match(moving, /Going up/);
  assert.doesNotMatch(moving, /aria-pressed/);
});

test("door lock SSR: the button says how to open it, and that nobody answered", async () => {
  const html = plain(await renderToString(() => <DoorLock label="Front door" />));
  assert.match(html, /data-state="locked"/);
  assert.match(html, /<button[^>]*aria-label="Front door: Hold to unlock"/);
  const lost = plain(await renderToString(() => <DoorLock label="Front door" value={false} isUnanswered onRetry={() => {}} />));
  assert.match(lost, /data-state="unlocked"/);
  assert.match(lost, /The door is still unlocked/);
  assert.match(lost, />Try again</);
});
