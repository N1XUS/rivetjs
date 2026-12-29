// DOM suite of `WateringZones` on happy-dom: sentences, settings, what is called back, late and failed answers. Dragging runs in Chromium
// (cdk `watering.browser.test.tsx`), and on resumed pages in the examples of the docs.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
// Texts change at once.
globalThis.matchMedia = ((media: string) => ({ media, matches: true })) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { runWatering, startWatering } = await import("@rivetjs/cdk/watering");
const { HOME } = await import("../../cdk/tests/home-fixture.ts");
const { WateringZones, WateringZonesRoot } = await import("../src/components/watering-zones/index.ts");
type Zone = import("../src/components/watering-zones/index.ts").WateringZone;
type Settings = import("../src/components/watering-zones/index.ts").WateringSettings;
type Progress = import("../src/components/watering-zones/index.ts").WateringProgress;
type Props = import("../src/components/watering-zones/index.ts").WateringZonesProps;

const flush = () => new Promise((r) => setTimeout(r, 0));
const AT = Date.UTC(2026, 6, 24, 19);
const ZONES: Zone[] = [
  { id: "back", name: "Back lawn", minutes: 12, pressure: 1.9, flow: 5 },
  { id: "beds", name: "Beds", minutes: 6, pressure: 2.7, flow: 5 },
];

function mount(given: Partial<Props> = {}, settings: Settings = { gap: 1, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } }) {
  const [zones, now, progress] = [signal(ZONES), signal(settings), signal<Progress | undefined>(undefined)];
  const skip = signal<Props["skip"]>(undefined);
  const heard: string[] = [];
  const { container } = render(() => (
    <WateringZones
      zones={zones()}
      settings={now()}
      progress={progress()}
      skip={skip()}
      startsAt={AT}
      onZonesChange={(next) => zones.set(next as Zone[])}
      onZonesChangeEnd={(next) => heard.push(next.map(({ minutes, portion }) => `${minutes}${portion ? `/${portion}` : ""}`).join(" "))}
      onSettingsChange={(next) => now.set(next)}
      onSettingsChangeEnd={(next) => heard.push(`${next.season} ${next.gap} ${next.pump?.rest}`)}
      onStart={() => void heard.push("start")}
      onStop={() => void heard.push("stop")}
      onWaterAnyway={() => void heard.push("anyway")}
      {...given}
    />
  ));
  const root = container.querySelector<HTMLElement>("[data-slot=watering-zones]")!;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  /** The sentence, once texts have changed. */
  const says = () => {
    const swap = find(".watering-zones__line").firstElementChild!;
    return (swap.querySelector("[data-current]") ?? swap).textContent!.replaceAll("\u202f", " ").replaceAll("\u00a0", " ");
  };
  const steppers = () => [...root.querySelectorAll<HTMLElement>(".watering-zones__setting")];
  const step = (n: number, slot: "increment" | "decrement") => steppers()[n]!.querySelector<HTMLElement>(`[slot=${slot}]`)!.click();
  return { root, find, says, zones, settings: now, progress, skip, heard, steppers, step };
}
const run = (settings: Settings, minutes: number): Progress =>
  runWatering({ zones: ZONES, settings, progress: startWatering({ zones: ZONES, settings }) }, minutes);

test("watering zones: compound statics", () => assert.equal(WateringZones.Root, WateringZonesRoot));

test("watering zones: the sentence follows what the controller reports", async () => {
  const { says, progress, settings, find } = mount();
  assert.match(says(), /^7:00 PM to 7:\d\d PM/);
  progress.set(run(settings(), 3));
  await flush();
  assert.match(says(), /^Back lawn, 9 min left\. Done at 7:\d\d PM$/);
  assert.equal(find("[role=status]").textContent, "");
  progress.set({ ...run(settings(), 3), state: "rest", since: 3, pressures: [[3, 2.2]] });
  await flush();
  assert.equal(says(), "Pump rests at 2.2 bar, goes on at 3.0 bar");
  assert.equal(find("[role=status]").textContent!.replaceAll("\u00a0", " "), "Pump rests at 2.2 bar, goes on at 3.0 bar");
  progress.set({ ...progress()!, at: 6, pressures: [[6, 3.4]] });
  await flush();
  assert.equal(says(), "Pump is back, goes on in 2 min");
  progress.set({ ...progress()!, state: "failed", at: 18, since: 3, pressures: [[18, 2.4]] });
  await flush();
  assert.equal(says(), "Pump still at 2.4 bar after 15 min, watering stopped");
  assert.ok(find(".watering-zones__line").hasAttribute("data-bad"));
  assert.match(find(".watering-zones__go").textContent!, /Try again/);
});

