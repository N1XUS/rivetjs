// The parts of the ui smart home components with content of an app inside, in Chromium: what an app draws stays, follows the state and
// never costs the behaviour. The behaviour alone: `<name>.browser.test.tsx`.
import type { HomePlanShape, HomePlanStates } from "@rivetjs/cdk/home-plan";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CameraTile, useCameraTile } from "../../ui/src/components/camera-tile/index.ts";
import { ListBox } from "../../ui/src/components/list-box/index.ts";
import { RuleSentence } from "../../ui/src/components/rule-sentence/index.ts";
import { Select } from "../../ui/src/components/select/index.ts";
import { BlindControl, useBlindControl } from "../../ui/src/components/blind-control/index.ts";
import { ClimateDial } from "../../ui/src/components/climate-dial/index.ts";
import { RadialDial, useRadialDial } from "../../ui/src/components/radial-dial/index.ts";
import { EnergyFlow, useEnergyFlow, type EnergyMoment } from "../../ui/src/components/energy-flow/index.ts";
import { HomePlan, useHomePlan } from "../../ui/src/components/home-plan/index.ts";
import { RoverMap, useRoverMap, type RoverRobot } from "../../ui/src/components/rover-map/index.ts";
import { HOME } from "./home-fixture.ts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 4000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await sleep(5);
  }
};
const q = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const show = async (page: () => unknown) => {
  render(() => <div style={{ width: "360px" }}>{page() as never}</div>);
  await flush();
};
const key = (target: Element, name: string) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await flush();
  document.body.replaceChildren();
});

describe("HomePlan", () => {
  const GROUND: HomePlanShape = {
    rooms: [
      { id: "living", name: "Living room", box: [0, 0, 100, 100] },
      { id: "kitchen", name: "Kitchen", box: [100, 0, 200, 100] },
    ],
    walls: [
      [0, 0, 200, 0],
      [0, 100, 200, 100],
      [0, 0, 0, 100],
      [200, 0, 200, 100],
      [100, 0, 100, 100],
    ],
    lamps: [
      { id: "ceiling", name: "Ceiling", at: [50, 50], reach: 90 },
      { id: "pendant", name: "Pendant", at: [150, 50], reach: 90 },
    ],
  };
  const ATTIC: HomePlanShape = { rooms: [{ id: "studio", name: "Studio", box: [0, 0, 120, 100] }], walls: [[0, 0, 120, 0]] };
  /** No stylesheet here: the canvas needs a size. */
  const frame = { position: "relative", height: "300px" } as const;

  it("draws an own tag and an own device, which follow states, plan and room", async () => {
    const plan = signal(GROUND);
    const states = signal<HomePlanStates>({ ceiling: { value: 0 } });
    const pressed: string[] = [];
    await show(() => (
      <HomePlan plan={plan()} states={states()} defaultView="flat" style={frame} roomText={(room) => `${room.id}!`} onDevicePress={(id) => pressed.push(id)}>
        <HomePlan.Rooms>
          {(room) => (
            <>
              <HomePlan.Room room={room()} />
              <HomePlan.RoomTag room={room()}>
                {(tag) => (
                  <>
                    {tag.defaultChildren()}
                    <b>{tag.devices().filter((device) => states()[device.id]?.value).length}</b>
                  </>
                )}
              </HomePlan.RoomTag>
            </>
          )}
        </HomePlan.Rooms>
        <HomePlan.Devices>
          {(device) => <HomePlan.Device device={device()}>{(state) => <i>{`${state.device()?.name} ${state.level()} ${state.text()}`}</i>}</HomePlan.Device>}
        </HomePlan.Devices>
        <HomePlan.BackButton>Out</HomePlan.BackButton>
      </HomePlan>
    ));
    expect(all("[data-home-plan-tag]").map((tag) => tag.textContent)).toEqual(["Living roomliving!0", "Kitchenkitchen!0"]);
    const badge = q("[data-home-plan-tag=living] b");
    states.set({ ceiling: { value: 0.8 } });
    await flush();
    expect(q("[data-home-plan-tag=living] b")).toBe(badge);
    expect(badge.textContent).toBe("1");
    q("[data-home-plan-room=living]").click();
    await flush();
    expect(all("[data-home-plan-device]").map((device) => device.textContent)).toEqual(["Ceiling 0.8 80%"]);
    q("[data-home-plan-device] i").click();
    expect(pressed).toEqual(["ceiling"]);
    expect(q("[data-home-plan-back]").textContent).toBe("Out");
    plan.set(ATTIC);
    await flush();
    expect(all("[data-home-plan-tag]").map((tag) => tag.textContent)).toEqual(["Studiostudio!0"]);
    expect(all("[data-home-plan-device], [data-home-plan-back]")).toEqual([]);
  });

  it("a changed plan reaches the running picture: its turn, its view and its canvas stay", async () => {
    const plan = signal(GROUND);
    const Turned = () => {
      const home = useHomePlan();
      return (
        <button id="turn" onClick={() => home.turnBy(-90)}>
          {home.plan().rooms.length} rooms, {home.view()}
        </button>
      );
    };
    await show(() => (
      <HomePlan plan={plan()} style={frame}>
        <HomePlan.Rooms />
        <Turned />
      </HomePlan>
    ));
    const root = q("[data-slot=home-plan]");
    await until(() => root.dataset.view === "3d");
    const canvas = q<HTMLCanvasElement>("canvas");
    const still = async () => {
      for (let last = "", same = 0; same < 4;) {
        await sleep(40);
        const now = canvas.toDataURL();
        same = now === last ? same + 1 : 0;
        last = now;
      }
      return canvas.toDataURL();
    };
    const first = await still();
    q("#turn").click();
    const turned = await still();
    expect(turned).not.toBe(first);
    plan.set({ ...GROUND, lamps: [] });
    await flush();
    expect(root.dataset.view).toBe("3d");
    expect(q("canvas")).toBe(canvas);
    expect(await still()).not.toBe(turned);
    plan.set(GROUND);
    await flush();
    expect(await still()).toBe(turned);
    expect(q("#turn").textContent).toBe("2 rooms, 3d");
  });

  it("holds a marker at its place, and leaves a layer of the app its keys", async () => {
    const at = signal<readonly [number, number]>([50, 50]);
    const room = signal<string | null>(null);
    await show(() => (
      <HomePlan plan={GROUND} room={room} style={frame}>
        <HomePlan.Rooms />
        <HomePlan.Marker at={at()}>{(marker) => <button id="robot">{marker.isShown() ? "Robot" : "Gone"}</button>}</HomePlan.Marker>
        <HomePlan.Overlay>
          <div id="own" tabIndex={0}>
            Own
          </div>
        </HomePlan.Overlay>
      </HomePlan>
    ));
    const root = q("[data-slot=home-plan]");
    await until(() => root.dataset.view === "3d");
    const marker = q("[data-home-plan-marker]");
    const left = () => Number(/translate\(([-\d.]+)px/.exec(marker.style.transform)![1]);
    await sleep(900);
    const before = left();
    at.set([150, 50]);
    await flush();
    await until(() => left() > before + 40);
    expect(key(q("#own"), "ArrowLeft")).toBe(false);
    expect(key(q("#robot"), "ArrowLeft")).toBe(true);
    room.set("living");
    await flush();
    expect(q("#robot").textContent).toBe("Gone");
    await until(() => marker.style.visibility === "hidden");
  });

  it("leaves room at the top only for a bar, and keeps the focus without a back button", async () => {
    const hasBar = signal(true);
    await show(() => (
      <HomePlan plan={GROUND} defaultView="flat" style={frame}>
        <HomePlan.Rooms />
        {hasBar() ? (
          <HomePlan.Controls>
            <HomePlan.ViewSwitch />
          </HomePlan.Controls>
        ) : null}
      </HomePlan>
    ));
    const top = () => Number(/,\s*([-\d.]+)px\)/.exec(q("[data-home-plan-tag]").style.transform)![1]);
    await until(() => q("[data-slot=home-plan]").dataset.live !== undefined);
    const below = top();
    hasBar.set(false);
    await flush();
    await until(() => Math.abs(below - top() - 28) < 1);
    expect(all("[role=radio]")).toEqual([]);
    const room = q("[data-home-plan-room=kitchen]");
    room.focus();
    room.click();
    await flush();
    await sleep(0);
    expect(document.activeElement).toBe(q("[data-slot=home-plan]"));
    key(document.activeElement!, "Escape");
    await flush();
    await sleep(0);
    expect(document.activeElement).toBe(room);
  });

  it("asks the handler of the app first, hands over every element, and says who is missing", async () => {
    const seen: unknown[] = [];
    const rooms: (string | null)[] = [];
    await show(() => (
      <HomePlan
        ref={(element) => seen.push(element.tagName)}
        plan={GROUND}
        defaultView="flat"
        style={frame}
        onKeyDown={(event) => {
          if (event.key === "Escape") event.preventDefault();
        }}
        onRoomChange={(id) => rooms.push(id)}
      >
        <HomePlan.Room room="living" ref={(element) => seen.push(element.tagName)} onClick={(event) => event.preventDefault()} />
        <HomePlan.Room room="kitchen" />
      </HomePlan>
    ));
    expect(seen.sort()).toEqual(["BUTTON", "DIV"]);
    q("[data-home-plan-room=living]").click();
    expect(rooms).toEqual([]);
    q("[data-home-plan-room=kitchen]").click();
    expect(rooms).toEqual(["kitchen"]);
    key(q("[data-slot=home-plan]"), "Escape");
    expect(rooms).toEqual(["kitchen"]);
    expect(() => render(() => <HomePlan.RoomTag room="living" />)).toThrow("HomePlan.RoomTag outside HomePlan");
    expect(() => render(() => useHomePlan().view())).toThrow("useHomePlan outside HomePlan");
  });
});

