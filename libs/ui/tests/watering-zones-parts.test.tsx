// DOM suite of the parts of `WateringZones` on happy-dom: what the app draws itself, what it leaves out, and data that changes later.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
// Texts change at once.
globalThis.matchMedia = ((media: string) => ({ media, matches: true })) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { WateringZones } = await import("../src/components/watering-zones/index.ts");
const { startWatering } = await import("@rivetjs/cdk/watering");
type Zone = import("../src/components/watering-zones/index.ts").WateringZone;
type Settings = import("../src/components/watering-zones/index.ts").WateringSettings;
type Progress = import("../src/components/watering-zones/index.ts").WateringProgress;

const flush = () => new Promise((r) => setTimeout(r, 0));
const AT = Date.UTC(2026, 6, 24, 19);
const ZONES: Zone[] = [
  { id: "back", name: "Back lawn", minutes: 12, pressure: 1.9, flow: 5 },
  { id: "beds", name: "Beds", minutes: 6, pressure: 2.7, flow: 5 },
];
const rowsOf = (container: ParentNode) => [...container.querySelectorAll<HTMLElement>("[data-watering-row]")];

test("watering zones: other minutes keep the rows", async () => {
  const zones = signal(ZONES);
  const { container, unmount } = render(() => <WateringZones zones={zones()} settings={{ gap: 1, season: 1 }} startsAt={AT} />);
  const before = rowsOf(container);
  zones.set([{ ...ZONES[0]!, minutes: 13 }, ZONES[1]!]);
  await flush();
  assert.equal(before[0]!.getAttribute("aria-valuenow"), "13");
  assert.ok(rowsOf(container).every((row, i) => row === before[i]));
  unmount();
});

test("watering zones: the handles of a stronger pump say how far they go", () => {
  const { container, unmount } = render(() => (
    <WateringZones zones={ZONES} settings={{ gap: 1, season: 1, pump: { stopAt: 3, goAt: 5, rest: 5, full: 6 } }} startsAt={AT} />
  ));
  const knob = (name: string) => container.querySelector(`[data-watering-knob=${name}]`)!;
  assert.deepEqual(
    ["goAt", "stopAt"].map((name) => ["min", "max"].map((end) => knob(name).getAttribute(`aria-value${end}`))),
    [
      ["2.2", "5.4"],
      ["1.8", "5"],
    ],
  );
  unmount();
});

test("watering zones: a pump that is found later gets its row", async () => {
  const settings = signal<Settings>({ gap: 1, season: 1 });
  const { container, unmount } = render(() => <WateringZones zones={ZONES} settings={settings()} startsAt={AT} />);
  settings.set({ gap: 1, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } });
  await flush();
  assert.ok(container.querySelector("[data-watering-knobs]"));
  settings.set({ gap: 1, season: 1 });
  await flush();
  assert.equal(container.querySelector("[data-watering-knobs]"), null);
  unmount();
});

test("watering zones: no button that does nothing", async () => {
  const skip = signal<{ text: string } | undefined>(undefined);
  const { container, unmount } = render(() => (
    <>
      <div id="a">
        <WateringZones zones={ZONES} settings={{ gap: 1, season: 1 }} startsAt={AT} />
      </div>
      <div id="b">
        <WateringZones zones={ZONES} settings={{ gap: 1, season: 1 }} startsAt={AT} skip={skip()} onStart={() => {}} />
      </div>
    </>
  ));
  assert.equal(container.querySelector("#a .watering-zones__go"), null);
  assert.ok(container.querySelector("#b .watering-zones__go"));
  skip.set({ text: "Rain" });
  await flush();
  assert.equal(container.querySelector("#b .watering-zones__go"), null);
  unmount();
});

test("watering zones: the button is there when the callback of what it does now is", async () => {
  const progress = signal<Progress | undefined>(undefined);
  const { container, unmount } = render(() => (
    <>
      <div id="start">
        <WateringZones zones={ZONES} settings={{ gap: 1, season: 1 }} startsAt={AT} progress={progress()} onStart={() => {}} />
      </div>
      <div id="stop">
        <WateringZones zones={ZONES} settings={{ gap: 1, season: 1 }} startsAt={AT} progress={progress()} onStop={() => {}} />
      </div>
    </>
  ));
  const shown = () => ["start", "stop"].filter((id) => container.querySelector(`#${id} .watering-zones__go`));
  assert.deepEqual(shown(), ["start"]);
  progress.set(startWatering({ zones: ZONES, settings: { gap: 1, season: 1 } }));
  await flush();
  assert.deepEqual(shown(), ["stop"]);
  unmount();
});

test("watering zones: a zone that comes after another went shows its own water", async () => {
  const [back, beds] = ZONES as [Zone, Zone];
  const zones = signal([back, beds]);
  const { container, unmount } = render(() => <WateringZones zones={zones()} settings={{ gap: 1, season: 1 }} startsAt={AT} />);
  zones.set([beds]);
  await flush();
  zones.set([beds, { ...back, id: "front", name: "Front lawn" }]);
  await flush();
  const ids = [...container.querySelectorAll("[data-watering-pieces]")].map((pieces) => pieces.id);
  assert.equal(ids.length, 2);
  assert.equal(new Set(ids).size, 2);
  unmount();
});