test("watering zones: the settings of a zone; the smallest part is one minute, the largest is all at once", async () => {
  const { find, root, heard, steppers, step, says, zones } = mount();
  find("[data-watering-row=back]").click();
  await flush();
  assert.equal(steppers().length, 3);
  assert.match(says(), /^Back lawn: 12 min, 60 L$/);
  assert.equal(steppers()[1]!.querySelector("input")!.value, "12 min");
  assert.match(steppers()[1]!.textContent!, /All at once/);
  assert.ok(steppers()[2]!.querySelector("input")!.disabled, "nothing soaks when all comes at once");
  step(1, "decrement");
  await flush();
  assert.equal(heard.at(-1), "12/11 6");
  assert.ok(!steppers()[2]!.querySelector("input")!.disabled);
  assert.match(says(), /in 2 parts$/);
  step(1, "increment");
  await flush();
  assert.equal(heard.at(-1), "12 6");
  zones.set([{ ...ZONES[0]!, minutes: 0 }, ZONES[1]!]);
  await flush();
  assert.equal(says(), "Back lawn is off");
  root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await flush();
  // They keep their content while they fade.
  assert.ok(find(".watering-zones__settings").inert);
});

test("watering zones: the keyboard goes into the settings and back to the name that opened them", async () => {
  const { find, steppers } = mount({ plan: HOME });
  const name = find<HTMLButtonElement>("[data-home-map-part=back]");
  name.focus();
  name.click();
  await flush();
  // The map is out of reach now: whoever stood on it stands in the settings.
  assert.ok(find(".watering-zones__settings").contains(document.activeElement));
  assert.notEqual(document.activeElement!.localName, "input", "no keyboard of a phone comes up");
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await flush();
  // They keep their content while they fade.
  assert.ok(find(".watering-zones__settings").inert);
  assert.equal(document.activeElement, name);
  // A button that stays takes nothing away.
  const gear = find<HTMLButtonElement>(".watering-zones__gear");
  gear.focus();
  gear.click();
  await flush();
  assert.equal(document.activeElement, gear);
});

test("watering zones: season, pause and rest; without a pump there is no rest", async () => {
  const { find, heard, steppers, step } = mount();
  find(".watering-zones__gear").click();
  await flush();
  assert.equal(steppers().length, 3);
  step(0, "increment");
  await flush();
  assert.equal(heard.at(-1), "1.1 1 5");
  assert.equal(find("[data-watering-row=back]").getAttribute("aria-valuetext"), "13 min");
  step(1, "decrement");
  await flush();
  assert.equal(heard.at(-1), "1.1 0 5");
  assert.match(steppers()[1]!.textContent!, /No pause/);
  step(2, "increment");
  await flush();
  assert.equal(heard.at(-1), "1.1 0 6");
  const other = mount({}, { gap: 5, season: 1 });
  other.find(".watering-zones__gear").click();
  await flush();
  assert.equal(other.steppers().length, 2);
  assert.equal(other.find(".watering-zones__pump"), null);
});

test("watering zones: one button for what can be done now", async () => {
  const { find, heard, progress, settings, skip, says, zones } = mount();
  const go = find(".watering-zones__go");
  go.click();
  progress.set(run(settings(), 2));
  await flush();
  go.click();
  progress.set({ ...progress()!, state: "stopped" });
  await flush();
  assert.match(go.textContent!, /Go on/);
  assert.match(says(), /^Stopped after 2 min, /);
  go.click();
  progress.set(undefined);
  skip.set({ text: "Rain" });
  await flush();
  go.click();
  assert.deepEqual(heard, ["start", "stop", "start", "anyway"]);
  skip.set(undefined);
  zones.set(ZONES.map((zone) => ({ ...zone, minutes: 0 })));
  await flush();
  assert.equal(says(), "All zones are off");
  assert.ok((go as HTMLButtonElement).disabled);
});

test("watering zones: pale while the controller has not answered, red when it does not", async () => {
  let fail!: () => void;
  const { find, says } = mount({ onStart: () => new Promise((_, reject) => (fail = () => reject(new Error("no")))) });
  const go = find(".watering-zones__go");
  go.click();
  await flush();
  assert.equal(go.dataset.state, "asked");
  assert.equal(go.getAttribute("aria-busy"), "true");
  fail();
  await flush();
  await flush();
  assert.equal(go.dataset.state, "unanswered");
  assert.equal(says(), "The controller did not answer");
});

test("watering zones: a change after the end is a new evening", async () => {
  const { find, says, progress, settings } = mount();
  progress.set({ ...run(settings(), 60), state: "done" });
  await flush();
  assert.match(says(), /^Done at/);
  progress.set({ ...run(settings(), 4), state: "stopped" });
  await flush();
  assert.match(find(".watering-zones__go").textContent!, /Go on/);
  find("[data-watering-row=beds]").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
  await flush();
  assert.match(says(), /^Beds: 7 min, 35 L$/);
  assert.match(find(".watering-zones__go").textContent!, /Water now/);
});