describe("HomePlan, switched off", () => {
  it("a turn or back button that is off stays off, and Escape is no way round it", async () => {
    const PLAN: HomePlanShape = { rooms: [{ id: "one", name: "One", box: [0, 0, 100, 100] }], walls: [[0, 0, 100, 0]] };
    const room = signal<string | null>("one");
    await show(() => (
      <HomePlan plan={PLAN} room={room} style={{ position: "relative", height: "300px" }}>
        <HomePlan.TurnButton by={90} disabled />
        <HomePlan.BackButton disabled />
      </HomePlan>
    ));
    const root = q("[data-slot=home-plan]");
    await until(() => root.dataset.view === "3d");
    expect(all("button").map((button) => (button as HTMLButtonElement).disabled)).toEqual([true, true]);
    key(root, "Escape");
    await flush();
    expect(room()).toBe("one");
  });
});

describe("CameraTile", () => {
  const HOUR = 3_600_000;
  const NOW = Date.UTC(2026, 11, 24, 13, 10);
  const EVENTS = [{ at: NOW - 6 * HOUR, text: "The post" }];
  const place = (target: Element, type: string, x: number) => {
    const box = target.getBoundingClientRect();
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        isPrimary: true,
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        clientX: box.left + x,
        clientY: box.top + 10,
      }),
    );
  };

  it("a player with a slider of its own keeps it: ours is the one that looks back", async () => {
    await show(() => <CameraTile name="Yard" now={NOW} events={EVENTS} picture={() => <input id="volume" type="range" min={0} max={10} value={3} />} />);
    const ours = q<HTMLInputElement>("[data-camera-input]");
    ours.focus();
    key(ours, "PageDown");
    await until(() => ours.getAttribute("aria-valuetext")!.includes("The post"));
    expect(q<HTMLInputElement>("#volume").value).toBe("3");
    expect(q("#volume").hasAttribute("aria-valuetext")).toBe(false);
  });

  it("back to live and at once to the event before: it counts from now, not from where the needle still is", async () => {
    await show(() => <CameraTile name="Yard" now={NOW} events={EVENTS} />);
    const slider = q<HTMLInputElement>("[data-camera-input]");
    const track = q("[data-camera-track]");
    place(track, "pointerdown", 8);
    place(track, "pointerup", 8);
    // The needle itself has arrived there, not only the value.
    const needle = q("[data-camera-needle]");
    await until(() => needle.getBoundingClientRect().left - track.getBoundingClientRect().left < 20);
    slider.focus();
    key(slider, "Escape");
    key(slider, "PageDown");
    await until(() => slider.getAttribute("aria-valuetext")!.includes("The post"));
  });

  it("draws own pieces over the picture: they follow the moment, keep their press and go under the lid", async () => {
    const cover = signal({ value: false });
    const pressed: string[] = [];
    const Moment = () => {
      const camera = useCameraTile();
      return <output id="moment">{camera.isLive() ? "now" : `${camera.text()} ${camera.event()?.text ?? ""}`}</output>;
    };
    await show(() => (
      <CameraTile name="Yard" now={NOW} src="data:," events={EVENTS} cover={cover()}>
        <CameraTile.View>
          <CameraTile.Picture />
          <CameraTile.Overlay>
            {(camera) => (
              <>
                {camera.defaultChildren()}
                <button id="zoom" onClick={() => pressed.push("zoom")}>
                  Zoom
                </button>
              </>
            )}
          </CameraTile.Overlay>
          <CameraTile.Lid />
        </CameraTile.View>
        <CameraTile.Track>
          <CameraTile.Thumbnail>{(camera) => <b>{camera.isSeeking() ? "seeking" : "rests"}</b>}</CameraTile.Thumbnail>
        </CameraTile.Track>
        <Moment />
      </CameraTile>
    ));
    q("#zoom").click();
    expect(pressed).toEqual(["zoom"]);
    const track = q("[data-camera-track]");
    place(track, "pointerdown", 300);
    place(track, "pointermove", 280);
    place(track, "pointermove", 240);
    await flush();
    expect(q("[data-camera-thumbnail]").textContent).toBe("seeking");
    place(track, "pointerup", 240);
    await until(() => q("#moment").textContent !== "now");
    q("[data-camera-input]").focus();
    key(q("[data-camera-input]"), "Escape");
    key(q("[data-camera-input]"), "PageDown");
    await until(() => q("#moment").textContent!.endsWith("The post"));
    expect(q("[data-camera-caption-text]").textContent).toBe("The post");
    expect(q("[data-camera-thumbnail]").textContent).toBe("rests");
    cover.set({ value: true });
    await until(() => q("#zoom").closest<HTMLElement>("[data-camera-cover-hides]")!.style.visibility === "hidden");
    expect(q("#moment").textContent).toBe("now");
  });

  it("an own row: ours beside another button, an own icon, a photo, and a cover asked from the hook", async () => {
    const asked: boolean[] = [];
    const at = signal<number | null>(null);
    await show(() => (
      <CameraTile
        name="Yard"
        now={NOW}
        src="data:,"
        events={EVENTS}
        cover={{ value: false }}
        onCoverChange={(next) => asked.push(next)}
        onSeekEnd={(next) => at.set(next)}
      >
        {(camera) => (
          <>
            <CameraTile.View />
            <CameraTile.Track />
            <CameraTile.Actions>
              <CameraTile.CoverButton onClick={(event) => event.shiftKey && event.preventDefault()}>
                {(button) => <i>{button.label()}!</i>}
              </CameraTile.CoverButton>
              <button id="post" onClick={() => camera.seek(EVENTS[0]!.at)}>
                The post
              </button>
              <button id="cover" onClick={() => camera.setCovered(true)}>
                {camera.at() === null ? "Live" : "Earlier"}
              </button>
            </CameraTile.Actions>
          </>
        )}
      </CameraTile>
    ));
    expect(q("[data-camera-cover]").textContent).toBe("Cover!");
    expect(q("[data-camera-talk]")).toBe(null);
    q("[data-camera-cover]").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey: true }));
    expect(asked).toEqual([]);
    q("#cover").click();
    expect(asked).toEqual([true]);
    q("#post").focus();
    q("#post").click();
    await until(() => at() === EVENTS[0]!.at);
    await flush();
    expect(q("#cover").textContent).toBe("Earlier");
    expect(document.activeElement).toBe(q("#post"));
  });

  it("without a track it is only live, and parts outside say who is missing", async () => {
    await show(() => (
      <CameraTile name="Yard" now={NOW} src="data:," events={EVENTS} isUnanswered>
        <CameraTile.View>
          <CameraTile.Picture />
          <CameraTile.Overlay>
            <CameraTile.Tag>{(camera) => <b>{camera.text()}</b>}</CameraTile.Tag>
            <CameraTile.RetryButton>Again</CameraTile.RetryButton>
          </CameraTile.Overlay>
        </CameraTile.View>
      </CameraTile>
    ));
    const view = q("[data-camera-view]");
    place(view, "pointerdown", 200);
    place(view, "pointermove", 120);
    place(view, "pointerup", 120);
    expect(q("[data-camera-tile]").hasAttribute("data-away")).toBe(false);
    expect(view.textContent).toBe("No answerAgain");
    expect(() => render(() => <CameraTile.Lid />)).toThrow("CameraTile.Lid outside CameraTile");
  });

  it("a closed cover hides the picture and shows its words, also when something else of the parts changes", async () => {
    const isCovered = signal(false);
    const look = signal("one");
    await show(() => (
      <CameraTile name="Hall" now={NOW} cover={{ value: isCovered() }} coveredAt={NOW} onCoverChange={(next) => isCovered.set(next)}>
        <CameraTile.View>
          <CameraTile.Picture class={look()}>
            <b>picture</b>
          </CameraTile.Picture>
          <CameraTile.Overlay class={look()} />
          <CameraTile.Lid class={look()} />
        </CameraTile.View>
        <CameraTile.Actions />
      </CameraTile>
    ));
    const seen = (name: string) => getComputedStyle(q(name)).visibility;
    q("[data-camera-cover]").click();
    await until(() => seen("[data-camera-picture]") === "hidden");
    await flush();
    expect(seen("[data-camera-lid]")).toBe("visible");
    look.set("two");
    await flush();
    expect(q("[data-camera-picture]").classList.contains("two")).toBe(true);
    expect([seen("[data-camera-picture]"), seen("[data-camera-cover-hides]"), seen("[data-camera-lid]")]).toEqual(["hidden", "hidden", "visible"]);
    q("[data-camera-cover]").click();
    await until(() => seen("[data-camera-lid]") === "hidden");
    look.set("three");
    await flush();
    expect([seen("[data-camera-picture]"), seen("[data-camera-cover-hides]"), seen("[data-camera-lid]")]).toEqual(["visible", "visible", "hidden"]);
  });
});