test("watering zones: a zone of the app keeps the slider, its button is beside it", async () => {
  const pressed: string[] = [];
  const changed: number[] = [];
  const zones = signal(ZONES);
  const { container, unmount } = render(() => (
    <WateringZones
      zones={zones()}
      settings={{ gap: 1, season: 1 }}
      startsAt={AT}
      onZonesChange={(next) => {
        changed.push(next[0]!.minutes);
        zones.set([...next]);
      }}
    >
      <WateringZones.Timeline>
        <WateringZones.Zones>
          {(zone) => (
            <WateringZones.Zone
              zone={zone()}
              class="mine"
              actions={
                <button id={`more-${zone().id}`} onClick={() => pressed.push(zone().id)}>
                  More
                </button>
              }
            >
              <WateringZones.ZoneName>{(state) => <em>{state.zone().name}!</em>}</WateringZones.ZoneName>
              <WateringZones.ZoneLane />
              <WateringZones.ZoneValue>
                {(state) => (
                  <>
                    {state.defaultChildren()} <button onClick={() => state.setMinutes(state.minutes() + 5)}>+</button>
                  </>
                )}
              </WateringZones.ZoneValue>
            </WateringZones.Zone>
          )}
        </WateringZones.Zones>
        <WateringZones.Axis />
      </WateringZones.Timeline>
    </WateringZones>
  ));
  const [row] = rowsOf(container);
  assert.equal(row!.getAttribute("role"), "slider");
  assert.equal(row!.getAttribute("aria-label"), "Back lawn, minutes");
  assert.equal(row!.querySelector("em")!.textContent, "Back lawn!");
  assert.ok(row!.classList.contains("mine"));
  const more = container.querySelector<HTMLElement>("#more-back")!;
  assert.equal(more.closest("[role=slider]"), null);
  more.click();
  assert.deepEqual(pressed, ["back"]);
  row!.querySelector("button")!.click();
  await flush();
  assert.deepEqual(changed, [17]);
  assert.equal(rowsOf(container)[0], row);
  assert.equal(row!.querySelector("[data-watering-value]")!.textContent!.trim().startsWith("17"), true);
  unmount();
});

test("watering zones: settings of the app beside ours, opened and closed from anywhere", async () => {
  const { useWateringZones } = await import("../src/components/watering-zones/index.ts");
  let watering!: import("../src/components/watering-zones/index.ts").WateringZonesState;
  const Mine = () => {
    watering = useWateringZones();
    return <output>{watering.openZone()?.name ?? "-"}</output>;
  };
  const { container, unmount } = render(() => (
    <WateringZones zones={ZONES} settings={{ gap: 1, season: 1 }} startsAt={AT}>
      <WateringZones.Stage>
        <WateringZones.Settings>
          {(state) => (
            <>
              {state.defaultChildren()}
              {state.page() === "zone" ? (
                <WateringZones.Setting label="Only at night">
                  <input type="checkbox" />
                </WateringZones.Setting>
              ) : null}
            </>
          )}
        </WateringZones.Settings>
      </WateringZones.Stage>
      <WateringZones.Timeline />
      <Mine />
    </WateringZones>
  ));
  const group = () => container.querySelector<HTMLElement>("[data-slot=watering-zones-setting]");
  assert.equal(group(), null);
  watering.open("beds");
  await flush();
  assert.equal(container.querySelector("output")!.textContent, "Beds");
  assert.equal(container.querySelector(`#${group()!.getAttribute("aria-labelledby")}`)!.textContent, "Only at night");
  assert.equal(container.querySelectorAll(".watering-zones__setting").length, 4);
  assert.equal(container.querySelector(".watering-zones__settings")!.hasAttribute("inert"), false);
  watering.close();
  await flush();
  assert.equal(watering.isOpen(), false);
  assert.equal(container.querySelector(".watering-zones__settings")!.hasAttribute("inert"), true);
  unmount();
});

test("watering zones: handlers and ref of the app, and a zone more", async () => {
  const zones = signal(ZONES);
  let root: Element | undefined;
  const { container, unmount } = render(() => (
    <WateringZones
      ref={(element: Element | null) => {
        if (element) root = element;
      }}
      zones={zones()}
      settings={{ gap: 1, season: 1 }}
      startsAt={AT}
      onKeyDown={(event) => event.preventDefault()}
    />
  ));
  assert.equal(root, container.querySelector(".watering-zones"));
  const [first] = rowsOf(container);
  first!.click();
  await flush();
  const settings = container.querySelector(".watering-zones__settings")!;
  assert.equal(settings.hasAttribute("inert"), false);
  // The app has refused the key.
  first!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await flush();
  assert.equal(settings.hasAttribute("inert"), false);
  zones.set([...ZONES, { id: "front", name: "Front", minutes: 3 }]);
  await flush();
  assert.deepEqual(
    rowsOf(container).map((row) => row.dataset.wateringRow),
    ["back", "beds", "front"],
  );
  unmount();
});

test("watering zones: a part outside says so", async () => {
  const { useWateringZones } = await import("../src/components/watering-zones/index.ts");
  assert.throws(() => render(() => <WateringZones.Timeline />), /WateringZones\.Timeline outside WateringZones/);
  assert.throws(() => render(() => <>{useWateringZones().sentence()}</>), /useWateringZones outside WateringZones/);
});