describe("RuleSentence", () => {
  const PARTS = ["Set ", { slot: "what" }, " to ", { slot: "level" }] as const;
  const WHAT = [
    { value: "hall", text: "the hall lamp" },
    { value: "all", text: "all lamps" },
  ];

  it("an own control stays the same element while its value changes the sentence", async () => {
    const level = signal(40);
    await show(() => (
      <RuleSentence
        parts={PARTS}
        slots={[
          { id: "what", label: "Lamps", value: "hall", options: WHAT },
          { id: "level", label: "Brightness", value: String(level()), text: `${level()} %`, control: () => <input id="level" value={level()} /> },
        ]}
      />
    ));
    q("[data-rule-slot=level]").click();
    await flush();
    const input = q("#level");
    input.focus();
    level.set(45);
    await flush();
    expect(q("[data-rule-slot=level]").textContent).toBe("45 %");
    expect(q("#level")).toBe(input);
    expect(document.activeElement).toBe(input);
  });

  it.each(["mouse", "touch"])("a Select in a slot, by %s: its list lies elsewhere on the page and still belongs to the slot", async (pointerType) => {
    const value = signal("hall");
    await show(() => (
      <RuleSentence
        parts={PARTS}
        slots={[
          {
            id: "what",
            label: "Lamps",
            value: value(),
            text: value(),
            control: () => (
              <Select id="select" aria-label="Lamps" selectedKey={value()} onSelectionChange={(key) => value.set(String(key))}>
                <Select.Trigger>
                  <Select.Value />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="hall">Hall</ListBox.Item>
                    <ListBox.Item id="all">All</ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
            ),
          },
          { id: "level", label: "Brightness", value: "40", options: [{ value: "40", text: "40 %" }] },
        ]}
      />
    ));
    q("[data-rule-slot=what]").click();
    await flush();
    const press = (target: Element) => {
      const { left, top, width, height } = target.getBoundingClientRect();
      const at = { bubbles: true, cancelable: true, composed: true, clientX: left + width / 2, clientY: top + height / 2, button: 0, detail: 1 };
      target.dispatchEvent(new PointerEvent("pointerdown", { ...at, pointerId: 1, pointerType, isPrimary: true, buttons: 1 }));
      target.dispatchEvent(new MouseEvent("mousedown", at));
      target.dispatchEvent(new PointerEvent("pointerup", { ...at, pointerId: 1, pointerType, isPrimary: true }));
      target.dispatchEvent(new MouseEvent("mouseup", at));
      target.dispatchEvent(new MouseEvent("click", at));
    };
    press(q("[data-rule-options] button"));
    await until(() => document.querySelector("[role=listbox] [role=option]"));
    const option = all("[role=option]").find((one) => one.textContent!.includes("All"))!;
    expect(q("[data-rule-sentence]").contains(option)).toBe(false);
    press(option);
    await until(() => value() === "all");
    await flush();
    expect(q("[data-rule-slot=what]").getAttribute("aria-expanded")).toBe("true");
    expect(document.querySelector("[data-rule-options] button")).not.toBe(null);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await flush();
    expect(q("[data-rule-slot=what]").getAttribute("aria-expanded")).toBe("false");
  });

  it("a rule without a name can be switched off too", async () => {
    const seen: boolean[] = [];
    await show(() => (
      <RuleSentence parts={PARTS} slots={[{ id: "what", label: "Lamps", value: "hall", options: WHAT }]} onEnabledChange={(next) => seen.push(next)} />
    ));
    q<HTMLInputElement>("[role=switch]").click();
    expect(seen).toEqual([false]);
    expect(q("[role=switch]").getAttribute("aria-label")).toBe("Enabled");
  });

  it("an option of the app: typing finds its text, a press chooses it, what flies has no ids and only its words", async () => {
    const value = signal("hall");
    let ids = -1;
    const watch = new MutationObserver(() => (ids = Math.max(ids, document.querySelectorAll("[data-rule-layer] [id]").length)));
    await show(() => (
      <RuleSentence
        parts={PARTS}
        slots={[
          { id: "what", label: "Lamps", value: value(), options: WHAT },
          { id: "level", label: "Brightness", value: "40", options: [{ value: "40", text: "40 %" }] },
        ]}
        onChange={(_slot, next) => value.set(next!)}
      >
        <RuleSentence.Sentence>
          <RuleSentence.Options>
            {(option) => (
              <RuleSentence.Option option={option()} id={`option-${option().value}`}>
                {(state) => (
                  <>
                    <b id={`mark-${option().value}`}>{state.isSelected() ? "now" : "or"}</b>
                    {state.defaultChildren()}
                  </>
                )}
              </RuleSentence.Option>
            )}
          </RuleSentence.Options>
        </RuleSentence.Sentence>
      </RuleSentence>
    ));
    watch.observe(q("[data-rule-layer]"), { childList: true, subtree: true });
    q("[data-rule-slot=what]").click();
    await until(() => document.activeElement?.id === "option-hall");
    expect(document.activeElement!.getAttribute("aria-label")).toBe("the hall lamp");
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true }));
    expect(document.activeElement!.id).toBe("option-all");
    q("#option-all").click();
    await flush();
    await flush();
    watch.disconnect();
    expect(value()).toBe("all");
    expect(q("[data-rule-slot=what]").textContent).toBe("all lamps");
    expect(ids).toBe(0);
  });

  it("an option that cannot be taken now stays in the list", async () => {
    const chosen: (string | null)[] = [];
    await show(() => (
      <RuleSentence parts={PARTS} slots={[{ id: "what", label: "Lamps", value: "hall", options: WHAT }]} onChange={(_slot, next) => chosen.push(next)}>
        <RuleSentence.Sentence>
          <RuleSentence.Options>
            {(option) => <RuleSentence.Option option={option()} aria-disabled={option().value === "all" ? "true" : undefined} />}
          </RuleSentence.Options>
        </RuleSentence.Sentence>
      </RuleSentence>
    ));
    q("[data-rule-slot=what]").click();
    await until(() => all("[role=option]").length === 2);
    all("[role=option]")[1]!.click();
    await flush();
    expect(chosen).toEqual([]);
    expect(all("[role=option]")).toHaveLength(2);
  });

  it("the app's handler comes first and may refuse a press", async () => {
    const tried: string[] = [];
    await show(() => (
      <RuleSentence parts={PARTS} slots={[{ id: "what", label: "Lamps", value: "hall", options: WHAT }]} onTry={() => (tried.push("asked"), [])}>
        <RuleSentence.Sentence />
        <RuleSentence.TryButton onClick={(event) => event.preventDefault()} />
        <RuleSentence.Status class="mine">{(rule) => `Now: ${rule.textOf("what")}`}</RuleSentence.Status>
      </RuleSentence>
    ));
    q("[data-rule-try]").click();
    await flush();
    expect(tried).toEqual([]);
    expect(q(".mine").textContent).toBe("Now: the hall lamp");
    expect(all("[role=status]").length).toBe(1);
  });
});

describe("RoverMap", () => {
  const VACUUM: RoverRobot = { id: "v", name: "Vacuum", state: "idle", dock: [168, 218], order: [] };
  const MOWER: RoverRobot = { id: "m", name: "Mower", place: "garden", state: "idle", dock: [-34, 320], order: ["front"] };
  const board = () => {
    const robots = signal<readonly RoverRobot[]>([VACUUM, MOWER]);
    const heard: string[] = [];
    const change = (id: string, to: Partial<RoverRobot>) => robots.set(robots().map((one) => (one.id === id ? { ...one, ...to } : one)));
    return { robots, heard, change };
  };
  /** The canvas and its buttons need places: no stylesheet here. */
  const ground = { position: "relative" } as const;
  const spot = { position: "absolute", width: "40px", height: "20px", transform: "translate(-50%, -50%)" } as const;

  it("own tab, own room and own button follow the robot, and keep what they are", async () => {
    const { robots, heard, change } = board();
    await show(() => (
      <RoverMap plan={HOME} robots={robots()} onOrderChange={(id, order) => change(id, { order })} onStart={(id) => heard.push(id)}>
        <RoverMap.Actions>
          <RoverMap.StartButton>{(start) => <b>{`${start.text()} ${start.isRunning()}`}</b>}</RoverMap.StartButton>
        </RoverMap.Actions>
        <RoverMap.Robots>
          {(robot) => <RoverMap.Robot robot={robot()}>{(tab) => <i>{`${tab.robot().name} ${tab.robot().left ?? "-"} ${tab.isShown()}`}</i>}</RoverMap.Robot>}
        </RoverMap.Robots>
        <RoverMap.Map>
          <RoverMap.Rooms>
            {(part) => (
              <RoverMap.Room part={part()}>
                {(room) => (
                  <>
                    {room.defaultChildren()}
                    <em>{room.number() ?? "no"}</em>
                  </>
                )}
              </RoverMap.Room>
            )}
          </RoverMap.Rooms>
        </RoverMap.Map>
      </RoverMap>
    ));
    const tabs = () => all(".rover-map__robots i").map((one) => one.textContent);
    expect(tabs()).toEqual(["Vacuum - true", "Mower - false"]);
    const start = q<HTMLButtonElement>("[data-slot=rover-map-start]");
    expect([start.disabled, start.textContent]).toEqual([true, "Start false"]);
    const [hall, mark] = [q("[data-home-map-part=hall]"), q("[data-home-map-part=hall] em")];
    mark.click();
    await flush();
    expect([hall.getAttribute("aria-label"), mark.textContent, mark.isConnected]).toEqual(["Hall, number 1", "1", true]);
    start.querySelector("b")!.click();
    expect(heard).toEqual(["v"]);
    change("v", { state: "run", left: 7 });
    await flush();
    expect([tabs()[0], start.textContent]).toEqual(["Vacuum 7 true", "Pause true"]);
    // Our own region still says what goes wrong, without a line.
    change("v", { state: "caught", problem: "Stuck" });
    await flush();
    expect(q("[role=status]").textContent).toBe("Stuck");
  });

  it("actions and state reach a component of the app and a button outside of our row", async () => {
    const { robots, heard, change } = board();
    const Bar = () => {
      const map = useRoverMap();
      return (
        <p>
          <button id="all" onClick={() => HOME.rooms.forEach(({ id }) => map.choose(id))} />
          <button id="go" onClick={() => map.start()} />
          <button id="stop" onClick={() => map.pause()} />
          <button id="home" onClick={() => map.dock()} />
          <button id="mower" onClick={() => map.look("m")} />
          <output>{`${map.sentence()} | ${map.asked()} ${map.isUnanswered()}`}</output>
        </p>
      );
    };
    let refuse!: () => void;
    await show(() => (
      <RoverMap
        plan={HOME}
        robots={robots()}
        onOrderChange={(id, order) => change(id, { order })}
        onStart={(id) => (heard.push(`start ${id}`), new Promise((_, no) => (refuse = () => no(new Error("no")))))}
        onPause={(id) => heard.push(`pause ${id}`)}
        onDock={(id) => heard.push(`dock ${id}`)}
      >
        <Bar />
      </RoverMap>
    ));
    const said = () => q("output").textContent;
    // Nothing can be started, paused or sent home yet.
    for (const id of ["go", "stop", "home"]) q(`#${id}`).click();
    expect(heard).toEqual([]);
    q("#all").click();
    await flush();
    expect([robots()[0]!.order.length, said()]).toEqual([5, "5 rooms | undefined false"]);
    q("#go").click();
    await flush();
    expect(said()).toBe("5 rooms | start false");
    refuse();
    await until(() => said() === "The robot did not answer | undefined true");
    change("v", { state: "run", part: "hall" });
    q("#stop").click();
    q("#home").click();
    expect(heard).toEqual(["start v", "pause v", "dock v"]);
    q("#mower").click();
    await flush();
    expect(said()).toBe("1 lawn | undefined false");
  });

  it("the ground takes what its button takes: a room that is off, refused by the app or not there is not chosen", async () => {
    const { robots, change } = board();
    await show(() => (
      <RoverMap plan={HOME} robots={robots()} onOrderChange={(id, order) => change(id, { order })}>
        <RoverMap.Map style={ground}>
          <canvas data-home-map-canvas="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
          <RoverMap.Room part="kitchen" disabled style={spot} />
          <RoverMap.Room part="bath" style={spot} onClick={(event: Event) => event.preventDefault()} />
          <RoverMap.Room part="living" style={spot} />
        </RoverMap.Map>
      </RoverMap>
    ));
    const stage = q("[data-slot=rover-map-map]");
    await until(() => stage.dataset.live !== undefined);
    /** Beside the name, still in its room. */
    const press = async (id: string) => {
      const box = q(`[data-home-map-part=${id}]`).getBoundingClientRect();
      const [x, y] = [box.left + box.width / 2 + 24, box.top + box.height / 2 + 2];
      stage.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x, clientY: y }));
      await flush();
    };
    for (const id of ["kitchen", "bath", "living"]) await press(id);
    expect(robots()[0]!.order).toEqual(["living"]);
  });

  it("a marker stands at its place, goes with the camera and is hidden outside of the picture", async () => {
    const { robots } = board();
    const at = signal<[number, number]>([282, 71]);
    await show(() => (
      <RoverMap plan={HOME} robots={robots()} robot={shown()}>
        <RoverMap.Map style={ground}>
          <canvas data-home-map-canvas="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
          <RoverMap.Room part="kitchen" style={spot} />
          <RoverMap.Marker at={at()} style={spot} class="mine">
            {(marker) => String(marker.isShown())}
          </RoverMap.Marker>
        </RoverMap.Map>
      </RoverMap>
    ));
    const stage = q("[data-slot=rover-map-map]");
    await until(() => stage.dataset.live !== undefined);
    const marker = q(".mine");
    const place = (element: Element) => {
      const box = element.getBoundingClientRect();
      return [box.left + box.width / 2, box.top + box.height / 2].map(Math.round);
    };
    expect(place(marker)).toEqual(place(q("[data-home-map-part=kitchen]")));
    const [before] = [place(marker)];
    shown.set("m");
    await sleep(120);
    // On its way with the picture, not there at once.
    expect(marker.style.translate).not.toBe("");
    await until(() => marker.style.translate === "");
    expect(place(marker)).not.toEqual(before);
    shown.set("v");
    at.set([282, 330]);
    await until(() => marker.style.translate === "" && marker.textContent === "false");
    expect(marker.hasAttribute("data-away")).toBe(true);
  });
  const shown = signal("v");

  it("takes ref, style, attributes and handlers of the app; a part outside says its name", async () => {
    const { robots } = board();
    const seen: HTMLElement[] = [];
    await show(() => (
      <RoverMap ref={(element: HTMLElement) => void seen.push(element)} plan={HOME} robots={robots()} colors={{ accent: "red" }} style={{ gap: "3px" }}>
        <RoverMap.Actions ref={(element: HTMLElement) => void seen.push(element)} id="row">
          <RoverMap.StartButton disabled={false} />
        </RoverMap.Actions>
      </RoverMap>
    ));
    expect(seen.map((element) => element.dataset.slot).sort()).toEqual(["rover-map", "rover-map-actions"]);
    const root = q("[data-slot=rover-map]");
    expect([root.style.gap, root.style.getPropertyValue("--home-plan-accent")]).toEqual(["3px", "red"]);
    // Nothing is chosen: `disabled={false}` does not switch it on.
    expect(q<HTMLButtonElement>("#row button").disabled).toBe(true);
    expect(() => render(() => <RoverMap.Line />)).toThrow("RoverMap.Line outside RoverMap");
  });
});

describe("EnergyFlow", () => {
  const HOUR = 3_600_000;
  const day = (more: (hour: number) => Partial<EnergyMoment> = () => ({})): EnergyMoment[] =>
    Array.from({ length: 25 }, (_, hour) => ({ at: hour * HOUR, home: 1, sun: Math.max(0, 3 - Math.abs(hour - 12) / 2), ...more(hour) }));
  const NOW = 12 * HOUR;

  it("a car and a battery that come later stand at their places, with streams, numbers and charge", async () => {
    const moments = signal(day());
    await show(() => <EnergyFlow moments={moments()} now={NOW} />);
    const names = () => all("[data-energy-place]").map((one) => one.dataset.energyPlace);
    expect(names()).toEqual(["sun", "grid", "home"]);
    const home = q("[data-energy-place=home]");
    moments.set(day(() => ({ car: 2, battery: 0.5 })));
    await until(() => q("[data-energy-place=car] [data-energy-value]")?.textContent === "2.0 kW");
    expect(names()).toEqual(["sun", "battery", "grid", "home", "car"]);
    expect(q("[data-energy-place=home]")).toBe(home);
    const picture = q("[data-slot=energy-flow-picture]");
    expect(picture.style.aspectRatio).toBe("326 / 312");
    expect(picture.querySelector("svg")!.getAttribute("viewBox")).toBe("0 0 326 312");
    expect(q("[data-energy-stream=homeCar] path").style.visibility).toBe("visible");
    expect(q("[data-energy-store]")).toBe(null);
    moments.set(day(() => ({ car: 2, battery: 0.5, store: 0.8 })));
    await until(() => q("[data-energy-store]")?.textContent === "80%");
    expect(q("[data-energy-place=battery] [data-energy-name]").textContent).toBe("Battery 80%");
    moments.set(day());
    await until(() => names().length === 3);
    expect(picture.style.aspectRatio).toBe("326 / 272");
  });

  it("own pieces follow the time, ours beside them too, and nothing writes over yours", async () => {
    const heard: string[] = [];
    await show(() => (
      <EnergyFlow moments={day()} now={NOW} at={NOW}>
        <EnergyFlow.Head>
          <EnergyFlow.NowButton onClick={() => heard.push("now")}>{(now) => <b>{now.isNow() ? "live" : "back"}</b>}</EnergyFlow.NowButton>
          <EnergyFlow.Time>{(flow) => <i>{`${flow.at() / HOUR} h`}</i>}</EnergyFlow.Time>
          <EnergyFlow.Text />
        </EnergyFlow.Head>
        <EnergyFlow.Picture>
          {(place) =>
            place() === "sun" ? (
              <EnergyFlow.Place place={place()}>
                {(sun) => (
                  <>
                    <EnergyFlow.PlaceIcon>S</EnergyFlow.PlaceIcon>
                    <em>{`${sun.value()} ${sun.text()} ${sun.isIdle()}`}</em>
                    <EnergyFlow.PlaceName>Roof</EnergyFlow.PlaceName>
                  </>
                )}
              </EnergyFlow.Place>
            ) : (
              <EnergyFlow.Place place={place()} class="mine" />
            )
          }
        </EnergyFlow.Picture>
        <EnergyFlow.Day />
      </EnergyFlow>
    ));
    expect([q("i").textContent, q("em").textContent, q("b").textContent]).toEqual(["12 h", "3 3.0 kW false", "live"]);
    const input = q<HTMLInputElement>("input");
    input.value = "0";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await until(() => q("i").textContent === "0 h");
    expect([q("em").textContent, q("b").textContent, q("[data-energy-text]").dataset.text]).toEqual(["0 0 kW true", "back", "Power comes from the grid"]);
    expect(q("[data-energy-place=sun]").textContent).toBe("S0 0 kW trueRoof");
    expect(q("[data-energy-place=sun]").hasAttribute("data-idle")).toBe(true);
    expect(q("[data-energy-place=grid] [data-energy-value]").textContent).toBe("1.0 kW");
    q("b").click();
    await until(() => q("i").textContent === "12 h");
    expect(heard).toEqual(["now"]);
    expect(document.activeElement).toBe(input);
  });

  it("the moment is set from outside and by a component of the app, which keeps the focus", async () => {
    const moments = day();
    const at = signal<number | null>(18 * HOUR);
    const Bar = () => {
      const flow = useEnergyFlow();
      return (
        <p>
          <button id="noon" aria-label="Morning" onClick={() => flow.look(6 * HOUR)} />
          <button id="live" aria-label="Now" onClick={() => flow.goNow()} />
          <output>{`${flow.time()} ${flow.isNow()} ${flow.moment().sun} ${flow.flows().gridHome}`}</output>
        </p>
      );
    };
    await show(() => (
      <EnergyFlow moments={moments} now={NOW} at={at()} onScrub={(next) => at.set(next)}>
        <Bar />
        <EnergyFlow.Day />
      </EnergyFlow>
    ));
    const said = () => q("output").textContent!;
    expect(said()).toMatch(/^6:00.PM false 0 1$/);
    expect(q("[data-slot=energy-flow]").hasAttribute("data-away")).toBe(true);
    at.set(null);
    await until(() => /^12:00.PM true 3 0$/.test(said()));
    q("#noon").focus();
    q("#noon").click();
    await until(() => /^6:00.AM/.test(said()));
    await until(() => at() === 6 * HOUR);
    q("#live").focus();
    q("#live").click();
    await until(() => /^12:00.PM true/.test(said()));
    expect([at(), document.activeElement!.id]).toEqual([null, "live"]);
  });

  it("takes ref, style and refusals of the app; a part outside says its name", async () => {
    const seen: HTMLElement[] = [];
    await show(() => (
      <EnergyFlow ref={(element: HTMLElement) => void seen.push(element)} moments={day()} now={NOW} at={0} style={{ gap: "3px" }}>
        <EnergyFlow.Head ref={(element: HTMLElement) => void seen.push(element)}>
          <EnergyFlow.Time style={{ color: "red" }} />
          <EnergyFlow.NowButton onClick={(event: Event) => event.preventDefault()} />
        </EnergyFlow.Head>
        <EnergyFlow.Hours />
      </EnergyFlow>
    ));
    expect(seen.map((one) => one.dataset.slot).sort()).toEqual(["energy-flow", "energy-flow-head"]);
    expect(q("[data-slot=energy-flow]").style.gap).toBe("3px");
    const time = q("[data-energy-time]");
    const before = time.textContent;
    expect([time.style.color, before]).toEqual(["red", expect.stringMatching(/^12:00.AM$/)]);
    q("[data-energy-now]").click();
    await sleep(80);
    expect(time.textContent).toBe(before);
    expect(() => render(() => <EnergyFlow.Time />)).toThrow("EnergyFlow.Time outside EnergyFlow");
  });
});

describe("BlindControl", () => {
  it("own stops with buttons of the app between them, own words and an own view", async () => {
    const heard: string[] = [];
    await show(() => (
      <BlindControl label="Blind" defaultValue={0.4} onChangeEnd={(value) => heard.push(String(value))} onRetry={() => heard.push("retry")}>
        <BlindControl.Stops>
          <BlindControl.Stop value={1}>{(stop) => <b>{`${stop.value()} ${stop.isSelected()}`}</b>}</BlindControl.Stop>
          <button id="stop" onClick={() => heard.push("motor")}>
            Stop
          </button>
          <BlindControl.Stop value={0.5} disabled />
          <BlindControl.Stop value={0.3} />
          <BlindControl.Stop value={0} onClick={(event: Event) => event.preventDefault()}>
            Down
          </BlindControl.Stop>
        </BlindControl.Stops>
        <BlindControl.Status>{(blind) => <i>{`${blind.text()} ${blind.value()} ${blind.isUnanswered()}`}</i>}</BlindControl.Status>
        <BlindControl.Scene>
          <BlindControl.View>
            <canvas />
          </BlindControl.View>
          <button id="inside" style={{ position: "relative" }} onClick={() => heard.push("inside")}>
            Zoom
          </button>
        </BlindControl.Scene>
      </BlindControl>
    ));
    const buttons = () => all("[data-slot=blind-control-stops] button") as HTMLButtonElement[];
    expect(buttons().map((one) => one.textContent)).toEqual(["1 false", "Stop", "Half", "30% open", "Down"]);
    expect(buttons().map((one) => one.disabled)).toEqual([false, false, true, false, false]);
    for (const index of [0, 1, 3, 4]) buttons()[index]!.click();
    await flush();
    expect(heard).toEqual(["1", "motor", "0.3"]);
    expect([buttons()[0]!.textContent, buttons()[3]!.getAttribute("aria-pressed"), q("i").textContent]).toEqual(["1 false", "true", "30% open 0.3 false"]);
    expect(q("[data-slot=blind-control-view]").querySelector("canvas")).not.toBe(null);
    // A button on the window is a button, a pull that starts on it is none.
    const inside = q("#inside");
    const box = inside.getBoundingClientRect();
    const send = (type: string, y: number) =>
      (type === "pointerdown" ? inside : window).dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX: box.left + 5, clientY: box.top + y, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "mouse" }),
      );
    send("pointerdown", 5);
    send("pointermove", 25);
    send("pointermove", 65);
    send("pointerup", 65);
    inside.click();
    await flush();
    expect(heard).toEqual(["1", "motor", "0.3", "inside"]);
    // Our own region still says that nobody answered.
    expect(all("[role=status]").length).toBe(1);
  });

  it("a component of the app moves it and asks again; switched off, nobody does", async () => {
    const [isOff, isLost] = [signal(false), signal(false)];
    const heard: string[] = [];
    const Bar = () => {
      const blind = useBlindControl();
      return (
        <p>
          <button id="up" onClick={() => blind.set(2)}>
            Up
          </button>
          <button id="shut" onClick={() => blind.setTilt(1)}>
            Shut
          </button>
          <button id="again" onClick={() => blind.retry()}>
            Again
          </button>
          <output>{`${blind.wanted()} ${blind.tilt()} ${blind.asked()} ${blind.isUnanswered()}`}</output>
        </p>
      );
    };
    await show(() => (
      <BlindControl
        label="Blind"
        defaultValue={0.4}
        isDisabled={isOff()}
        isUnanswered={isLost()}
        onChangeEnd={(value) => heard.push(`end ${value}`)}
        onTiltChangeEnd={(value) => heard.push(`tilt ${value}`)}
        onRetry={() => heard.push("retry")}
      >
        <Bar />
        <BlindControl.Status />
        <BlindControl.Stops />
      </BlindControl>
    ));
    q("#up").click();
    q("#shut").click();
    await flush();
    expect([q("output").textContent, heard]).toEqual(["1 1 undefined false", ["end 1", "tilt 1"]]);
    isLost.set(true);
    await flush();
    expect(q("[role=status]").textContent).toBe("Blind: No answer");
    q("[data-slot=blind-control-retry]").click();
    q("#again").click();
    expect(heard.slice(2)).toEqual(["retry", "retry"]);
    isOff.set(true);
    await flush();
    q("#up").click();
    q("#shut").click();
    q("#again").click();
    expect((all("[data-slot=blind-control-stop]") as HTMLButtonElement[]).every((one) => one.disabled)).toBe(true);
    expect(heard.length).toBe(4);
  });

  it("takes ref, name, style and locale of the app; a part outside says its name", async () => {
    const seen: HTMLElement[] = [];
    await show(() => (
      <BlindControl
        ref={(element: HTMLElement) => void seen.push(element)}
        label="Blind"
        aria-label="Kitchen"
        locale="de-DE"
        defaultValue={0.4}
        style={{ gap: "3px" }}
      >
        <BlindControl.Scene ref={(element: HTMLElement) => void seen.push(element)} style={{ color: "red" }} />
        <BlindControl.Status />
      </BlindControl>
    ));
    expect(seen.map((one) => one.dataset.slot).sort()).toEqual(["blind-control", "blind-control-scene"]);
    const [root, scene] = [q("[data-slot=blind-control]"), q("[data-slot=blind-control-scene]")];
    expect([root.getAttribute("aria-label"), root.style.gap, scene.style.color, scene.style.getPropertyValue("--blind-control-open")]).toEqual([
      "Kitchen",
      "3px",
      "red",
      "0.4000",
    ]);
    expect(q("[data-slot=blind-control-status]").textContent).toMatch(/^40.% open$/);
    expect(() => render(() => <BlindControl.Stops />)).toThrow("BlindControl.Stops outside BlindControl");
  });
});

describe("RadialDial, ClimateDial", () => {
  /** No stylesheet here: the ring needs a size, the middle its place. */
  const ring = () => {
    const sheet = document.createElement("style");
    sheet.textContent = `[data-dial-wheel]{position:relative;width:200px;height:200px}[data-slot=radial-dial-scale]{position:absolute;inset:0}
      [data-dial-middle]{position:absolute;inset:70px}[data-dial-readout],[data-slot=radial-dial-below]{inset:auto 70px 100px}[data-slot=radial-dial-below]{top:100px}
      [data-dial-input]{position:absolute;inset:0;pointer-events:none}`;
    document.head.append(sheet);
    return () => sheet.remove();
  };
  const finger = (target: Element, type: string, x: number, y: number) => {
    const box = q("[data-dial-wheel]").getBoundingClientRect();
    const at = { clientX: box.left + 100 + x, clientY: box.top + 100 + y };
    target.dispatchEvent(new PointerEvent(type, { ...at, bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }));
  };

  it("an own number follows the finger, an own slider and button in the middle are the app's", async () => {
    const remove = ring();
    const heard: string[] = [];
    const Deep = () => {
      const dial = useRadialDial();
      return <em id="deep">{`${dial.text()} ${dial.unit()} ${dial.isHeld()}`}</em>;
    };
    await show(() => (
      <RadialDial aria-label="Dial" min={0} max={60} defaultValue={30} unit="min" onChangeEnd={(value) => heard.push(`end ${value}`)}>
        {(dial) => (
          <>
            <RadialDial.Value>{(value) => <b id="own">{`${value.value()}!`}</b>}</RadialDial.Value>
            <RadialDial.Below>
              <input id="mine" type="range" min="0" max="10" value="3" />
              <button id="zero" onClick={() => dial.set(-5)}>
                Zero
              </button>
              <Deep />
            </RadialDial.Below>
          </>
        )}
      </RadialDial>
    ));
    const mine = q<HTMLInputElement>("#mine");
    finger(q("#zero"), "pointerdown", 0, 10);
    expect(q("#deep").textContent).toBe("30 min false");
    finger(q("[data-slot=radial-dial-scale]"), "pointerdown", 0, -90);
    await flush();
    expect(q("#deep").textContent).toBe("30 min true");
    finger(window as never, "pointermove", 60, -67);
    await flush();
    const [now, own] = [q<HTMLInputElement>("[data-dial-input]").valueAsNumber, q("#own")];
    expect(now).toBeGreaterThan(35);
    expect(own.textContent).toBe(`${now}!`);
    finger(window as never, "pointerup", 60, -67);
    await until(() => heard.length);
    expect(q("#own")).toBe(own);
    q("#zero").click();
    await flush();
    expect([own.textContent, heard.at(-1), mine.value]).toEqual(["0!", "end 0", "3"]);
    await until(() => q<HTMLInputElement>("[data-dial-input]").value === "0");
    remove();
  });

  it("our number comes later and goes on from the value of now", async () => {
    const isThere = signal(false);
    await show(() => (
      <RadialDial aria-label="Dial" defaultValue={12}>
        {isThere() ? <RadialDial.Value /> : null}
      </RadialDial>
    ));
    const input = q<HTMLInputElement>("[data-dial-input]");
    const type = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    type("14");
    isThere.set(true);
    await flush();
    expect(q("[data-dial-number]").textContent).toBe("14");
    type("15");
    await flush();
    expect(q("[data-dial-number]").textContent).toBe("15");
  });

  it("a switch of the app in the ring keeps its press while the ring is the day", async () => {
    const remove = ring();
    const plan = [
      { at: 7, value: 21 },
      { at: 23, value: 18 },
    ];
    const pressed: string[] = [];
    await show(() => (
      <ClimateDial label="Room" room={21} defaultValue={21} plan={plan} time={12}>
        <ClimateDial.Dial>
          <button id="fan" onClick={() => pressed.push("fan")}>
            Fan
          </button>
        </ClimateDial.Dial>
      </ClimateDial>
    ));
    const root = q("[data-slot=climate-dial]");
    expect(root.dataset.resting).toBe("true");
    finger(q("#fan"), "pointerdown", 0, 10);
    finger(q("#fan"), "pointerup", 0, 10);
    q("#fan").click();
    await flush();
    expect([pressed, root.dataset.resting, q<HTMLInputElement>("[data-dial-input]").value]).toEqual([["fan"], undefined, "21"]);
    remove();
  });
});
